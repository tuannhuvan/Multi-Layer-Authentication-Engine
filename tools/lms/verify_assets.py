"""Compare the current LMS build with source resources and the packaged immutable artifact."""
from pathlib import Path
from zipfile import ZipFile
import hashlib,json
root=Path(__file__).resolve().parents[2]
dist=root/'lms-frontend/dist';static=root/'secure-app/src/main/resources/static';jar=root/'secure-app/target/authshield-secure-1.0.0.jar'
files={p.relative_to(dist).as_posix():p.read_bytes() for p in dist.rglob('*') if p.is_file()}
assert len(files)>1,'LMS frontend build missing'
assert set(files)=={p.relative_to(static).as_posix() for p in static.rglob('*') if p.is_file()},'Unexpected/missing source assets'
with ZipFile(jar) as archive:
 packaged={p.removeprefix('BOOT-INF/classes/static/') for p in archive.namelist() if p.startswith('BOOT-INF/classes/static/') and not p.endswith('/')}
 assert packaged==set(files),'Unexpected/missing artifact assets'
 for relative,expected in files.items():
  assert (static/relative).read_bytes()==expected,'Source static differs: '+relative
  assert archive.read('BOOT-INF/classes/static/'+relative)==expected,'JAR static differs: '+relative
print(json.dumps({'packagedLmsAssetsMatch':True,'files':len(files),'jarSha256':hashlib.sha256(jar.read_bytes()).hexdigest()}))
