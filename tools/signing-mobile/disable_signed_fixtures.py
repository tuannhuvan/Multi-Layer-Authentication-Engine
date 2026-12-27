"""Disable nine evidenced signing fixtures through admin API; SQL checks are read-only."""
import argparse, hashlib, json, math, os, re, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path
from live_signed_acceptance import ADMIN, ADMIN_PASSWORD, Client, COOKIE_PREFIX, ORIGIN

ROOT=Path(__file__).resolve().parents[2]
PRIVATE=Path(os.environ['LOCALAPPDATA'])/'AuthShield-Signing-Mobile-Staging'
REPORTS=('signed-acceptance-e030-run1.json','signed-acceptance-28b017-run2.json','signed-acceptance-6e6326-run3.json')

def targets(baseline):
 actors,runs={},[]
 for name in REPORTS:
  path=ROOT/'reports/signing-mobile'/name
  report=json.loads(path.read_text(encoding='utf-8'));fixture=report['fixture'];run_id=fixture['runId']
  assert report['passed'] and report['origin']==ORIGIN and report['cookiePrefix']==COOKIE_PREFIX
  assert len(report['artifacts'])==4 and len(report['sessionCleanup'])==4
  assert all(item['status']=='confirmed_logged_out' for item in report['sessionCleanup'])
  assert re.fullmatch('[a-f0-9]{12}',run_id) and fixture['classId']=='SG'+run_id
  assert re.fullmatch('[a-f0-9-]{36}',fixture['sheetId'])
  for key,prefix,roles in [('teacher','sign_teacher_',{'ROLE_BOARD','ROLE_TEACHER'}),('checker','sign_board_',{'ROLE_BOARD'}),('student','sign_student_',{'ROLE_STUDENT'})]:
   username=fixture[key]
   assert username==prefix+run_id and username not in baseline['accounts'] and username!=ADMIN and username not in actors
   actors[username]={'roles':roles,'startedAt':report['startedAt'],'finishedAt':report['finishedAt'],'report':name,'classId':fixture['classId'],'studentCode':fixture['studentCodes'][0]}
  runs.append({'report':name,'reportSha256':hashlib.sha256(path.read_bytes()).hexdigest(),'sheetId':fixture['sheetId'],'classId':fixture['classId']})
 assert len(actors)==9
 return actors,runs

class ReadOnlyDatabase:
 def __init__(self):
  self.settings=json.loads((PRIVATE/'database.json').read_text(encoding='utf-8-sig'))
  assert self.settings['port']==13326 and self.settings['schema']=='authshield_staging'
  assert self.settings['url']=='jdbc:mariadb://127.0.0.1:13326/authshield_staging'
  assert Path(self.settings['dataDirectory']).resolve()==PRIVATE/'mariadb-data'
  identity=self.select('SELECT @@port,@@datadir;')[0].split('\t')
  assert identity[0]=='13326' and Path(identity[1].rstrip('/\\')).resolve()==PRIVATE/'mariadb-data'
 def select(self,statement):
  assert statement.startswith('SELECT '),'Only read-only SQL is permitted'
  result=subprocess.run([self.settings['clientExecutable'],'--defaults-extra-file='+self.settings['rootClientConfig'],'--batch','--skip-column-names','authshield_staging'],input=statement.encode('utf-8'),capture_output=True)
  if result.returncode:raise RuntimeError('Read-only database check failed; raw output suppressed')
  return result.stdout.decode('utf-8').splitlines()

def preservation_guard():
 result=subprocess.run([sys.executable,str(ROOT/'tools/signing-mobile/verify_preservation.py')],cwd=ROOT,capture_output=True)
 if result.returncode:raise RuntimeError('Protected source/business-row guard failed; no further fixture updates permitted')
 return json.loads(result.stdout.decode('utf-8'))

def scopes(account):
 return {key:account[key] for key in ('roles','assignedClasses','studentCodes','lmsAssignments')}

def snapshot(database,names,runs):
 sheets=','.join("'"+run['sheetId']+"'" for run in runs);classes=','.join("'"+run['classId']+"'" for run in runs)
 statements={
  'legacy_grades':'SELECT * FROM grades ORDER BY class_id,student_code;',
  'legacy_appeals':'SELECT * FROM grade_appeals ORDER BY appeal_code;',
  'fixture_grade_sheets':'SELECT * FROM lms_grade_sheets WHERE id IN ('+sheets+') ORDER BY id;',
  'fixture_grades':'SELECT * FROM lms_grades WHERE sheet_id IN ('+sheets+') ORDER BY id;',
  'fixture_appeals':'SELECT * FROM lms_appeals WHERE sheet_id IN ('+sheets+') ORDER BY id;',
  'fixture_timetable':'SELECT * FROM lms_timetable WHERE class_id IN ('+classes+') ORDER BY id;',
  'fixture_signatures':'SELECT * FROM signature_records WHERE username IN ('+names+') ORDER BY id;',
  'fixture_challenges':'SELECT * FROM signature_challenges WHERE username IN ('+names+') ORDER BY id;'}
 return {key:{'rows':len(rows),'sha256':hashlib.sha256('\n'.join(rows).encode('utf-8')).hexdigest()} for key,statement in statements.items() for rows in [database.select(statement)]}

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--output',required=True);args=parser.parse_args()
 output=(ROOT/args.output).resolve();assert output.is_relative_to(ROOT/'reports/signing-mobile')
 output.parent.mkdir(parents=True,exist_ok=True)
 evidence={'startedAtUtc':datetime.now(timezone.utc).isoformat(),'origin':ORIGIN,'databasePort':13326,'accounts':[],'passed':False,'adminSessionLoggedOut':False}
 admin,logged_in=Client(),False
 with output.open('x',encoding='utf-8') as handle:
  try:
   assert ORIGIN=='http://127.0.0.1:18096' and COOKIE_PREFIX=='AUTHSHIELD_SM'
   baseline=json.loads((PRIVATE/'frozen-business-rows.json').read_text(encoding='utf-8'))
   assert len(baseline)==35 and sum(len(rows) for rows in baseline.values())==794
   actors,runs=targets(baseline)
   evidence.update({'runs':runs,'protectedBusinessRows':794,'protectedTables':35,'allTargetsAbsentFromBaseline':True,'preservationBefore':preservation_guard()})
   database=ReadOnlyDatabase();names=','.join("'"+name+"'" for name in sorted(actors))
   creation={row.split('\t')[0]:int(row.split('\t')[1]) for row in database.select('SELECT username,UNIX_TIMESTAMP(created_at) FROM accounts WHERE username IN ('+names+') ORDER BY username;')}
   assert set(creation)==set(actors)
   for username,actor in actors.items():
    start=datetime.fromisoformat(actor['startedAt']).timestamp();finish=datetime.fromisoformat(actor['finishedAt']).timestamp()
    assert math.floor(start)<=creation[username]<=math.ceil(finish),'Actor predates its fixture run'
   count=int(database.select('SELECT COUNT(*) FROM SPRING_SESSION WHERE PRINCIPAL_NAME IN ('+names+') AND EXPIRY_TIME>UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3))*1000;')[0])
   assert count==0,'A fixture account still has an active session'
   evidence.update({'allTargetsCreatedDuringTheirReportedRuns':True,'fixtureActiveSessionsBefore':count})
   before_business=snapshot(database,names,runs)
   admin.call('POST','/api/v2/admin/login',{'username':ADMIN,'password':ADMIN_PASSWORD});logged_in=True
   accounts={row['username']:row for row in admin.call('GET','/api/v3/admin/accounts')['accounts']}
   for username in sorted(actors):
    before,target=accounts[username],actors[username]
    assert before['is_admin'] is False and before['enabled'] is True and set(before['roles'])==target['roles']
    assert before['studentCodes']==([target['studentCode']] if 'ROLE_STUDENT' in target['roles'] else [])
    assert set(before['assignedClasses'])==({'12A1',target['classId']} if 'ROLE_TEACHER' in target['roles'] else set())
    body={key:before[key] for key in ('roles','assignedClasses','studentCodes','version')}
    after=admin.call('PATCH','/api/v3/admin/accounts/'+username,{**body,'enabled':False})
    assert after['username']==username and after['enabled'] is False and after['is_admin'] is False
    assert after['version']==before['version']+1 and scopes(after)==scopes(before)
    evidence['accounts'].append({'username':username,'sourceReport':target['report'],'createdAtUtc':datetime.fromtimestamp(creation[username],timezone.utc).isoformat(),'before':{'version':before['version'],'enabled':before['enabled']},'after':{'version':after['version'],'enabled':after['enabled']},'scopesUnchanged':True})
   final={row['username']:row for row in admin.call('GET','/api/v3/admin/accounts')['accounts']}
   assert all(final[username]['enabled'] is False for username in actors)
   after_business=snapshot(database,names,runs)
   assert after_business==before_business,'A grade/signature/appeal/timetable row changed'
   evidence.update({'businessSnapshotsBefore':before_business,'businessSnapshotsAfter':after_business,'gradeSignatureAppealTimetableRowsUnchanged':True,'disabledFixtureAccounts':len(evidence['accounts']),'passed':True})
  except Exception as error:
   evidence['error']=type(error).__name__+': '+str(error);evidence['passed']=False
  finally:
   if logged_in:
    try:
     admin.call('POST','/api/v2/admin/logout',{});evidence['adminSessionLoggedOut']=True
    except Exception as error:
     evidence['logoutErrorType']=type(error).__name__;evidence['passed']=False
   try:evidence['preservationAfter']=preservation_guard()
   except Exception as error:
    evidence['preservationError']=type(error).__name__+': '+str(error);evidence['passed']=False
   evidence['finishedAtUtc']=datetime.now(timezone.utc).isoformat()
   evidence['scope']='Nine explicit post-baseline signing fixtures only. Enabled=false via existing CSRF-protected admin API; roles/scopes retained; no SQL writes, grade/signature mutation or service control.'
   json.dump(evidence,handle,ensure_ascii=False,indent=2)
 print(json.dumps({'passed':evidence['passed'],'disabledFixtureAccounts':len(evidence['accounts']),'adminSessionLoggedOut':evidence['adminSessionLoggedOut'],'protectedBusinessRows':794,'evidence':str(output)}))
 return 0 if evidence['passed'] else 1

if __name__=='__main__':raise SystemExit(main())
