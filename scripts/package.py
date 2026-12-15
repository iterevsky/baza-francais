from pathlib import Path
import hashlib, sys, zipfile
project=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else project.parent/'baza-francais-v0.1.0.zip'
roots=['docs','notes','scripts','tests']
top=['README.md','CHANGELOG.md','package.json','package-lock.json','.gitignore']
files=[project/x for x in top]
allowed={'.json','.js','.mjs','.html','.svg','.png','.jpg','.jpeg','.webp','.txt','.md','.mp3','.css','.webmanifest','.py','.csv','.sh'}
for name in roots:
 for p in (project/name).rglob('*'):
  if '__pycache__' in p.parts or p.is_dir():continue
  if p.suffix in allowed or p.name=='.nojekyll':files.append(p)
files=sorted(set(files))
with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=8) as z:
 for p in files:
  assert p.is_file() and not p.is_symlink(),p
  name='baza-francais/'+p.relative_to(project).as_posix()
  info=zipfile.ZipInfo(name,(2026,12,15,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o100644<<16
  z.writestr(info,p.read_bytes(),compresslevel=8)
with zipfile.ZipFile(out) as z:
 assert not z.testzip()
 assert all(not n.startswith('/') and '..' not in Path(n).parts for n in z.namelist())
print(out, len(files),out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
