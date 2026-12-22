"""Run local Python/web checks without a JVM or requests to any live application."""
from __future__ import annotations

import argparse
import ctypes
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[2]
BASELINE = "326122dfd6acf039516d050f0f45ea6c76928af2"
ACTUAL_HASH = "6e63267afd93f6192a0c611c180f585819c2db016ef7fc2a924737f5b363f286"


def available_memory():
    class MemoryStatus(ctypes.Structure):
        _fields_ = [("length", ctypes.c_ulong), ("load", ctypes.c_ulong),
                    ("totalPhysical", ctypes.c_ulonglong), ("availablePhysical", ctypes.c_ulonglong),
                    ("totalPageFile", ctypes.c_ulonglong), ("availablePageFile", ctypes.c_ulonglong),
                    ("totalVirtual", ctypes.c_ulonglong), ("availableVirtual", ctypes.c_ulonglong),
                    ("availableExtendedVirtual", ctypes.c_ulonglong)]
    status = MemoryStatus()
    status.length = ctypes.sizeof(status)
    if not ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status)):
        raise OSError("Cannot read available physical memory")
    return {"availablePhysicalBytes": status.availablePhysical, "totalPhysicalBytes": status.totalPhysical,
            "availableCommitBytes": status.availablePageFile, "totalCommitLimitBytes": status.totalPageFile}


def inventory():
    classes = []
    for path in sorted((ROOT / "secure-app/src/test/java").rglob("*.java")):
        text = path.read_text(encoding="utf-8")
        count = len(re.findall(r"@Test\b", text))
        if count:
            classes.append({"path": path.relative_to(ROOT).as_posix(), "testAnnotations": count,
                            "sha256": hashlib.sha256(path.read_bytes()).hexdigest()})
    return {"testClasses": classes, "testAnnotations": sum(item["testAnnotations"] for item in classes),
            "executionStatus": "NOT_RUN_IN_LIGHTWEIGHT_CHECK",
            "note": "Source inventory only. Maven must execute the new source separately; annotation counts are not passing tests."}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output-directory", required=True)
    args = parser.parse_args()
    output = (ROOT / args.output_directory).resolve()
    if not output.is_relative_to(ROOT / "reports/signing-mobile"):
        raise ValueError("Use a new directory under reports/signing-mobile")
    output.mkdir(parents=True, exist_ok=False)
    env = os.environ.copy()
    env.update(PYTHONUTF8="1", PYTHONDONTWRITEBYTECODE="1", NODE_OPTIONS="--max-old-space-size=128")
    checks = []
    report = {"checkedAtUtc": datetime.now(timezone.utc).isoformat(), "memoryBefore": available_memory(),
              "newSourceRoot": str(ROOT), "javaSourceInventory": inventory(), "checks": checks}

    def run(name, command, cwd=ROOT):
        result = subprocess.run(command, cwd=cwd, env=env, stdout=subprocess.PIPE,
                                stderr=subprocess.STDOUT, timeout=180, check=False)
        log = output / (name + ".log")
        log.write_bytes(result.stdout)
        decoded = result.stdout.decode("utf-8", errors="replace")
        python_count = re.search(r"Ran (\d+) tests?", decoded)
        node_count = re.search(r"(?m)^(?:(?:#|ℹ)\s+)?tests (\d+)\s*$", decoded)
        checks.append({"name": name, "exitCode": result.returncode, "command": command,
                       "workingDirectory": str(cwd), "log": str(log),
                       "testsExecuted": int((python_count or node_count).group(1)) if python_count or node_count else None})
        print(name + ": " + ("PASS" if result.returncode == 0 else "FAIL"), flush=True)
        if result.returncode:
            raise RuntimeError(name + " failed; inspect its saved log")

    try:
        release = Path(os.environ["LOCALAPPDATA"]) / "AuthShield-Signing-Mobile-Staging/releases" / ACTUAL_HASH / "authshield-secure-1.0.0.jar"
        actual_hash = hashlib.sha256(release.read_bytes()).hexdigest()
        if actual_hash != ACTUAL_HASH:
            raise AssertionError("The private immutable runtime artifact differs from its pinned SHA256")
        report["actualHttpAcceptanceArtifact"] = {"path": str(release), "sha256": actual_hash,
            "origin": "http://127.0.0.1:18096", "cookiePrefix": "AUTHSHIELD_SM",
            "provenance": "Private release bytes checked locally. Historical HTTP report identified by the same artifact digest.",
            "acceptanceReport": "reports/signing-mobile/signed-acceptance-6e6326-run3.json"}
        run("signing-helper-tests", [sys.executable, "-m", "unittest", "discover", "-s", "tools/signing-mobile", "-p", "test_signed_acceptance.py", "-v"])
        run("preservation-helper-tests", [sys.executable, "-m", "unittest", "discover", "-s", "tools/staging", "-p", "test_verify_legacy.py", "-v"])
        run("identity-boundary-helper-tests", [sys.executable, "-m", "unittest", "discover", "-s", "tools/signing-mobile", "-p", "test_preservation_policy.py", "-v"])

        fixture = Path(tempfile.mkdtemp(prefix="authshield-signing-legacy-"))
        archive = fixture.with_suffix(".zip")
        run("legacy-baseline-export", ["git", "archive", "--format=zip", "--output=" + str(archive), BASELINE])
        with zipfile.ZipFile(archive) as source:
            for item in source.infolist():
                if not (fixture / item.filename).resolve().is_relative_to(fixture):
                    raise ValueError("Unexpected archive entry outside the disposable fixture")
            source.extractall(fixture)
        report["legacyFixture"] = {"root": str(fixture), "baseline": BASELINE, "archiveSha256": hashlib.sha256(archive.read_bytes()).hexdigest()}
        run("legacy-grades-tests", [sys.executable, "tests/acceptance/test_us012_grades.py", "-v"], fixture)
        run("legacy-negative-gates-tests", [sys.executable, "tools/workflow_controller/test_negative_gates.py", "-v"], fixture)
        run("legacy-bot-tests", [sys.executable, "-m", "unittest", "discover", "-s", "tests", "-v"], fixture / "Github Daily Report Bot")
        run("legacy-contract-validation", [sys.executable, "tools/mocker/contract_mocker.py", "--spec", "api/openapi.yaml", "--validate"], fixture)
        frontend = ROOT / "lms-frontend"
        files = [str(path.relative_to(frontend)) for path in sorted((frontend / "tests").glob("*.test.mjs"))]
        run("web-tests", ["node", "--max-old-space-size=128", "--test", "--test-concurrency=1", *files], frontend)
        run("web-syntax", ["node", "--max-old-space-size=128", "check.mjs"], frontend)
        report["passed"] = True
    except Exception as error:
        report["passed"] = False
        report["error"] = type(error).__name__ + ": " + str(error)
    finally:
        report["memoryAfter"] = available_memory()
        report["scope"] = "No JVM, Maven, signing HTTP, DB operations, application deployment or service control. Legacy write-capable tests ran only in a new TEMP export. Source inventory is not a Maven execution result."
        (output / "summary.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
