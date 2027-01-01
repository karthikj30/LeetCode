"""Writes files.json: the small files that the service worker saves for offline use. Run it after adding or removing files."""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/public'; L = ['./', 'index.html', 'manifest.webmanifest']
for d in ('css', 'js', 'data', 'fonts', 'icons'):
    for p, _, F in sorted(os.walk(f'{R}/{d}')):
        L += sorted(os.path.relpath(f'{p}/{f}', R) for f in F if not f.endswith(('.txt', '.pyc')))
json.dump(L, open(R + '/files.json', 'w'), indent=0); print(len(L), 'files,', sum(os.path.getsize(f'{R}/{f}') for f in L[1:]) // 1024, 'KB')
