"""Read-only continuity checks for the prior source and all pre-existing business rows in the NEW clone."""
from pathlib import Path
import argparse,hashlib,json,os,re,subprocess
from preservation_policy import additional_protected_identity_links

ROOT=Path(__file__).resolve().parents[2]
PRIVATE=Path(os.environ['LOCALAPPDATA'])/'AuthShield-Signing-Mobile-Staging'
def sql(statement):
 settings=json.loads((PRIVATE/'database.json').read_text(encoding='utf-8-sig'))
 assert settings['port']==13326
 result=subprocess.run([settings['clientExecutable'],'--defaults-extra-file='+settings['rootClientConfig'],'--batch','--skip-column-names','authshield_staging'],input=statement.encode('utf-8'),capture_output=True,check=True)
 return result.stdout.decode('utf-8').splitlines()
def ledger():
 identity=sql('SELECT @@port,@@datadir;')[0].split('\t');assert identity[0]=='13326' and Path(identity[1].rstrip('/\\')).resolve()==PRIVATE/'mariadb-data'
 rows={}
 tables=sql("SELECT table_name FROM information_schema.tables WHERE table_schema=DATABASE() AND table_type='BASE TABLE' ORDER BY table_name;")
 for table in tables:
  assert re.fullmatch('[A-Za-z0-9_]+',table)
  if table.lower() in {'spring_session','spring_session_attributes','login_attempt_windows'}:continue
  keys=sql("SELECT column_name FROM information_schema.key_column_usage WHERE table_schema=DATABASE() AND table_name='"+table+"' AND constraint_name='PRIMARY' ORDER BY ordinal_position;")
  columns=sql("SELECT column_name FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='"+table+"' ORDER BY ordinal_position;")
  if table=='accounts':columns=[name for name in columns if name not in {'failed_attempts','locked_until'}]
  if table=='mfa_credentials':columns=[name for name in columns if name!='last_used_step']
  assert keys and all(re.fullmatch('[A-Za-z0-9_]+',name) for name in keys+columns)
  selected=keys+[name for name in columns if name not in keys]
  result=sql('SELECT '+','.join('`'+name+'`' for name in selected)+' FROM `'+table+'` ORDER BY '+','.join('`'+name+'`' for name in keys)+';')
  rows[table]={'\t'.join(line.split('\t')[:len(keys)]):hashlib.sha256(line.encode('utf-8')).hexdigest() for line in result}
 return rows
parser=argparse.ArgumentParser();parser.add_argument('--capture',action='store_true');args=parser.parse_args()
source=json.loads((ROOT/'tools/signing-mobile/frozen-lms-source.json').read_text(encoding='utf-8'))
source_root=Path(source['root'])
if not source_root.is_dir(): source_root=Path(r'D:\AuthShield-Staging-Tools\archive-20261222-2305')/source_root.name
for name,expected in source['files'].items():
 path=source_root/name
 assert path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==expected,'Previous source changed: '+name
actual=ledger();baseline=PRIVATE/'frozen-business-rows.json'
if args.capture:
 with baseline.open('x',encoding='utf-8') as output:json.dump(actual,output,indent=2)
else:
 expected=json.loads(baseline.read_text(encoding='utf-8'))
 failures=[f'{table}:{key}' for table,entries in expected.items() for key,digest in entries.items() if actual.get(table,{}).get(key)!=digest]
 failures.extend(additional_protected_identity_links(expected,actual))
 assert not failures,'Pre-existing cloned business rows changed: '+', '.join(failures)
print(json.dumps({'previousSourceFilesUnchanged':len(source['files']),'protectedTables':len(actual),'capture':args.capture,'businessRows':sum(len(items) for items in actual.values()),'protectedBaselineRows':sum(len(items) for items in (actual if args.capture else expected).values()),'existingIdentityBindingsVerified':not args.capture,'note':'Only additional fixture rows are permitted. Existing accounts cannot gain roles/classes/MFA or parent links to original children. Session/rate windows and authentication counters are runtime state; credential material is protected.'}))
