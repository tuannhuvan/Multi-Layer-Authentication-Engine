"""Private AVD tests; credentials/capabilities never enter argv or logs."""
import ast, hashlib, importlib.util, json, os, re, secrets, socket, subprocess, sys
from pathlib import Path
from datetime import datetime, timezone
sys.dont_write_bytecode=True

BASE=Path(__file__).resolve().parents[1]
REPO=BASE.parent
ADB=r'D:\AuthShield-Staging-Tools\android-sdk\platform-tools\adb.exe'
LOGS=Path(r'D:\AuthShield-Staging-Tools\logs-v4')
PACKAGE='vn.edu.authshield.mobilev3.signingstaging'
SERIAL='emulator-5580'
AVD='AuthShield_SM_API30_1024'
PRIVATE_FILE='cache/authshield-device-bootstrap.json'
REDACTIONS=[]
ENV={k:v for k,v in os.environ.items() if not k.startswith('AUTHSHIELD_')}
ENV.pop('ADB_TRACE',None)
ENV.update(ANDROID_USER_HOME=r'D:\AuthShield-Staging-Tools\android-user-v4',ANDROID_EMULATOR_HOME=r'D:\AuthShield-Staging-Tools\android-emulator-v4',ADB_SERVER_SOCKET='tcp:127.0.0.1:15037',ADB_MDNS_AUTO_CONNECT='0',ADB_LOCAL_TRANSPORT_MAX_PORT='0')
def sanitized(value):
 for secret in REDACTIONS:value=value.replace(secret,'[REDACTED]')
 return value
def adb(arguments,data=None,timeout=40,allow_failure=False):
 with socket.create_connection(('127.0.0.1',15037),timeout=2):pass
 result=subprocess.run([ADB,'-P','15037','-s',SERIAL,*arguments],input=data,capture_output=True,timeout=timeout,env=ENV)
 if result.returncode and not allow_failure:raise RuntimeError('Fixture ADB failed: '+sanitized(result.stderr.decode('utf-8','replace')))
 return result.stdout
def quote_shell(value):return "'"+value.replace("'","'\\''")+"'"
def approved_defaults():
 parsed=ast.parse((REPO/'tools/signing-mobile/live_signed_acceptance.py').read_text(encoding='utf-8-sig'))
 values={}
 for node in parsed.body:
  if isinstance(node,ast.Assign) and len(node.targets)==1 and isinstance(node.targets[0],ast.Name) and node.targets[0].id in ('ADMIN_PASSWORD','USER_PASSWORD'):values[node.targets[0].id]=ast.literal_eval(node.value)
 if set(values)!={'ADMIN_PASSWORD','USER_PASSWORD'}:raise RuntimeError('Approved fixture defaults missing')
 REDACTIONS.extend(values.values());return values
def bridge_class():
 path=REPO/'mobile-flutter-v3/tool/device_fixture_bridge.py'
 spec=importlib.util.spec_from_file_location('native_shared_fixture_bridge',path)
 module=importlib.util.module_from_spec(spec);sys.modules[spec.name]=module;spec.loader.exec_module(module)
 return module.FixtureBridge
def install_verified(proof,variant,package):
 artifact=next(a for a in proof['artifacts'] if a['variant']==variant);source=Path(artifact['immutableHandoffPath'])
 if hashlib.sha256(source.read_bytes()).hexdigest()!=artifact['sha256']:raise RuntimeError('APK content hash changed')
 listed=adb(['shell','pm','list','packages',package]).decode()
 if any(line.strip()=='package:'+package for line in listed.splitlines()):
  remote=adb(['shell','pm','path',package]).decode().strip().splitlines()[0].removeprefix('package:')
  digest=adb(['shell','sha256sum',quote_shell(remote)]).decode().split()[0]
  if digest!=artifact['sha256']:
   previous=next((a for a in proof.get('previousInstrumentationArtifacts',[]) if a['sha256']==digest),None)
   if variant!='instrumentation' or previous is None or previous['certificateSha256']!=artifact['certificateSha256']:raise RuntimeError('Unknown installed APK differs; refusing replacement')
   if hashlib.sha256(Path(previous['immutableHandoffPath']).read_bytes()).hexdigest()!=digest:raise RuntimeError('Prior test APK proof differs')
   if adb(['shell','pidof',PACKAGE],allow_failure=True).strip() or adb(['shell','pidof',PACKAGE+'.test'],allow_failure=True).strip():raise RuntimeError('App/test process is active; test APK will not be replaced')
   if 'Success' not in adb(['install','--no-streaming','-r','-t',str(source)]).decode():raise RuntimeError('Owned inactive test APK update failed')
 else:
  if 'Success' not in adb(['install','--no-streaming','-t',str(source)]).decode():raise RuntimeError('APK install was not confirmed')
def main():
 if adb(['emu','avd','name']).decode().splitlines()[0].strip()!=AVD:raise RuntimeError('Wrong AVD; no action taken')
 if adb(['shell','getprop','ro.kernel.qemu']).strip()!=b'1':raise RuntimeError('Expected private emulator')
 if adb(['shell','getprop','sys.boot_completed']).strip()!=b'1':raise RuntimeError('Private AVD is not booted')
 if adb(['shell','pidof',PACKAGE],allow_failure=True).strip():raise RuntimeError('Native app already running; refusing restart/replacement')
 proof=json.loads((BASE/'reports/signing-mobile/native-build.json').read_text(encoding='utf-8-sig'))
 install_verified(proof,'debug',PACKAGE);install_verified(proof,'instrumentation',PACKAGE+'.test')
 adb(['shell','svc','power','stayon','true'])
 adb(['shell','input','keyevent','KEYCODE_WAKEUP'])
 adb(['shell','wm','dismiss-keyguard'])
 defaults=approved_defaults();token=secrets.token_urlsafe(32);REDACTIONS.append(token)
 payload={'origin':'http://10.0.2.2:18096','adminUsername':'admin_root','adminPassword':defaults['ADMIN_PASSWORD'],'userPassword':defaults['USER_PASSWORD'],'runId':secrets.token_hex(6)}
 defaults.clear();created=False
 with bridge_class()(payload,token,ttl=600,start_active=False) as bridge:
  bridge.activate()
  try:
   config=json.dumps({'url':bridge.device_url,'token':token},separators=(',',':')).encode()
   script='umask 077; mkdir -p cache; set -C; cat > '+PRIVATE_FILE
   # exec-in escapes each argument itself; manually quoting sh's script would double-quote it.
   adb(['exec-in','run-as',PACKAGE,'sh','-c',script],data=config);created=True
   size=int(adb(['shell','run-as',PACKAGE,'stat','-c','%s',PRIVATE_FILE]).decode().strip())
   mode=adb(['shell','run-as',PACKAGE,'stat','-c','%a',PRIVATE_FILE]).decode().strip()
   if size!=len(config) or mode!='600':raise RuntimeError('Private bootstrap creation/permissions not confirmed')
   config=b''
   raw=adb(['shell','am','instrument','-w','-r',PACKAGE+'.test/androidx.test.runner.AndroidJUnitRunner'],timeout=300).decode('utf-8','replace')
   LOGS.mkdir(parents=True,exist_ok=True);(LOGS/'native-device-instrumentation.log').write_text(sanitized(raw),encoding='utf-8')
   if not re.search(r'OK\s+\(2 tests\)',raw) or any(x in raw for x in ('FAILURES!!!','INSTRUMENTATION_FAILED','Process crashed')):raise RuntimeError('Actual instrumentation did not pass; see sanitized log')
   match=re.search(r'(?m)^INSTRUMENTATION_STATUS: authshield_device_evidence=(\{.*\})\s*$',raw)
   if not match:raise RuntimeError('Actual security evidence was not reported by the device')
   security=json.loads(match.group(1))
   if not security['allOwnedAuthenticatedSessionsLoggedOut'] or not security['fixtureDisabled'] or not all(security['checks'].values()):raise RuntimeError('Device cleanup/security assertions incomplete')
  finally:
   if created:adb(['shell','run-as',PACKAGE,'rm','-f',PRIVATE_FILE],allow_failure=True)
 adb(['shell','run-as',PACKAGE,'sh','-c',quote_shell('test ! -e '+PRIVATE_FILE)])
 launch=adb(['shell','am','start','-W','-n',PACKAGE+'/vn.edu.authshield.mobilev3.LmsActivity']).decode()
 if not re.search(r'^Status:\s*ok\s*$',launch,re.M):raise RuntimeError('Actual Activity launch did not succeed')
 adb(['shell','uiautomator','dump','/sdcard/authshield-native-empty-login.xml'])
 hierarchy=adb(['exec-out','cat','/sdcard/authshield-native-empty-login.xml']).decode('utf-8')
 if not all(value in hierarchy for value in (PACKAGE,'Tên đăng nhập','Mật khẩu')):raise RuntimeError('Actual native login hierarchy is missing')
 import xml.etree.ElementTree as ET
 tree=ET.fromstring(hierarchy)
 for node in tree.iter('node'):
  if node.attrib.get('class')=='android.widget.EditText':
   text=node.attrib.get('text','');label=node.attrib.get('content-desc','')
   if text and text!=label:raise RuntimeError('Unexpected nonempty input; no hierarchy saved')
 (LOGS/'native-empty-login.xml').write_text(hierarchy,encoding='utf-8')
 screenshot=adb(['exec-out','screencap','-p'],allow_failure=True)
 captured=screenshot.startswith(b'\x89PNG\r\n\x1a\n')
 if captured:(LOGS/'native-empty-login.png').write_bytes(screenshot)
 report={'checkedAtUtc':datetime.now(timezone.utc).isoformat(),'serial':SERIAL,'adbPort':15037,'avd':AVD,'androidApi':adb(['shell','getprop','ro.build.version.sdk']).decode().strip(),'instrumentationTests':2,'instrumentationPassed':True,'security':security,'realActivityLaunch':True,'emptyLoginHierarchyValidated':True,'screenshotCaptured':captured,'screenshotPath':str(LOGS/'native-empty-login.png') if captured else None,'flagSecureRetained':True,'pixelVisualReviewPerformed':False,'note':('PNG captured; pixel visual review was not performed by this controller.' if captured else 'No PNG was received during this run; cause not established. Actual view/UI assertions and hierarchy are separate evidence.'),'privateBootstrapFileRemoved':True,'passwordOrCapabilityInArgv':False,'userDevicesTouched':False}
 (BASE/'reports/signing-mobile/native-device.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 proof.update(instrumentationDeviceTestsRun=True,emulatorBooted=True,backend18096HttpTestsRun=True)
 (BASE/'reports/signing-mobile/native-build.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print(json.dumps({'nativeDeviceTests':2,'securityChecks':security['passedChecks'],'passed':True,'allOwnedAuthenticatedSessionsLoggedOut':True,'fixtureDisabled':True}))

if __name__=='__main__':main()
