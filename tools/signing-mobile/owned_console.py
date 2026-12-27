"""Windows-only lifecycle for the separate AuthShield staging consoles.

Only a live launcher can accept stop requests. No saved PIDs, broad process
signals, changes to an existing session, or forced termination on timeout.
"""
import ctypes as c
from ctypes import wintypes as w
from contextlib import ExitStack
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

import psutil

ROOT = Path(__file__).resolve().parents[2]
PRIVATE = Path(os.environ['LOCALAPPDATA']) / 'AuthShield-Signing-Mobile-Staging'
PORTS = {'fe': 18097, 'admin': 18099, 'be': 18096, 'ai': 11434, 'db': 13326}
NAMES = {'fe': 'node.exe', 'admin': 'node.exe', 'be': 'java.exe',
         'ai': 'ollama.exe', 'db': 'mariadbd.exe'}
SCOPE = hashlib.sha256((str(ROOT) + '|' + str(PRIVATE)).casefold().encode()).hexdigest()[:24]
K = c.WinDLL('kernel32', use_last_error=True)


def api(name, result, *args):
    func = getattr(K, name)
    func.restype, func.argtypes = result, args
    return func


create = api('CreateEventW', w.HANDLE, w.LPVOID, w.BOOL, w.BOOL, w.LPCWSTR)
open_event = api('OpenEventW', w.HANDLE, w.DWORD, w.BOOL, w.LPCWSTR)
close = api('CloseHandle', w.BOOL, w.HANDLE)
signal_event = api('SetEvent', w.BOOL, w.HANDLE)
wait = api('WaitForSingleObject', w.DWORD, w.HANDLE, w.DWORD)
wait_any = api('WaitForMultipleObjects', w.DWORD, w.DWORD, c.POINTER(w.HANDLE), w.BOOL, w.DWORD)
console_list = api('GetConsoleProcessList', w.DWORD, c.POINTER(w.DWORD), w.DWORD)
ignore_ctrl_c = api('SetConsoleCtrlHandler', w.BOOL, w.LPVOID, w.BOOL)
ctrl_c = api('GenerateConsoleCtrlEvent', w.BOOL, w.DWORD, w.DWORD)
title = api('SetConsoleTitleW', w.BOOL, w.LPCWSTR)


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def events(stack, role, owner):
    handles = []
    for suffix in ('done', 'refused', 'request'):
        key = 'Local\\AuthShield-' + SCOPE + '-' + role + '-' + suffix
        if owner:
            c.set_last_error(0)
            h = create(None, False, False, key)
            exists = c.get_last_error() == 183
        else:
            h = open_event(2 if suffix == 'request' else 0x100000, False, key)
            if not h and c.get_last_error() == 2:
                return None
        if not h:
            raise c.WinError(c.get_last_error())
        stack.callback(close, h)
        if owner:
            require(not exists, 'Service already has a launcher')
        handles.append(h)
    return handles


def members():
    ids = (w.DWORD * 128)()
    count = console_list(ids, len(ids))
    require(0 < count <= len(ids), 'No dedicated console')
    return set(ids[:count])


def listener(role, launcher):
    sockets = [s for s in psutil.net_connections(kind='tcp')
               if s.status == psutil.CONN_LISTEN and s.laddr.port == PORTS[role]]
    require(len(sockets) == 1 and sockets[0].laddr.ip == '127.0.0.1', 'Unexpected listener')
    service = psutil.Process(sockets[0].pid)
    require(launcher.is_running() and service.parent() == launcher and
            service.name().lower() == NAMES[role], 'Listener does not belong to launcher')
    return service


def stop_database(process):
    cfg = json.loads((PRIVATE / 'database.json').read_text(encoding='utf-8-sig'))
    defaults = PRIVATE / 'root-client.ini'
    data = PRIVATE / 'mariadb-data'
    require(cfg['port'] == PORTS['db'] and cfg['schema'] == 'authshield_staging'
            and Path(cfg['rootClientConfig']) == defaults and Path(cfg['dataDirectory']) == data
            and Path(process.exe()) == Path(cfg['serverExecutable'])
            and '--defaults-file=' + cfg['serverConfig'] in process.cmdline(), 'Wrong staging DB')
    # Verify the live server and its process, then shut down over this same connection.
    # No separate connection to a potentially reassigned TCP port.
    require(Path(cfg['serverConfig']) == PRIVATE / 'mariadb-staging.ini'
            and int((data / 'staging.pid').read_text().strip()) == process.pid,
            'Unexpected database PID')
    php = r"""
    mysqli_report(MYSQLI_REPORT_OFF);
    $cfg = json_decode(stream_get_contents(STDIN), true);
    $db = new mysqli('127.0.0.1', $cfg['rootUser'], $cfg['rootPassword'], '', $cfg['port']);
    if ($db->connect_errno) exit(1);
    $row = $db->query("SELECT @@port, @@datadir, @@pid_file")->fetch_row();
    $pidFile = $cfg['dataDirectory'].'/staging.pid';
    if ((int)$row[0] !== $cfg['port'] ||
        realpath($row[1]) !== realpath($cfg['dataDirectory']) ||
        realpath($row[2]) !== realpath($pidFile) ||
        (int)file_get_contents($pidFile) !== $cfg['expectedPid']) exit(2);
    if (!$db->query("SHUTDOWN")) exit(3);
    """
    args = {k: cfg[k] for k in ('port', 'rootUser', 'rootPassword', 'dataDirectory')}
    args['expectedPid'] = process.pid
    require(process.is_running(), 'DB process has already exited')
    result = subprocess.run([cfg['phpExecutable'], '-r', php], input=json.dumps(args).encode(),
                            capture_output=True, timeout=12)
    require(result.returncode == 0, 'DB shutdown was not confirmed')


def shutdown(role, launcher):
    process = listener(role, launcher)
    if role == 'db':
        stop_database(process)
    else:
        # Never broadcast Ctrl+C into a console shared with a different program.
        allowed = {os.getpid(), launcher.pid, process.pid}
        if role == 'ai':
            allowed.update(p.pid for p in process.children(recursive=True))
        attached = members()
        require({os.getpid(), launcher.pid, process.pid} <= attached <= allowed
                and process.is_running() and launcher.is_running(), 'Console membership changed')
        require(ctrl_c(0, 0), 'Console signal unavailable')
    process.wait(timeout=35)


def run(role):
    title('AuthShield - ' + role.upper() + ' - ' + str(PORTS[role]))
    require(members() == {os.getpid()}, 'Use Chay-Tat-Ca.bat in a dedicated console')
    shell = Path(os.environ['SystemRoot']) / 'System32/WindowsPowerShell/v1.0/powershell.exe'
    with ExitStack() as stack:
        done, refused, request = events(stack, role, True)
        require(ignore_ctrl_c(None, False), 'Console not ready')
        child = subprocess.Popen([str(shell), '-NoProfile', '-NoLogo', '-ExecutionPolicy',
                                  'RemoteSigned', '-File', str(ROOT / 'Chay.ps1'), role], cwd=ROOT)
        launcher = psutil.Process(child.pid)
        ignore_ctrl_c(None, True)
        while child.poll() is None:
            if wait(request, 300) != 0:
                continue
            try:
                shutdown(role, launcher)
                child.wait(timeout=8)
            except Exception as exc:
                print('Giu nguyen neu chua dung an toan:', type(exc).__name__, flush=True)
                signal_event(refused)
                continue
            signal_event(done)
            return 0
        return child.returncode


def stop_one(role):
    with ExitStack() as stack:
        handles = events(stack, role, False)
        if not handles:
            print('[BO QUA]', role, '- khong do file bat nay mo.')
            return True
        done, refused, request = handles
        require(signal_event(request), 'Stop request failed')
        status = wait_any(2, (w.HANDLE * 2)(done, refused), False, 60000)
        if status == 0:
            print('[DA TAT]', role)
            return True
        print('[CAN KIEM TRA]', role, '- khong ep tat.')
        return False


def stop_all():
    mutex = api('CreateMutexW', w.HANDLE, w.LPVOID, w.BOOL, w.LPCWSTR)(
        None, False, 'Local\\AuthShieldSigningMobileStartAll')
    require(mutex, 'Mutex unavailable')
    try:
        if wait(mutex, 0) not in (0, 128):
            print('Dang bat hoac tat. Vui long thu lai sau.')
            return 1
        try:
            failed = set()
            for role in PORTS:
                if role == 'db' and 'be' in failed:
                    print('[BO QUA] db - BE chua xac nhan dung.')
                    continue
                if not stop_one(role):
                    failed.add(role)
            return int(bool(failed))
        finally:
            api('ReleaseMutex', w.BOOL, w.HANDLE)(mutex)
    finally:
        close(mutex)


if __name__ == '__main__':
    if sys.argv[1:] == ['stop']:
        sys.exit(stop_all())
    if len(sys.argv) == 3 and sys.argv[1] == 'run' and sys.argv[2] in PORTS:
        sys.exit(run(sys.argv[2]))
    sys.exit('Use Chay-Tat-Ca.bat or Tat-Tat-Ca.bat')
