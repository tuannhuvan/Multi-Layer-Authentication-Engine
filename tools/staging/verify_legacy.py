#!/usr/bin/env python3
"""Fail if any original tracked file or gitlink changed; additions remain allowed."""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path

BASELINE_COMMIT = "326122dfd6acf039516d050f0f45ea6c76928af2"


def git(root: Path, *args: str) -> bytes:
    return subprocess.check_output(["git", "-C", str(root), *args], stderr=subprocess.PIPE)


def tree(root: Path, baseline: str) -> dict[str, dict[str, str]]:
    result = {}
    for entry in git(root, "ls-tree", "-rz", "-r", baseline).split(b"\0"):
        if not entry:
            continue
        metadata, name = entry.split(b"\t", 1)
        mode, kind, oid = metadata.decode("ascii").split(" ")
        result[name.decode("utf-8")] = {"mode": mode, "kind": kind, "git_oid": oid}
    return result


def hash_files(root: Path, paths: list[str]) -> dict[str, str]:
    if not paths:
        return {}
    if any("\n" in path or "\r" in path for path in paths):
        raise ValueError("Unexpected newline in an original file path")
    output = subprocess.check_output(
        ["git", "-C", str(root), "hash-object", "--stdin-paths"],
        input=("\n".join(paths) + "\n").encode("utf-8"), stderr=subprocess.PIPE,
    ).decode("ascii").splitlines()
    if len(output) != len(paths):
        raise ValueError("Git did not hash every protected file")
    return dict(zip(paths, output))


def capture(root: Path, manifest: Path, baseline: str) -> dict:
    if manifest.exists():
        raise ValueError("Refusing to overwrite the original byte manifest")
    entries = tree(root, baseline)
    blob_paths = [path for path, data in entries.items() if data["kind"] == "blob"]
    object_ids = hash_files(root, blob_paths)
    for relative, data in entries.items():
        if data["kind"] == "blob":
            path = root / relative
            if not path.is_file():
                raise ValueError(f"Original file missing: {relative}")
            actual = object_ids[relative]
            if actual != data["git_oid"]:
                raise ValueError(f"Original file differs from baseline: {relative}")
            data["sha256_bytes"] = hashlib.sha256(path.read_bytes()).hexdigest()
    payload = {"baseline_commit": baseline, "files": entries}
    manifest.parent.mkdir(parents=True, exist_ok=True)
    with manifest.open("x", encoding="utf-8", newline="\n") as output:
        json.dump(payload, output, ensure_ascii=False, indent=2)
        output.write("\n")
    return payload


def verify(root: Path, manifest: Path, baseline: str) -> dict:
    payload = json.loads(manifest.read_text(encoding="utf-8"))
    baseline_tree = tree(root, baseline)
    failures: list[str] = []
    unresolved: list[str] = []
    resolved_gitlinks: list[str] = []
    if payload.get("baseline_commit") != baseline:
        failures.append("Manifest baseline identity differs from expected commit")
    entries = payload.get("files", {})
    if set(entries) != set(baseline_tree):
        failures.append("Manifest file list differs from the original Git tree")
    index = {}
    present_blob_paths = []
    for entry in git(root, "ls-files", "--stage", "-z").split(b"\0"):
        if not entry:
            continue
        metadata, name = entry.split(b"\t", 1)
        mode, oid, stage = metadata.decode("ascii").split(" ")
        if stage == "0":
            index[name.decode("utf-8")] = (mode, oid)
    for relative, expected in baseline_tree.items():
        declared = entries.get(relative, {})
        if any(declared.get(k) != expected[k] for k in ("mode", "kind", "git_oid")):
            failures.append(f"Manifest metadata changed: {relative}")
        if index.get(relative) != (expected["mode"], expected["git_oid"]):
            failures.append(f"Original Git index entry changed: {relative}")
        path = root / relative
        if expected["kind"] == "commit":
            # A new .gitmodules file may repair the original missing mapping additively.
            # Never fetch here; only inspect a checkout already initialized deliberately.
            modules = root / ".gitmodules"
            mapped = False
            if modules.is_file():
                try:
                    mappings = git(root, "config", "--file", str(modules), "--get-regexp", r"^submodule\..*\.path$").decode("utf-8").splitlines()
                    for mapping in mappings:
                        key, value = mapping.split(None, 1)
                        if value == relative:
                            url_key = key.rsplit(".", 1)[0] + ".url"
                            mapped = bool(git(root, "config", "--file", str(modules), "--get", url_key).strip())
                except (subprocess.CalledProcessError, ValueError):
                    mapped = False
            try:
                nested_root = Path(git(path, "rev-parse", "--show-toplevel").decode().strip()).resolve()
                nested_head = git(path, "rev-parse", "HEAD").decode().strip()
                initialized = mapped and nested_root == path.resolve() and nested_head == expected["git_oid"]
                if initialized:
                    if git(path, "status", "--porcelain").strip():
                        failures.append(f"Original nested checkout changed: {relative}")
                    resolved_gitlinks.append(relative)
                else:
                    unresolved.append(relative)
            except subprocess.CalledProcessError:
                unresolved.append(relative)
            continue
        if not path.is_file() or path.is_symlink():
            failures.append(f"Original file missing or replaced: {relative}")
            continue
        actual = hashlib.sha256(path.read_bytes()).hexdigest()
        if actual != declared.get("sha256_bytes"):
            failures.append(f"Original checkout bytes changed: {relative}")
        present_blob_paths.append(relative)
    object_ids = hash_files(root, present_blob_paths)
    for relative in present_blob_paths:
        actual_oid = object_ids[relative]
        expected = baseline_tree[relative]
        if actual_oid != expected["git_oid"]:
            failures.append(f"Original Git content changed: {relative}")
    return {
        "baseline_commit": baseline,
        "protected_entries": len(baseline_tree),
        "original_files_unchanged": not failures,
        "failures": failures,
        "unresolved_original_gitlinks": unresolved,
        "resolved_original_gitlinks": resolved_gitlinks,
        "note": "Gitlink index identity is preserved. Resolution requires a mapping and an unchanged checkout at the original commit; no fetch or guessed URL is performed.",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--manifest", type=Path)
    parser.add_argument("--capture", action="store_true")
    parser.add_argument("--json-output", type=Path)
    args = parser.parse_args()
    root = args.root.resolve()
    manifest = args.manifest or root / "tools" / "staging" / "legacy-bytes.json"
    try:
        if args.capture:
            capture(root, manifest, BASELINE_COMMIT)
        result = verify(root, manifest, BASELINE_COMMIT)
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        print(f"Legacy verification failed: {error}", file=sys.stderr)
        return 2
    rendered = json.dumps(result, ensure_ascii=False, indent=2)
    print(rendered)
    if args.json_output:
        args.json_output.parent.mkdir(parents=True, exist_ok=True)
        args.json_output.write_text(rendered + "\n", encoding="utf-8")
    return 0 if result["original_files_unchanged"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
