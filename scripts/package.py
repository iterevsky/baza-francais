"""Архив локальной книги. Сборку и проверку выполняют до запуска упаковки."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
version = json.loads((root / 'package.json').read_text(encoding='utf-8'))['version']
out = Path(sys.argv[1]).resolve() if len(sys.argv) == 2 else root.parent / f'БАЗА.FRANÇAIS-{version}.zip'
if len(sys.argv) > 2 or out.suffix.lower() != '.zip':
    raise SystemExit('python scripts/package.py [путь-к-архиву.zip]')
subprocess.run(['node', 'scripts/build.mjs', '--check'], cwd=root, check=True)
paths = [root / name for name in ('README.md', 'CHANGELOG.md', 'AGENTS.md', 'package.json', 'package-lock.json', '.gitignore')]
allowed = {'.json', '.js', '.mjs', '.html', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.txt', '.md', '.mp3', '.css', '.webmanifest', '.py', '.csv', '.sh'}
for folder in ['docs', 'notes', 'scripts', 'tests']:
    for path in (root / folder).rglob('*'):
        if set(path.parts) & {'__pycache__', 'node_modules', '.git', '.venv', '.pytest_cache'} or path.is_dir():
            continue
        if path.suffix.lower() in allowed or path.name == '.nojekyll':
            paths.append(path)
for path in paths:
    if not path.is_file() or path.is_symlink():
        raise SystemExit(f'Проверьте состав архива. Файл отсутствует или является ссылкой — {path}')
with zipfile.ZipFile(out, 'x') as archive:
    for path in sorted(paths):
        name = 'baza-francais/' + path.relative_to(root).as_posix()
        info = zipfile.ZipInfo(name, (2026, 12, 30, 0, 0, 0))
        info.external_attr = 0o100644 << 16
        archive.writestr(info, path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=8)
with zipfile.ZipFile(out) as archive:
    if archive.testzip() or len(paths) != len(archive.namelist()):
        raise SystemExit('Архив не прошёл проверку')
print(out, len(paths), out.stat().st_size, hashlib.sha256(out.read_bytes()).hexdigest())
