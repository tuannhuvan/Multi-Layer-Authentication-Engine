"""Runtime input for the owned test app. Secret data uses stdin only."""
import json
import subprocess
from pathlib import Path
from urllib.parse import urlsplit
APP_ID = 'com.example.authshield_lms_v3.signing_mobile'
CACHE_FILE = 'cache/authshield-device-bootstrap.json'
TEMP_FILE = CACHE_FILE+'.tmp'
SERIAL = 'emulator-5580'
ADB = Path(r'D:\AuthShield-Staging-Tools\android-sdk\platform-tools\adb.exe')

def command(*parts):
    return [str(ADB), '-P', '15037', '-s', SERIAL, *parts]

def shell(*parts):
    return command('shell', '-T', 'run-as', APP_ID, *parts)

def package_installed(run=subprocess.run):
    result=run(command('shell','-T','pm','list','packages','--user','0',APP_ID),capture_output=True,timeout=10,check=False)
    if result.returncode!=0: raise RuntimeError('Package state unknown')
    if any(not line.startswith(b'package:') for line in result.stdout.splitlines() if line.strip()): raise RuntimeError('Package state response invalid')
    return ('package:'+APP_ID).encode() in result.stdout.splitlines()

def inject(config, run=subprocess.run, stop=None):
    if set(config)!={'url','token'} or not all(isinstance(v,str) for v in config.values()): raise ValueError('Invalid runtime input')
    uri=urlsplit(config['url'])
    if uri.scheme!='http' or uri.hostname!='10.0.2.2' or uri.port==18096 or uri.path!='/bootstrap' or uri.query or uri.fragment or uri.username or uri.password: raise ValueError('Invalid bridge origin')
    payload=json.dumps(config).encode('utf-8')
    for op in [('mkdir','-p','cache'),('touch',TEMP_FILE),('chmod','600',TEMP_FILE)]:
        if stop is not None and stop.is_set(): return False
        if run(shell(*op),stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=10,check=False).returncode!=0: return False
    if stop is not None and stop.is_set(): return False
    if run(command('exec-in','run-as',APP_ID,'tee',TEMP_FILE),input=payload,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=10,check=False).returncode!=0: return False
    if stop is not None and stop.is_set(): return False
    data=run(shell('cat',TEMP_FILE),capture_output=True,timeout=10,check=False)
    mode=run(shell('stat','-c','%a',TEMP_FILE),capture_output=True,timeout=10,check=False)
    if data.returncode!=0 or data.stdout!=payload or mode.returncode!=0 or mode.stdout.strip()!=b'600': return False
    if stop is not None and stop.is_set(): return False
    return run(shell('mv','-f',TEMP_FILE,CACHE_FILE),stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=10,check=False).returncode==0

def cache_absent(run=subprocess.run):
    if not package_installed(run): return True
    result=run(shell('ls','-1','cache'),capture_output=True,timeout=10,check=False)
    if result.stdout.startswith(b'run-as:'): return False
    return result.returncode==0 and not {b'authshield-device-bootstrap.json',b'authshield-device-bootstrap.json.tmp'}.intersection(result.stdout.splitlines())

def cleanup(run=subprocess.run):
    if not package_installed(run): return True
    result=run(shell('rm','-f',CACHE_FILE,TEMP_FILE),stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=10,check=False)
    return result.returncode==0 and cache_absent(run)
