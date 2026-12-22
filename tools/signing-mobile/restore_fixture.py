#!/usr/bin/env python3
"""Restore a NEW staging backup into a fresh private MariaDB instance on 13327 only."""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import socket
import subprocess
import time
import uuid


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--backup", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    if args.output.exists():
        raise ValueError("Preserve prior restore evidence; choose a new output filename")
    private = (Path(os.environ["LOCALAPPDATA"]) / "AuthShield-Signing-Mobile-Staging").resolve()
    settings = json.loads((private / "database.json").read_text(encoding="utf-8-sig"))
    if settings["schema"] != "authshield_staging" or settings["port"] != 13326 or Path(settings["dataDirectory"]).resolve() != private / "mariadb-data":
        raise ValueError("Source must be the verified isolated staging instance")
    backup = args.backup.resolve()
    if not backup.is_relative_to(private / "backups") or backup.suffix.lower() != ".sql":
        raise ValueError("Only a private staging backup is accepted")
    metadata = json.loads(Path(str(backup) + ".json").read_text(encoding="utf-8-sig"))
    digest = hashlib.sha256(backup.read_bytes()).hexdigest()
    if metadata["schema"] != "authshield_staging" or metadata["verifiedServerPort"] != 13326 or metadata["sha256"] != digest:
        raise ValueError("Backup identity or SHA256 mismatch")
    with socket.socket() as probe:
        if probe.connect_ex(("127.0.0.1", 13327)) == 0:
            raise ValueError("Port 13327 is occupied; preserve the running process")
    run = private / "restore-validation" / uuid.uuid4().hex
    run.mkdir(parents=True, exist_ok=False)
    identity = os.environ["USERDOMAIN"] + "\\" + os.environ["USERNAME"]
    subprocess.run(["icacls.exe", str(run), "/inheritance:r", "/grant:r", identity + ":(OI)(CI)F"], check=True, stdout=subprocess.DEVNULL)
    data = run / "data"
    executable = Path(settings["serverExecutable"]).resolve()
    client = Path(settings["clientExecutable"]).resolve()
    installer = executable.parent / "mariadb-install-db.exe"
    admin = executable.parent / "mariadb-admin.exe"
    if not admin.is_file():
        admin = executable.parent / "mysqladmin.exe"
    for path in (executable, client, installer, admin):
        if not path.is_file():
            raise ValueError("A required XAMPP binary is missing")
    source_config = Path(settings["rootClientConfig"]).resolve()
    if source_config != private / "root-client.ini":
        raise ValueError("Unexpected source client configuration")

    def sql(config: Path, statement: str) -> str:
        result = subprocess.run([str(client), "--defaults-extra-file=" + str(config), "--batch", "--skip-column-names", "--default-character-set=utf8mb4"], input=statement.encode("utf-8"), stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=30)
        if result.returncode != 0:
            raise RuntimeError("A private fixture SQL operation failed; no SQL or credential output is disclosed")
        return result.stdout.decode("utf-8").strip()

    def assert_identity(config: Path, expected_data: Path, port: int) -> None:
        fields = sql(config, "SELECT @@datadir,@@port;").split("\t")
        if len(fields) != 2 or Path(fields[0].rstrip("/\\")).resolve() != expected_data.resolve() or fields[1] != str(port):
            raise ValueError("Database identity mismatch; no import is permitted")

    def ledger(config: Path) -> dict:
        tables = sql(config, "SELECT table_name FROM information_schema.tables WHERE table_schema='authshield_staging' AND table_type='BASE TABLE' ORDER BY table_name;").splitlines()
        records = {}
        for table in tables:
            if not re.fullmatch(r"[A-Za-z0-9_]+", table):
                raise ValueError("Unexpected table identifier")
            count = sql(config, "SELECT COUNT(*) FROM authshield_staging." + table + ";")
            checksum = sql(config, "CHECKSUM TABLE authshield_staging." + table + " EXTENDED;").split("\t")[-1]
            if checksum == "NULL":
                raise ValueError("Table checksum unavailable; do not claim restore equivalence")
            records[table] = {"rows": int(count), "checksum": checksum}
        constraints = sql(config, "SELECT table_name,constraint_name,constraint_type FROM information_schema.table_constraints WHERE constraint_schema='authshield_staging' ORDER BY table_name,constraint_name;")
        return {"tables": records, "constraints": constraints.splitlines()}

    assert_identity(source_config, Path(settings["dataDirectory"]), 13326)
    expected = ledger(source_config)
    init_log = run / "initialize.log"
    with init_log.open("wb") as stream:
        subprocess.run([str(installer), "--datadir=" + str(data), "--port=13327"], check=True, stdout=stream, stderr=subprocess.STDOUT, timeout=90)
    config = run / "server.ini"
    config.write_text("[mysqld]\nbasedir=" + executable.parent.parent.as_posix() + "\ndatadir=" + data.as_posix() + "\nbind-address=127.0.0.1\nport=13327\nmax_connections=10\ninnodb_buffer_pool_size=32M\nlocal-infile=0\ncharacter-set-server=utf8mb4\ncollation-server=utf8mb4_unicode_ci\nlog-error=" + (run / "server-error.log").as_posix() + "\npid-file=" + (run / "server.pid").as_posix() + "\n", encoding="utf-8")
    client_config = run / "root-client.ini"
    prefix = "[client]\nhost=127.0.0.1\nport=13327\nprotocol=tcp\nuser=root\ndefault-character-set=utf8mb4\n"
    client_config.write_text(prefix, encoding="utf-8")
    stdout = (run / "server-stdout.log").open("wb")
    stderr = (run / "server-stderr.log").open("wb")
    process = subprocess.Popen([str(executable), "--defaults-file=" + str(config), "--console"], stdout=stdout, stderr=stderr, creationflags=subprocess.CREATE_NO_WINDOW)
    verified = False
    success = False
    error = None
    restored = None
    try:
        deadline = time.monotonic() + 45
        while True:
            if process.poll() is not None:
                raise RuntimeError("Fresh fixture server exited before identity verification")
            try:
                assert_identity(client_config, data, 13327)
                verified = True
                break
            except (RuntimeError, subprocess.TimeoutExpired):
                if time.monotonic() >= deadline:
                    raise RuntimeError("Fresh fixture server did not become available")
                time.sleep(0.25)
        password = settings["rootPassword"].replace("\\", "\\\\").replace("'", "''")
        hosts = sql(client_config, "SELECT Host FROM mysql.user WHERE User='root';").splitlines()
        allowed = {host.casefold() for host in ("localhost", "127.0.0.1", "::1", os.environ.get("COMPUTERNAME", ""))}
        if not hosts or any(host.casefold() not in allowed for host in hosts):
            raise ValueError("Unexpected root principal in fresh fixture")
        statements = "\n".join("ALTER USER 'root'@'" + host.replace("'", "''") + "' IDENTIFIED BY '" + password + "';" for host in hosts)
        sql(client_config, statements)
        client_config.write_text(prefix + "password=" + settings["rootPassword"] + "\n", encoding="utf-8")
        assert_identity(client_config, data, 13327)
        if sql(client_config, "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='authshield_staging';") != "0":
            raise ValueError("Fixture already contains application tables; refuse import")
        sql(client_config, "CREATE DATABASE authshield_staging CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
        with backup.open("rb") as source:
            result = subprocess.run([str(client), "--defaults-extra-file=" + str(client_config), "--default-character-set=utf8mb4", "authshield_staging"], stdin=source, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=90)
        if result.returncode != 0:
            (run / "import-errors.log").write_bytes(result.stderr)
            raise RuntimeError("Restore import failed; private fixture retained")
        restored = ledger(client_config)
        actual_source = ledger(source_config)
        if actual_source != expected:
            raise RuntimeError("Source changed during validation; restore equivalence is inconclusive")
        if restored != expected:
            raise RuntimeError("Restored rows, logical checksums or constraints differ from the stable source snapshot")
        success = True
    except Exception as exception:
        error = str(exception)
    finally:
        shutdown = False
        if verified and process.poll() is None:
            try:
                assert_identity(client_config, data, 13327)
                result = subprocess.run([str(admin), "--defaults-extra-file=" + str(client_config), "shutdown"], stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=30)
                process.wait(timeout=30)
                shutdown = result.returncode == 0
            except Exception:
                pass
        stdout.close()
        stderr.close()
        evidence = {"checkedAtUtc": datetime.now(timezone.utc).isoformat(), "restoredSuccessfully": success, "error": error, "backupSha256": digest, "fixtureDataDirectory": str(data), "fixturePort": 13327, "fixtureProcessId": process.pid, "fixtureGracefullyStopped": shutdown, "expected": expected, "restored": restored, "note": "Restore ran only on a fresh private fixture. Original XAMPP 3306 and running staging 13326 were neither stopped nor restored into. No confidential rows are recorded, only counts/checksums/constraint metadata. Data fixture and backup retained privately."}
        args.output.parent.mkdir(parents=True, exist_ok=True)
        with args.output.open("x", encoding="utf-8") as output:
            output.write(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n")
    print("Restore fixture verified" if success else "Restore fixture failed; inspect evidence without deleting data")
    return 0 if success else 1


if __name__ == "__main__":
    raise SystemExit(main())
