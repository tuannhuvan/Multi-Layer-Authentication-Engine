"""Regression checks for preservation of files, Git index and checkout bytes."""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

from verify_legacy import capture, verify


class LegacyPreservationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.run_git("init", "--quiet")
        (self.root / ".gitattributes").write_bytes(b"*.txt text eol=lf\n")
        (self.root / "old.txt").write_bytes(b"Preserve me\n")
        self.run_git("add", ".")
        self.run_git("-c", "user.name=Staging Test", "-c", "user.email=test@localhost", "commit", "-qm", "baseline")
        self.baseline = self.run_git("rev-parse", "HEAD").decode().strip()
        self.manifest = self.root / "new" / "manifest.json"
        capture(self.root, self.manifest, self.baseline)

    def tearDown(self):
        self.temp.cleanup()

    def run_git(self, *args):
        return subprocess.check_output(["git", "-C", str(self.root), *args], stderr=subprocess.PIPE)

    def test_new_files_are_allowed(self):
        (self.root / "new-feature.py").write_text("print('new')\n", encoding="utf-8")
        self.assertTrue(verify(self.root, self.manifest, self.baseline)["original_files_unchanged"])

    def test_modified_original_is_rejected(self):
        (self.root / "old.txt").write_text("Changed\n", encoding="utf-8")
        self.assertFalse(verify(self.root, self.manifest, self.baseline)["original_files_unchanged"])

    def test_removed_original_is_rejected(self):
        (self.root / "old.txt").unlink()
        self.assertFalse(verify(self.root, self.manifest, self.baseline)["original_files_unchanged"])

    def test_line_ending_only_change_is_rejected(self):
        (self.root / "old.txt").write_bytes(b"Preserve me\r\n")
        self.assertFalse(verify(self.root, self.manifest, self.baseline)["original_files_unchanged"])

    def test_staged_content_change_is_rejected_even_after_worktree_restore(self):
        (self.root / "old.txt").write_bytes(b"Changed\n")
        self.run_git("add", "old.txt")
        (self.root / "old.txt").write_bytes(b"Preserve me\n")
        result = verify(self.root, self.manifest, self.baseline)
        self.assertFalse(result["original_files_unchanged"])
        self.assertTrue(any("index" in failure for failure in result["failures"]))

    def test_manifest_rewrite_cannot_hide_different_git_content(self):
        changed = b"Changed\n"
        (self.root / "old.txt").write_bytes(changed)
        payload = json.loads(self.manifest.read_text(encoding="utf-8"))
        payload["files"]["old.txt"]["sha256_bytes"] = hashlib.sha256(changed).hexdigest()
        self.manifest.write_text(json.dumps(payload), encoding="utf-8")
        self.assertFalse(verify(self.root, self.manifest, self.baseline)["original_files_unchanged"])

    def test_capture_never_overwrites_prior_manifest(self):
        with self.assertRaisesRegex(ValueError, "overwrite"):
            capture(self.root, self.manifest, self.baseline)


if __name__ == "__main__":
    unittest.main()
