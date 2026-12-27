"""Prebuild without secrets; drive only after root's dedicated-AVD RUN gate."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import threading
import time
from device_fixture_bridge import FixtureBridge, ORIGIN, redact
from device_runtime_input import APP_ID, SERIAL, command, inject, cache_absent, cleanup, package_installed

TOOLS = Path(r'D:\AuthShield-Staging-Tools')
PREFIX = 'AUTHSHIELD_DEVICE_RESULT:'

def flutter(argv, env, root, log, sensitive, results, observer=None):
    child = subprocess.Popen(argv, cwd=root, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace')
    for line in child.stdout:
        if observer is not None: observer(line)
        clean = redact(line, sensitive)
        log.write(clean)
        log.flush()
        print(clean, end='', flush=True)
        if PREFIX in line:
            try:
                value = json.loads(line.split(PREFIX, 1)[1].strip())
                if isinstance(value, dict): results.append(value)
            except json.JSONDecodeError: pass
    return child.wait()

def finish_sender(sender, stop, state):
    stop.set()
    sender.join()
    state['sender_stopped'] = not sender.is_alive()
    try: state['package_absent_after_driver'] = not package_installed()
    except Exception: state['package_absent_after_driver'] = None
    try:
        state['absent_before_host_cleanup'] = cache_absent()
    except Exception:
        state['absent_before_host_cleanup'] = False
    finally:
        try: state['cleanup_verified'] = cleanup()
        except Exception: state['cleanup_verified'] = False

def main():
    parser = argparse.ArgumentParser()
    for name in ('device', 'expected-avd', 'backend-sha256', 'output'):
        parser.add_argument('--'+name, required=True)
    parser.add_argument('--prebuilt')
    parser.add_argument('--prebuilt-sha256')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    if root.parent.resolve() != Path(r'D:\Project\Multi-Layer-Authentication-Engine').resolve():
        raise SystemExit('Only the new signing/mobile worktree is accepted')
    if args.device != SERIAL or args.expected_avd != 'AuthShield_SM_API30_1024':
        raise SystemExit('Only the exact dedicated AuthShield signing AVD is accepted')
    if not re.fullmatch(r'[a-fA-F0-9]{64}', args.backend_sha256):
        raise SystemExit('A root-identified backend artifact SHA-256 is required')
    output = Path(args.output).resolve()
    if not output.is_relative_to(root/'reports') or output.exists():
        raise SystemExit('Choose a fresh report path inside this module reports directory')
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.with_suffix('.run').exists(): raise SystemExit('A stale RUN gate is not accepted')
    admin = os.environ.get('AUTHSHIELD_TEST_ADMIN_PASSWORD', '')
    user = os.environ.get('AUTHSHIELD_TEST_USER_PASSWORD', '')
    if not admin or not user: raise SystemExit('Fixture credentials required in process environment only')
    run_id = secrets.token_hex(6)
    payload = {'origin': ORIGIN, 'adminUsername': 'admin_root', 'adminPassword': admin, 'userPassword': user, 'runId': run_id}
    return execute(root, args, output, payload, [admin, user], run_id)

def execute(root, args, output, payload, sensitive, run_id):
    env = os.environ.copy()
    env.update({'JAVA_HOME': r'C:\Program Files\Microsoft\jdk-21.0.12.8-hotspot',
                'ANDROID_HOME': str(TOOLS/'android-sdk'), 'ANDROID_SDK_ROOT': str(TOOLS/'android-sdk'),
                'ANDROID_USER_HOME': str(TOOLS/'android-user-v4'), 'PUB_CACHE': str(TOOLS/'pub-cache'),
                'GRADLE_USER_HOME': str(TOOLS/'gradle-cache-v4'), 'ADB_SERVER_SOCKET': 'tcp:127.0.0.1:15037',
                'ORG_GRADLE_PROJECT_kotlin.compiler.execution.strategy': 'in-process',
                'ORG_GRADLE_PROJECT_kotlin.daemon.jvmargs': '-Xmx256m -XX:MaxMetaspaceSize=256m -XX:ReservedCodeCacheSize=128m'})
    env.pop('AUTHSHIELD_TEST_ADMIN_PASSWORD', None)
    env.pop('AUTHSHIELD_TEST_USER_PASSWORD', None)
    executable = str(TOOLS/'flutter-3.50.4/flutter/bin/flutter.bat')
    log_path = output.with_suffix('.log')
    results, artifact_proof, state = [], None, {'injected': False}
    exit_code, accepted, phase = 1, 0, 'PREBUILD'
    with log_path.open('x', encoding='utf-8') as log:
        if args.prebuilt:
            preserved = Path(args.prebuilt).resolve()
            if not preserved.is_relative_to(root/'artifacts') or not re.fullmatch(r'authshield-sm-flutter-device-probe-[a-f0-9]{12}-x64[.]apk', preserved.name):
                raise RuntimeError('Only the dedicated integration artifact is accepted')
            if not args.prebuilt_sha256 or hashlib.sha256(preserved.read_bytes()).hexdigest() != args.prebuilt_sha256.lower():
                raise RuntimeError('Prebuilt integration artifact hash mismatch')
        else:
            build = [executable, '--suppress-analytics', 'build', 'apk', '--debug',
                     '--target=integration_test/live_api_test.dart', '--target-platform=android-x64',
                     '--dart-define=API_BASE_URL='+ORIGIN]
            if flutter(build, env, root, log, sensitive, results) != 0:
                raise RuntimeError('Integration target prebuild failed')
            source = root/'build/app/outputs/flutter-apk/app-debug.apk'
            preserved = root/'artifacts'/f'authshield-sm-flutter-device-probe-{run_id}-x64.apk'
            preserved.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, preserved)
        artifact_proof = {'path': str(preserved.relative_to(root)), 'sha256': hashlib.sha256(preserved.read_bytes()).hexdigest(),
                          'account_passwords_embedded': False, 'runtime_nonce_in_test_apk': False}
        # Generate the capability only AFTER compilation; it cannot be in compiler argv/cache/APK.
        token = secrets.token_hex(32)
        sensitive.append(token)
        with FixtureBridge(payload, token, start_active=False) as bridge:
            payload.clear()
            try:
                phase = 'PREBUILT_AWAITING_ROOT_RUN'
                print('PREBUILD_READY: '+str(preserved), flush=True)
                gate = output.with_suffix('.run')
                print('ROOT_GATE_FILE: '+str(gate), flush=True)
                deadline = time.monotonic()+1800
                while not gate.is_file() and time.monotonic() < deadline:
                    time.sleep(.25)
                if not gate.is_file() or gate.read_text(encoding='utf-8-sig').strip() != 'RUN':
                    raise RuntimeError('Root execution gate not supplied')
                gate.unlink()
                avd = subprocess.run(command('emu', 'avd', 'name'), capture_output=True, text=True, timeout=15, check=False)
                if avd.returncode != 0 or args.expected_avd not in avd.stdout.splitlines():
                    raise RuntimeError('Dedicated private-adb AVD identity was not verified')
                bridge.activate()
                if time.monotonic() >= bridge.deadline: raise RuntimeError('Bootstrap expired')
                subprocess.run(command('shell', 'am', 'force-stop', APP_ID), capture_output=True, timeout=10, check=False)
                stop = threading.Event()
                ready = threading.Event()
                def deliver():
                    deadline = time.monotonic()+120
                    try:
                        while not stop.is_set() and time.monotonic() < deadline:
                            if not ready.is_set():
                                stop.wait(.2)
                                continue
                            pid = subprocess.run(command('shell', 'pidof', APP_ID), capture_output=True, timeout=5, check=False)
                            if pid.returncode == 0 and pid.stdout.strip():
                                state['injection_attempts'] = state.get('injection_attempts', 0)+1
                                state['injected'] = inject({'url': bridge.device_url, 'token': token}, stop=stop)
                                if state['injected']: return
                            stop.wait(.5)
                    except Exception as error: state['error_type'] = type(error).__name__
                sender = threading.Thread(target=deliver, daemon=True)
                sender.start()
                try:
                    phase = 'DRIVE_PREBUILT_APK'
                    drive = [executable, '--suppress-analytics', 'drive', '--no-build', '--no-enable-impeller', '-d', SERIAL,
                             '--driver=test_driver/integration_test.dart', '--target=integration_test/live_api_test.dart',
                             '--use-application-binary='+str(preserved)]
                    exit_code = flutter(drive, env, root, log, sensitive, results, observer=lambda line: ready.set() if 'device real MFA, independent portals' in line else None)
                finally:
                    finish_sender(sender, stop, state)
                phase = 'COMPLETE'
            except Exception as error:
                print('Device controller stopped: '+type(error).__name__+'; sensitive details omitted.', flush=True)
            finally: accepted = bridge.accepted
    result = next((value for value in reversed(results) if value.get('runId') == run_id), None)
    passed = bool(exit_code == 0 and result and result.get('passed') is True and accepted == 1 and
                  state.get('sender_stopped') and state.get('injected') and state.get('absent_before_host_cleanup') and state.get('cleanup_verified'))
    evidence = {'completed_at': datetime.now(timezone.utc).isoformat(), 'passed': passed, 'phase': phase,
                'device': SERIAL, 'expected_avd': args.expected_avd, 'private_adb_port': 15037,
                'backend_artifact_sha256_root_identified': args.backend_sha256.lower(), 'origin': ORIGIN,
                'exit_code': exit_code, 'device_result': result, 'bootstrap_responses_accepted': accepted,
                'account_passwords_persisted': False, 'runtime_nonce_in_test_apk': False,
                'runtime_input': state, 'device_test_apk': artifact_proof, 'bootstrap_closed_after_run': True,
                'log': str(log_path), 'scope': 'Dedicated Android Flutter client, new V3 fixtures only; no old business updates.'}
    output.write_text(json.dumps(evidence, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    sensitive.clear()
    print('Device evidence: '+str(output), flush=True)
    return 0 if passed else 1


if __name__ == '__main__':
    raise SystemExit(main())
