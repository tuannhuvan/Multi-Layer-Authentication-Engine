"""Disable only fresh Native device-test fixtures; approved credentials stay in memory."""
import sys, importlib.util, pathlib, re, json, datetime
sys.dont_write_bytecode=True
repo=pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0,str(repo/'tools/signing-mobile'))
spec=importlib.util.spec_from_file_location('native_owned_cleanup',repo/'tools/signing-mobile/live_signed_acceptance.py')
module=importlib.util.module_from_spec(spec);sys.modules[spec.name]=module;spec.loader.exec_module(module)
client=module.Client();changed=[]
boot=json.loads(pathlib.Path(r'D:\AuthShield-Staging-Tools\logs-v4\emulator-start.json').read_text(encoding='utf-8-sig'))
minimum=datetime.datetime.fromisoformat(boot['startedAtUtc'].replace('Z','+00:00')).timestamp()*1000-60000
try:
 client.call('POST','/api/v2/admin/login',{'username':module.ADMIN,'password':module.ADMIN_PASSWORD})
 for row in client.call('GET','/api/v3/admin/accounts')['accounts']:
  match=re.fullmatch(r'native_device_([0-9]{13})',row['username'])
  if not match or int(match[1])<minimum or row.get('full_name')!='Thiết bị Native staging' or row.get('is_admin') or not row.get('enabled'):continue
  assert row['assignedClasses']==['NATIVE_DEVICE_'+match[1]]
  updated=client.call('PATCH','/api/v3/admin/accounts/'+row['username'],{'enabled':False,'roles':row['roles'],'assignedClasses':row['assignedClasses'],'studentCodes':row['studentCodes'],'version':row['version']})
  assert updated['enabled'] is False;changed.append(row['username'])
finally:client.call('POST','/api/v2/admin/logout',{})
path=repo/'mobile-android-v3/reports/signing-mobile/failed-fixture-cleanup.json'
path.write_text(json.dumps({'onlyFreshDeviceFixturesDisabled':changed,'allCleanupOwnedAdminSessionsLoggedOut':True,'oldBusinessRowsEdited':False},indent=2)+'\n',encoding='utf-8')
print(json.dumps({'freshFixturesDisabled':len(changed),'cleanupAdminLoggedOut':True}))
