"""Check a distribution, or regenerate it with --build."""
import argparse, hashlib, json, os, re, subprocess, zipfile
from pathlib import Path
from urllib.parse import unquote

os.chdir(Path(__file__).resolve().parents[1])
parser = argparse.ArgumentParser()
parser.add_argument('--build', action='store_true')
build = parser.parse_args().build
plugin, = Path('plugin').glob('*/module.json')
plugin = plugin.parent
target = Path('dist') / (plugin.name + '.zip')
target.parent.mkdir(exist_ok=True)
if plugin.name == 'UI Studio':
    parts = [Path('runtime/bridge.js'), plugin/'game.js', Path('runtime/runtime.js')]
    joined = '\n'.join(p.read_text().replace('export function ', 'function ') for p in parts)
    expected = 'export const runtime=' + json.dumps(joined) + ';'
    if build:
        (plugin/'source.js').write_text(expected)
    assert (plugin/'source.js').read_text() == expected, 'Rebuild source.js'
else:
    assert (plugin/'archive.js').read_text().strip() == 'export const archive=[];'
files = {p.relative_to('plugin').as_posix(): p for p in sorted(plugin.iterdir())
         if p.suffix in ('.js', '.json', '.md')}
for p in files.values():
    if p.suffix == '.js':
        subprocess.run(['node','--input-type=module','--check'], input=p.read_bytes(), check=True)
    elif p.suffix == '.json':
        json.loads(p.read_text())
for doc in [Path('README.md'), *Path('docs').glob('*.md')]:
    for link in re.findall(r'\]\(([^)]+)\)', doc.read_text()):
        if '://' not in link:
            assert (doc.parent / unquote(link.split('#')[0].strip('<>'))).exists(), link
tests = sorted(Path('tests').glob('*.*js'))
assert tests
for test in tests:
    subprocess.run(['node','--experimental-default-type=module',str(test)], check=True)
examples = sorted(p for p in Path('examples').iterdir() if not p.name.startswith('.'))
assert examples == [Path('examples/Pulse Range.json')], 'Only the editable example may be published'
for p in examples:
    json.loads(p.read_text())
if build:
    with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
        for name,p in files.items():
            z.writestr(name,p.read_bytes())
with zipfile.ZipFile(target) as z:
    assert not z.testzip() and sorted(z.namelist()) == sorted(files)
    for name,p in files.items():
        assert z.read(name) == p.read_bytes(), name
sums = Path('dist/SHA256SUMS')
digest = ''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.as_posix()+'\n'
                 for p in [target,*examples,Path('media/icon.png')])
if build:
    sums.write_text(digest)
assert sums.read_text() == digest, 'Checksum mismatch'
print(plugin.name, len(tests), 'test files passed. Distribution verified.')
