"""Read-only advisory lookup for the actual locked production dependency closure."""
import argparse, hashlib, json, re, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
MODULE=ROOT/'mobile-flutter-v3'
DOCS={
 'pubSecurity':'https://dart.dev/tools/pub/security-advisories',
 'pubAdvisoryAPI':'https://github.com/dart-lang/pub/blob/master/doc/repository-spec-v2.md#list-security-advisories-for-a-package',
 'osvQuery':'https://google.github.io/osv.dev/post-v1-query/',
 'osvQueryBatch':'https://google.github.io/osv.dev/post-v1-querybatch/',
 'osvPubEcosystem':'https://ossf.github.io/osv-schema/#affectedpackage-field'}

def inventory():
 paths={key:MODULE/path for key,path in {'lock':'pubspec.lock','graph':'.dart_tool/package_graph.json','config':'.dart_tool/package_config.json','pubspec':'pubspec.yaml'}.items()}
 graph=json.loads(paths['graph'].read_text(encoding='utf-8'));packages={p['name']:p for p in graph['packages']}
 assert graph['roots']==['authshield_lms_v3']
 runtime=set();pending=list(packages['authshield_lms_v3']['dependencies'])
 while pending:
  name=pending.pop()
  if name not in runtime:runtime.add(name);pending.extend(packages[name]['dependencies'])
 records={}
 for name,body in re.findall(r'^  ([a-zA-Z0-9_]+):\n(.*?)(?=^  [a-zA-Z0-9_]+:|^sdks:|\Z)',paths['lock'].read_text(encoding='utf-8'),re.M|re.S):
  record={key:re.search(r'^    '+key+r':\s*(.+)$',body,re.M).group(1).strip('"') for key in ('source','version','dependency')}
  if record['source']=='hosted':assert re.search(r'url:\s*"?https://pub.dev"?\s*$',body,re.M)
  assert record['version']==packages[name]['version']
  records[name]={'name':name,**record,'scope':'runtime' if name in runtime else 'development-only'}
 assert set(records)==set(packages)-{'authshield_lms_v3'}
 assert records['material_ui']['scope']=='runtime' and records['material_ui']['version']=='1.14.0'
 config=json.loads(paths['config'].read_text(encoding='utf-8'))
 return records,{'files':{key:{'path':str(path.relative_to(ROOT)),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()} for key,path in paths.items()},
  'dependencyGraph':'Existing pub-generated package_graph.json; production closure follows dependencies, never root devDependencies.',
  'resolvedVersionsMatchLock':True,'dartGeneratorVersion':config.get('generatorVersion'),'flutterVersion':config.get('flutterVersion')}

def request_json(url,payload=None):
 headers={'Accept':'application/vnd.pub.v2+json' if url.startswith('https://pub.dev/') else 'application/json','User-Agent':'AuthShield-staging-advisory-audit/1.0'}
 if payload is not None:headers['Content-Type']='application/json'
 request=urllib.request.Request(url,data=None if payload is None else json.dumps(payload).encode('utf-8'),headers=headers)
 try:
  with urllib.request.urlopen(request,timeout=25) as response:
   raw=response.read(4*1024**2+1)
   if len(raw)>4*1024**2:raise ValueError('Advisory response exceeds audit size limit')
   return {'httpStatus':response.status,'payload':json.loads(raw.decode('utf-8'))}
 except urllib.error.HTTPError as error:return {'httpStatus':error.code,'error':'HTTPError'}
 except Exception as error:return {'httpStatus':None,'error':type(error).__name__+': '+str(error)}

def pub_lookup(package):
 name,version=package['name'],package['version'];url='https://pub.dev/api/packages/'+name+'/advisories'
 response=request_json(url);result={'url':url,'httpStatus':response['httpStatus'],'lookupComplete':False,'applicableAdvisoryIds':[]}
 if 'error' in response:return result|{'error':response['error']},response
 try:
  advisories=response['payload']['advisories'];assert isinstance(advisories,list)
  for advisory in advisories:
   matching=[a for a in advisory['affected'] if a['package']['name']==name and a['package']['ecosystem']=='Pub']
   assert matching and all(isinstance(a.get('versions'),list) for a in matching),'Pub endpoint must enumerate affected versions'
   if not advisory.get('withdrawn') and any(version in affected['versions'] for affected in matching):result['applicableAdvisoryIds'].append(advisory['id'])
  result.update(lookupComplete=True,packageAdvisoriesReturned=len(advisories),advisoriesUpdated=response['payload'].get('advisoriesUpdated'))
 except Exception as error:result['error']=type(error).__name__+': '+str(error)
 return result,response

def osv_lookup(package):
 url='https://api.osv.dev/v1/query';query={'package':{'name':package['name'],'ecosystem':'Pub'},'version':package['version']}
 result={'url':url,'ecosystem':'Pub','lookupComplete':False,'applicableAdvisoryIds':[]};pages=[]
 try:
  for _ in range(10):
   response=request_json(url,query);pages.append(response)
   if 'error' in response:raise RuntimeError(response['error'])
   payload=response['payload'];assert isinstance(payload,dict)
   vulnerabilities=payload.get('vulns',[]);assert isinstance(vulnerabilities,list)
   for advisory in vulnerabilities:
    assert any(a['package']['name']==package['name'] and a['package']['ecosystem']=='Pub' for a in advisory['affected'])
    if not advisory.get('withdrawn'):result['applicableAdvisoryIds'].append(advisory['id'])
   token=payload.get('next_page_token')
   if not token:
    result['lookupComplete']=True;break
   query['page_token']=token
  else:raise RuntimeError('Unfinished OSV pagination; lookup is not complete')
 except Exception as error:result['error']=type(error).__name__+': '+str(error)
 result.update(httpStatuses=[page['httpStatus'] for page in pages],pagesQueried=len(pages))
 return result,pages

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--output-directory',required=True);args=parser.parse_args()
 assert ROOT.resolve()==Path(r'D:\Project\Multi-Layer-Authentication-Engine').resolve()
 output=(ROOT/args.output_directory).resolve();assert output.is_relative_to(ROOT/'reports/signing-mobile')
 output.mkdir(parents=True,exist_ok=False)
 packages,provenance=inventory()
 queried=[p for p in packages.values() if p['scope']=='runtime' and p['source']=='hosted'];queried.sort(key=lambda p:p['name'])
 assert len(queried)>0
 def lookup(package):
  pub,pub_raw=pub_lookup(package);osv,osv_raw=osv_lookup(package)
  (output/('pub-'+package['name']+'.json')).write_text(json.dumps(pub_raw,indent=2),encoding='utf-8')
  (output/('osv-'+package['name']+'.json')).write_text(json.dumps(osv_raw,indent=2),encoding='utf-8')
  result={**package,'pubDev':pub,'osv':osv,'knownAdvisoryIds':sorted(set(pub['applicableAdvisoryIds']+osv['applicableAdvisoryIds']))}
  print(package['name']+' '+package['version']+': '+('lookup complete' if pub['lookupComplete'] and osv['lookupComplete'] else 'LOOKUP ERROR'),flush=True)
  return result
 with ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(lookup,queried))
 excluded=[{**p,'queried':False,'reason':'Development/test-only dependency, outside this production lookup.' if p['scope']=='development-only' else 'SDK package version0.0.0 is a placeholder, not a hosted Pub version; Flutter/Dart/native engine binaries are not covered.'} for p in sorted(packages.values(),key=lambda p:p['name']) if p not in queried]
 complete=all(p['pubDev']['lookupComplete'] and p['osv']['lookupComplete'] for p in results)
 findings=[{'package':p['name'],'version':p['version'],'advisoryIds':p['knownAdvisoryIds']} for p in results if p['knownAdvisoryIds']]
 report={'checkedAtUtc':datetime.now(timezone.utc).isoformat(),'provenance':provenance,'officialDocumentation':DOCS,
  'lockedPackages':len(packages),'runtimePackages':sum(p['scope']=='runtime' for p in packages.values()),'runtimeHostedPackagesQueried':len(results),
  'runtimeSdkPackagesNotCovered':sum(p['scope']=='runtime' and p['source']=='sdk' for p in packages.values()),'developmentOnlyPackagesNotQueried':sum(p['scope']=='development-only' for p in packages.values()),
  'queried':results,'notQueried':excluded,'allHostedRuntimeLookupsComplete':complete,'findings':findings,
  'result':'LOOKUP_INCOMPLETE' if not complete else 'KNOWN_ADVISORIES_RETURNED' if findings else 'NO_KNOWN_ADVISORIES_RETURNED_FOR_QUERIED_RUNTIME_PACKAGES',
  'limits':['Not a source audit, reachability assessment, engine/SDK/AndroidOS scan, application certification or release approval.','No dependencies, sources, running services or device state were changed. Only public package names/versions were sent to HTTPS advisory APIs.','A valid empty advisory result is time-bound database evidence, never proof that a package is vulnerability-free. SDK placeholders and development-only packages are explicitly not marked clean.']}
 (output/'summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print(json.dumps({key:report[key] for key in ('result','runtimeHostedPackagesQueried','runtimeSdkPackagesNotCovered','developmentOnlyPackagesNotQueried','findings')}))
 return 0 if complete and not findings else 1

if __name__=='__main__':raise SystemExit(main())
