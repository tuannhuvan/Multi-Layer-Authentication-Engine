"""Full real-PKCS12 HTTP acceptance for the isolated signing/mobile fixture.
No private key, credential, TOTP, cookie, or unrelated business row is written to evidence.
All business mutations create or modify a fresh, uniquely named V3 fixture only.
"""
import argparse
import base64
import hashlib
import http.cookiejar
import json
import subprocess
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone
from pathlib import Path
from verify_lightweight import available_memory

ORIGIN = 'http://127.0.0.1:18096'
TEACHER = 'gv_kiem_pho_ht_01'
BOARD = 'hieu_truong_01'
STUDENT = 'hs_nguyen_an_12a1'
ADMIN = 'admin_root'
USER_PASSWORD = 'AuthShield@2026'
ADMIN_PASSWORD = 'AdminShield@2026'
COOKIE_PREFIX = 'AUTHSHIELD_SM'


def instant(value):
    parsed = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if parsed.tzinfo is None:
        raise AssertionError('Server deadline must contain a time zone')
    return parsed.timestamp()


def validate_path(path):
    if not isinstance(path, str) or not path.startswith(('/api/v2/', '/api/v3/')) or '://' in path or path.startswith('//'):
        raise ValueError('Only relative V2/V3 API paths on the pinned fixture are permitted')
    return path


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, message, headers, newurl):
        return None


class Client:
    def __init__(self):
        self.cookies = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cookies), NoRedirect())

    def call(self, method, path, body=None, expected=200):
        validate_path(path)
        headers = {'Accept': 'application/json', 'Cache-Control': 'no-store'}
        if method not in ('GET', 'HEAD', 'OPTIONS'):
            portal = 'admin' if path.startswith(('/api/v2/admin/', '/api/v3/admin/', '/api/v3/lms/admin/')) else 'auth'
            csrf = self.call('GET', f'/api/v2/{portal}/csrf')
            headers[csrf['headerName']] = csrf['token']
        if body is not None:
            headers['Content-Type'] = 'application/json'
        request = urllib.request.Request(ORIGIN + path,
            data=json.dumps(body, ensure_ascii=False).encode('utf-8') if body is not None else None,
            headers=headers, method=method)
        try:
            response = self.opener.open(request, timeout=90)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            raw = response.read()
            value = json.loads(raw.decode('utf-8')) if raw else None
            if response.status != expected:
                code = value.get('error_code', 'UNKNOWN') if isinstance(value, dict) else 'INVALID_JSON'
                # Deliberately exclude request body, server detail, headers, cookies, and credential values.
                raise AssertionError(f'{method} {path}: expected {expected}, received {response.status}, code={code}')
            return value

    def has_cookie(self, name):
        return any(cookie.name == name for cookie in self.cookies)


class TotpScheduler:
    def __init__(self, admin, progress):
        self.admin = admin
        self.progress = progress
        self.used_steps = {}
        self.synchronized = False

    def wait_until(self, deadline, label):
        while time.time() < deadline:
            remaining = deadline - time.time()
            self.progress(f'{label}: đợi tối đa {int(remaining) + 1}s')
            time.sleep(min(20, max(.05, remaining)))

    def credentials(self, username):
        # A cloned DB can contain a just-used minute from its source. Start in a genuinely new period.
        if not self.synchronized:
            self.wait_until((int(time.time()) // 60 + 1) * 60 + .4, 'Đồng bộ TOTP 60 giây')
            self.synchronized = True
        for _ in range(4):
            issue = self.admin.call('POST', f'/api/v2/admin/totp/{username}', {})
            assert issue['periodSeconds'] == 60
            assert isinstance(issue['code'], str) and len(issue['code']) == 6 and issue['code'].isascii() and issue['code'].isdigit()
            until = instant(issue['validUntil'])
            step = int(until // 60) - 1
            if step <= self.used_steps.get(username, -1) or until - time.time() < 8:
                self.wait_until(until + .4, 'Chờ TOTP mới chưa sử dụng')
                continue
            return issue['code'], step
        raise AssertionError('Could not obtain a fresh server-issued TOTP period')

    def consumed(self, username, step):
        self.used_steps[username] = step

    def login(self, client, username, alias=None):
        code, step = self.credentials(username)
        result = client.call('POST', '/api/v2/auth/login', {'username': alias or username, 'password': USER_PASSWORD, 'totp': code})
        self.consumed(username, step)
        assert result['username'] == username
        assert client.has_cookie(COOKIE_PREFIX + '_USER_SESSION')
        return result

    def confirm(self, client, username, challenge_id, expected=200):
        code, step = self.credentials(username)
        # Reauthentication consumes the code even when a subsequent stale-document check rejects the action.
        self.consumed(username, step)
        return client.call('POST', '/api/v3/signatures/confirm',
            {'challengeId': challenge_id, 'password': USER_PASSWORD, 'totp': code}, expected)


def grade_body(row, **changes):
    result = {key: row[key] for key in ('tx1', 'tx2', 'exempt_tx2', 'midterm', 'final_exam')}
    result.update(changes)
    return result


def check_authenticated_qwen(student, admin, actor):
    before = admin.call('GET', '/api/v2/admin/audit')['events']
    watermark = max((int(event['id']) for event in before), default=0)
    prompt = 'Tính 2 + 2; trả lời ngắn gọn bằng tiếng Việt.'
    answer = student.call('POST', '/api/v2/ai/chat', {'message': prompt})
    assert isinstance(answer, dict) and answer.get('model') == 'qwen3:0.6b'
    reply = answer.get('reply')
    assert isinstance(reply, str) and reply.strip(), 'Qwen3 returned no real reply'
    events = admin.call('GET', '/api/v2/admin/audit')['events']
    own = [event for event in events if int(event['id']) > watermark
        and event['actor'] == actor and event['action'].startswith('AI_CHAT_')]
    assert {event['action'] for event in own} == {'AI_CHAT_REQUEST', 'AI_CHAT_COMPLETE'}, 'Actor-scoped Qwen audit pair missing'
    assert len(own) == 2 and all(event['target'] == 'qwen3' for event in own)
    # Only this fixed, harmless arithmetic exchange is recorded. No user data or credentials enter the model.
    return {'model': answer['model'], 'prompt': prompt, 'reply': reply, 'replyCharacters': len(reply),
        'replySha256': hashlib.sha256(reply.encode('utf-8')).hexdigest(),
        'actor': actor, 'reusedAuthenticatedStudentSession': True,
        'auditEvents': [{key: event[key] for key in ('id', 'actor', 'action', 'target')} for event in own]}


def wait_for_qwen_capacity(progress):
    deadline = time.monotonic() + 600
    while True:
        capacity = available_memory()
        if capacity['availablePhysicalBytes'] >= 800 * 1024 ** 2 and capacity['availableCommitBytes'] >= 2 * 1024 ** 3:
            return capacity
        if time.monotonic() >= deadline:
            raise RuntimeError('Insufficient RAM/commit for Qwen; no model request was made')
        progress('Chờ RAM trước AI: physicalMiB=' + str(capacity['availablePhysicalBytes'] // 1024 ** 2)
            + ', commitMiB=' + str(capacity['availableCommitBytes'] // 1024 ** 2) + '; đợi20s, giữ nguyên process khác')
        time.sleep(20)


def verify_public_artifact(openssl, directory, record, server_proof, expected_actor, action, target, fingerprint):
    assert record['username'] == expected_actor and record['action'] == action and record['target_id'] == target
    assert record['algorithm'] == 'SHA256withRSA' and record['provider_assurance'] == 'DEVELOPMENT_SELF_SIGNED'
    assert record['certificate_fingerprint'] == fingerprint
    assert server_proof['verificationValid'] is True and server_proof['documentHashValid'] is True
    assert server_proof['legalValidityAsserted'] is False and server_proof['qualifiedTimestamp'] is False
    payload = record['payload_json'].encode('utf-8')
    assert hashlib.sha256(payload).hexdigest() == record['payload_hash']
    document = json.loads(payload)
    assert document['actor'] == expected_actor and document['action'] == action and document['targetId'] == target
    certificate = base64.b64decode(record['certificate_base64'], validate=True)
    signature = base64.b64decode(record['signature_base64'], validate=True)
    assert hashlib.sha256(certificate).hexdigest() == fingerprint
    directory.mkdir(parents=True, exist_ok=False)
    payload_path = directory / 'document.json'
    certificate_path = directory / 'certificate.der'
    signature_path = directory / 'signature.bin'
    public_key_path = directory / 'public-key.pem'
    # The exact signed UTF-8 bytes are preserved; no JSON pretty-printing or newline insertion.
    payload_path.write_bytes(payload)
    certificate_path.write_bytes(certificate)
    signature_path.write_bytes(signature)
    exported = subprocess.run([str(openssl), 'x509', '-inform', 'DER', '-in', str(certificate_path), '-pubkey', '-noout'],
        capture_output=True, check=False)
    assert exported.returncode == 0, 'OpenSSL could not read the public staging certificate'
    public_key_path.write_bytes(exported.stdout)
    command = [str(openssl), 'dgst', '-sha256', '-verify', str(public_key_path), '-signature', str(signature_path)]
    verified = subprocess.run(command + [str(payload_path)], capture_output=True, check=False)
    assert verified.returncode == 0, 'Independent OpenSSL verification failed for original document bytes'
    modified = subprocess.run(command, input=payload + b' ', capture_output=True, check=False)
    assert modified.returncode != 0, 'A modified document was unexpectedly accepted'
    (directory / 'record.json').write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding='utf-8')
    proof = {'signatureId': record['id'], 'actor': expected_actor, 'action': action, 'targetId': target,
        'documentSha256': record['payload_hash'], 'certificateFingerprint': fingerprint,
        'serverVerificationValid': True, 'independentOpenSslVerificationValid': True,
        'modifiedDocumentRejected': True, 'legalValidityAsserted': False, 'qualifiedTimestamp': False,
        'providerAssurance': 'DEVELOPMENT_SELF_SIGNED', 'directory': str(directory)}
    (directory / 'verification.json').write_text(json.dumps(proof, ensure_ascii=False, indent=2), encoding='utf-8')
    return proof


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', required=True)
    parser.add_argument('--openssl', default=r'D:\xampp\apache\bin\openssl.exe')
    parser.add_argument('--backend-artifact-sha256', default='')
    parser.add_argument('--check-qwen', action='store_true',
        help='Call real Qwen3 using the existing student fixture session; use only when model RAM is available.')
    args = parser.parse_args()
    if args.backend_artifact_sha256 and (len(args.backend_artifact_sha256) != 64 or any(ch not in '0123456789abcdefABCDEF' for ch in args.backend_artifact_sha256)):
        raise SystemExit('Backend artifact SHA-256 must contain 64 hexadecimal characters.')
    output = Path(args.output).resolve()
    if output.exists():
        raise SystemExit('Evidence output already exists; choose a fresh output file and preserve prior evidence.')
    openssl = Path(args.openssl).resolve()
    if not openssl.is_file():
        raise SystemExit('An existing OpenSSL executable is required for independent public-artifact verification.')
    version = subprocess.run([str(openssl), 'version'], capture_output=True, text=True, check=False)
    if version.returncode:
        raise SystemExit('OpenSSL is not available; independent verification cannot be claimed.')
    output.parent.mkdir(parents=True, exist_ok=True)
    artifact_root = output.with_name(output.stem + '-artifacts')
    if artifact_root.exists():
        raise SystemExit('Artifact directory already exists; choose fresh evidence output.')
    run_id = uuid.uuid4().hex[:12]
    teacher_name, board_name, student_name = ('sign_teacher_' + run_id, 'sign_board_' + run_id, 'sign_student_' + run_id)
    learner_a, learner_b = 'SGA' + run_id.upper(), 'SGB' + run_id.upper()
    admin, teacher, board, student = Client(), Client(), Client(), Client()
    checks, artifacts, fixture = [], [], {'runId': run_id}
    qwen_check = {'requested': args.check_qwen, 'attempted': False, 'completed': False}
    started_at = datetime.now(timezone.utc).isoformat()
    def progress(message):
        print(message, flush=True)
    def passed(name, **detail):
        checks.append({'name': name, 'status': 'passed', **detail})
        progress(name + ': passed')
    def items(client, resource):
        return client.call('GET', '/api/v3/lms/' + resource)['items']
    def create(client, resource, body):
        return client.call('POST', '/api/v3/lms/' + resource, body)['item']
    def update(client, resource, row, body):
        return client.call('PUT', '/api/v3/lms/' + resource + '/' + row['id'], {**body, 'version': row['version']})['item']
    def grade(client, student_code):
        return next(row for row in items(client, 'grades') if row['sheet_id'] == fixture['sheetId'] and row['student_code'] == student_code)
    def sheet():
        return next(row for row in items(teacher, 'grade-sheets') if row['id'] == fixture['sheetId'])
    def challenge(client, actor, action, target):
        value = client.call('POST', '/api/v3/signatures/challenges', {'action': action, 'targetId': target})
        envelope = json.loads(value['document'])
        assert envelope['actor'] == actor and envelope['action'] == action and envelope['targetId'] == target
        return value
    def persist_proof(client, actor, action, target, signed, name):
        assert signed['verificationValid'] is True and signed['legalValidityAsserted'] is False
        record = client.call('GET', '/api/v3/signatures/' + signed['signatureId'])
        verification = client.call('GET', '/api/v3/signatures/' + signed['signatureId'] + '/verify')
        proof = verify_public_artifact(openssl, artifact_root / name, record, verification, actor, action, target, provider['certificateFingerprint'])
        artifacts.append(proof)
        return proof
    totp = TotpScheduler(admin, progress)
    try:
        health = admin.call('GET', '/api/v2/health')
        assert health['status'] == 'UP' and health['totpPeriodSeconds'] == 60
        admin.call('POST', '/api/v2/admin/login', {'username': ADMIN, 'password': ADMIN_PASSWORD})
        assert admin.has_cookie(COOKIE_PREFIX + '_ADMIN_SESSION')
        provider = admin.call('GET', '/api/v3/admin/signing/status')
        assert provider['configured'] is True and provider['providerAssurance'] == 'DEVELOPMENT_SELF_SIGNED'
        assert provider['algorithm'] == 'SHA256withRSA' and provider['legalValidityAsserted'] is False
        passed('configured_self_signed_pkcs12_and_isolated_admin_cookie', certificateFingerprint=provider['certificateFingerprint'])
        academic = '/api/v3/lms/admin/'
        year = admin.call('POST', academic + 'years', {'name': 'SIGN-' + run_id, 'start_date': '2027-08-01', 'end_date': '2028-07-31'})['item']
        term = admin.call('POST', academic + 'semesters', {'year_id': year['id'], 'name': 'HK1 signing acceptance', 'start_date': '2027-08-01', 'end_date': '2028-01-31'})['item']
        assert term['start_date'] == '2027-08-01' and term['end_date'] == '2028-01-31'
        subject = admin.call('POST', academic + 'subjects', {'code': 'SG' + run_id, 'name': 'Môn ký staging ' + run_id})['item']
        clazz = admin.call('POST', academic + 'classes', {'id': 'SG' + run_id, 'year_id': year['id'], 'name': 'Lớp ký staging ' + run_id})['item']
        for learner, label in ((learner_a, 'A'), (learner_b, 'B')):
            admin.call('POST', academic + 'students', {'student_code': learner, 'class_id': clazz['id'], 'full_name': 'Học sinh ký fixture ' + label + ' ' + run_id})
            admin.call('POST', academic + 'enrolments', {'class_id': clazz['id'], 'semester_id': term['id'], 'student_code': learner})
        for username, label, roles, classes, learners in ((teacher_name, 'Maker', ['ROLE_BOARD', 'ROLE_TEACHER'], [clazz['id'], '12A1'], []), (board_name, 'Checker', ['ROLE_BOARD'], [], []), (student_name, 'Learner', ['ROLE_STUDENT'], [], [learner_a])):
            admin.call('POST', '/api/v3/admin/accounts', {'username': username, 'fullName': 'Ký fixture ' + label + ' ' + run_id, 'password': USER_PASSWORD, 'admin': False, 'roles': roles, 'assignedClasses': classes, 'studentCodes': learners})
        fixture.update({'teacher': teacher_name, 'checker': board_name, 'student': student_name, 'studentCodes': [learner_a, learner_b]})
        admin.call('POST', academic + 'teacher-assignments', {'class_id': clazz['id'], 'semester_id': term['id'], 'subject_id': subject['id'], 'username': teacher_name.upper()})
        scope = {'class_id': clazz['id'], 'semester_id': term['id'], 'subject_id': subject['id']}
        teacher.call('GET', '/api/v3/lms/catalog', expected=401)
        totp.login(teacher, teacher_name, alias=teacher_name.upper())
        totp.login(board, board_name)
        totp.login(student, student_name)
        assert not teacher.has_cookie(COOKIE_PREFIX + '_ADMIN_SESSION')
        passed('canonical_teacher_alias_distinct_board_student_sessions_and_totp60')
        legacy_before = teacher.call('GET', '/api/v2/grades?classId=12A1')['grades']
        # A new fixture key absent from V1 cannot overwrite any protected original row.
        legacy_denied = teacher.call('PUT', '/api/v2/classes/' + clazz['id'] + '/grades/' + learner_a,
            {'tx1': 8, 'tx2': 8, 'exempt_tx2': False, 'midterm': 8, 'final_exam': 8, 'version': 0}, 403)
        assert legacy_denied['error_code'] == 'LEGACY_GRADES_READ_ONLY'
        assert teacher.call('GET', '/api/v2/grades?classId=12A1')['grades'] == legacy_before
        book = create(teacher, 'grade-sheets', {**scope, 'title': 'Acceptance ' + run_id})
        fixture.update({'yearId': year['id'], 'semesterId': term['id'], 'classId': clazz['id'], 'subjectId': subject['id'], 'sheetId': book['id']})
        for learner, score in [(learner_a, 8.0), (learner_b, 7.0)]:
            create(teacher, 'grades', {'sheet_id': book['id'], 'student_code': learner, 'tx1': score, 'tx2': score, 'exempt_tx2': False, 'midterm': score, 'final_exam': score})
        passed('fresh_v3_fixture_only_and_legacy_business_rows_read_only', fixture=dict(fixture))
        expired = challenge(teacher, teacher_name, 'GRADE_SHEET_LOCK', book['id'])
        stale = challenge(teacher, teacher_name, 'GRADE_SHEET_LOCK', book['id'])
        foreign = board.call('POST', '/api/v3/signatures/confirm', {'challengeId': stale['challengeId'], 'password': USER_PASSWORD, 'totp': '000000'}, 404)
        assert foreign['error_code'] == 'SIGNING_CHALLENGE_NOT_FOUND'
        before = grade(teacher, learner_a)
        update(teacher, 'grades', before, grade_body(before, tx1=8.25))
        rejected = totp.confirm(teacher, teacher_name, stale['challengeId'], 409)
        assert rejected['error_code'] == 'SIGNING_TARGET_CHANGED' and sheet()['status'] == 'DRAFT' and sheet()['signature_id'] is None
        passed('foreign_challenge_and_stale_document_rejected_before_publication')
        student.call('POST', '/api/v3/signatures/challenges', {'action': 'GRADE_SHEET_LOCK', 'targetId': book['id']}, 403)
        board.call('POST', '/api/v3/signatures/challenges', {'action': 'GRADE_SHEET_LOCK', 'targetId': book['id']}, 403)
        code, step = totp.credentials(teacher_name)
        first_request = challenge(teacher, teacher_name, 'GRADE_SHEET_LOCK', book['id'])
        totp.consumed(teacher_name, step)
        first = teacher.call('POST', '/api/v3/signatures/confirm', {'challengeId': first_request['challengeId'], 'password': USER_PASSWORD, 'totp': code})
        persist_proof(teacher, teacher_name, 'GRADE_SHEET_LOCK', book['id'], first, '01-grade-lock')
        replay = teacher.call('POST', '/api/v3/signatures/confirm', {'challengeId': first_request['challengeId'], 'password': USER_PASSWORD, 'totp': code}, 409)
        assert replay['error_code'] == 'SIGNING_CHALLENGE_CONSUMED'
        student.call('GET', '/api/v3/signatures/' + first['signatureId'], expected=403)
        visible = [row for row in items(student, 'grades') if row['sheet_id'] == book['id']]
        assert len(visible) == 1 and visible[0]['student_code'] == learner_a
        locked = grade(teacher, learner_a)
        teacher.call('PUT', '/api/v3/lms/grades/' + locked['id'], {**grade_body(locked, tx1=9.1), 'version': locked['version']}, 409)
        assert sheet()['status'] == 'LOCKED' and sheet()['signature_id'] == first['signatureId']
        passed('real_grade_signature_independent_verify_replay_and_student_scope')
        appeal = create(teacher, 'appeals', {'sheet_id': book['id'], 'student_code': learner_a.lower(), 'reason': 'Phúc khảo fixture ' + run_id})
        assert appeal['maker_username'] == teacher_name and appeal['student_code'] == learner_a
        denied = teacher.call('POST', '/api/v3/signatures/challenges', {'action': 'APPEAL_APPROVE', 'targetId': appeal['id']}, 403)
        assert denied['error_code'] == 'MAKER_CHECKER_REQUIRED'
        code, step = totp.credentials(board_name)
        appeal_request = challenge(board, board_name, 'APPEAL_APPROVE', appeal['id'])
        totp.consumed(board_name, step)
        approved = board.call('POST', '/api/v3/signatures/confirm', {'challengeId': appeal_request['challengeId'], 'password': USER_PASSWORD, 'totp': code})
        persist_proof(board, board_name, 'APPEAL_APPROVE', appeal['id'], approved, '02-board-appeal')
        window = sheet()
        assert window['status'] == 'UNLOCKED' and window['unlock_maker_username'] == teacher_name and window['unlocked_student_code'] == learner_a
        assert 0 < instant(window['unlock_until']) - time.time() <= 86402
        mine, other = grade(teacher, learner_a), grade(teacher, learner_b)
        corrected = update(teacher, 'grades', mine, grade_body(mine, tx1=9.25))
        teacher.call('PUT', '/api/v3/lms/grades/' + other['id'], {**grade_body(other, tx1=10), 'version': other['version']}, 409)
        board.call('PUT', '/api/v3/lms/grades/' + corrected['id'], {**grade_body(corrected), 'version': corrected['version']}, 403)
        assert sheet()['status'] == 'UNLOCKED' and sheet()['signature_id'] is None
        assert not [row for row in items(student, 'grades') if row['sheet_id'] == book['id']]
        passed('real_distinct_board_appeal_narrow_maker_student_window_and_unpublished_edits')
        code, step = totp.credentials(teacher_name)
        relock_request = challenge(teacher, teacher_name, 'GRADE_SHEET_LOCK', book['id'])
        totp.consumed(teacher_name, step)
        relocked = teacher.call('POST', '/api/v3/signatures/confirm', {'challengeId': relock_request['challengeId'], 'password': USER_PASSWORD, 'totp': code})
        persist_proof(teacher, teacher_name, 'GRADE_SHEET_LOCK', book['id'], relocked, '03-grade-relock')
        final_sheet = sheet()
        assert final_sheet['status'] == 'LOCKED' and final_sheet['signature_id'] == relocked['signatureId']
        assert final_sheet['unlock_until'] is None and final_sheet['unlock_maker_username'] is None and final_sheet['unlocked_student_code'] is None
        visible = [row for row in items(student, 'grades') if row['sheet_id'] == book['id']]
        assert len(visible) == 1 and visible[0]['tx1'] == 9.25
        assert teacher.call('GET', '/api/v3/signatures/' + first['signatureId'] + '/verify')['verificationValid'] is True
        passed('corrected_grade_relocked_with_new_signature_and_old_proof_preserved')
        slot = create(board, 'timetable', {**scope, 'teacher_username': teacher_name.upper(), 'weekday': 7, 'start_period': 12, 'end_period': 12, 'room': 'SIGN-' + run_id})
        board.call('POST', '/api/v3/lms/timetable', {**scope, 'teacher_username': teacher_name, 'weekday': 7, 'start_period': 12, 'end_period': 12, 'room': 'OTHER-' + run_id}, 409)
        code, step = totp.credentials(board_name)
        timetable_request = challenge(board, board_name, 'TIMETABLE_APPROVE', slot['id'])
        totp.consumed(board_name, step)
        timetable = board.call('POST', '/api/v3/signatures/confirm', {'challengeId': timetable_request['challengeId'], 'password': USER_PASSWORD, 'totp': code})
        persist_proof(board, board_name, 'TIMETABLE_APPROVE', slot['id'], timetable, '04-timetable')
        assert any(row['id'] == slot['id'] and row['status'] == 'APPROVED' for row in items(student, 'timetable'))
        board.call('PUT', '/api/v3/lms/timetable/' + slot['id'], {**scope, 'teacher_username': teacher_name, 'weekday': 7, 'start_period': 11, 'end_period': 11, 'room': slot['room'], 'version': slot['version'] + 1}, 409)
        passed('real_timetable_signature_collision_guard_publication_and_locked_schedule')
        totp.wait_until(instant(expired['expiresAt']) + .2, 'Chờ challenge hết hạn tự nhiên')
        expired_result = teacher.call('POST', '/api/v3/signatures/confirm', {'challengeId': expired['challengeId'], 'password': USER_PASSWORD, 'totp': '000000'}, 410)
        assert expired_result['error_code'] == 'SIGNING_CHALLENGE_EXPIRED'
        passed('natural_challenge_expiration_without_database_clock_or_counter_changes')
        assert len(artifacts) == 4 and {record['action'] for record in artifacts} == {'GRADE_SHEET_LOCK', 'APPEAL_APPROVE', 'TIMETABLE_APPROVE'}
        assert len({record['signatureId'] for record in artifacts}) == 4
        assert teacher.call('GET', '/api/v2/grades?classId=12A1')['grades'] == legacy_before
        passed('four_independently_verified_artifacts_and_legacy_rows_still_unchanged')
        if args.check_qwen:
            qwen_check['capacityBeforeRequest'] = wait_for_qwen_capacity(progress)
            qwen_check['attempted'] = True
            qwen_check.update(check_authenticated_qwen(student, admin, student_name), completed=True)
            passed('authenticated_real_qwen3_reply_and_actor_scoped_audit', **qwen_check)
    except Exception as error:
        checks.append({'name': 'full_signed_acceptance', 'status': 'failed', 'error': type(error).__name__ + ': ' + str(error)})
        raise
    finally:
        cleanup = []
        for label, client, portal in (('maker', teacher, 'auth'), ('checker', board, 'auth'), ('learner', student, 'auth'), ('admin', admin, 'admin')):
            try:
                client.call('POST', f'/api/v2/{portal}/logout', {})
                cleanup.append({'session': label, 'status': 'confirmed_logged_out'})
            except Exception as cleanup_error:
                cleanup.append({'session': label, 'status': 'not_confirmed', 'errorType': type(cleanup_error).__name__})
        result = {'origin': ORIGIN, 'cookiePrefix': COOKIE_PREFIX, 'startedAt': started_at,
            'finishedAt': datetime.now(timezone.utc).isoformat(), 'backendArtifactSha256': args.backend_artifact_sha256,
            'opensslVersion': version.stdout.strip(), 'opensslExecutableSha256': hashlib.sha256(openssl.read_bytes()).hexdigest(),
            'fixture': fixture, 'checks': checks, 'artifacts': artifacts, 'sessionCleanup': cleanup,
            'qwenCheck': qwen_check,
            'passed': len(artifacts) == 4 and bool(checks) and all(check['status'] == 'passed' for check in checks) and all(item['status'] == 'confirmed_logged_out' for item in cleanup),
            'scope': 'Fresh V3 fixture on isolated signing/mobile instance only; no private keys, MFA resets, old business updates or external payment settlement.',
            'trust': 'Approved development self-signed PKCS12; mathematical signature verification is not legal/CA/qualified-timestamp assurance.'}
        with output.open('x', encoding='utf-8') as handle:
            json.dump(result, handle, ensure_ascii=False, indent=2)
        print('Evidence: ' + str(output), flush=True)


if __name__ == '__main__':
    main()
