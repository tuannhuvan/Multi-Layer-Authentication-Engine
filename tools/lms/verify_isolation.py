"""Byte verification of the frozen previous staging and original baseline; read only."""
from pathlib import Path
import hashlib,json,subprocess,sys
root=Path(__file__).resolve().parents[2]
manifest=json.loads((root/'tools/lms/frozen-staging-bytes.json').read_text(encoding='utf-8'))
frozen=Path(manifest['root']);failures=[]
if not frozen.is_dir(): frozen = Path(r'D:\AuthShield-Staging-Tools\archive-20261222-2305') / frozen.name
for name,expected in manifest['files'].items():
 path=frozen/name
 if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest()!=expected:failures.append(name)
if failures:raise SystemExit('Frozen staging changed: '+', '.join(failures))
subprocess.run([sys.executable,str(root/'tools/staging/verify_legacy.py')],cwd=root,check=True)
print(f"Frozen previous staging: {len(manifest['files'])} files unchanged.")
