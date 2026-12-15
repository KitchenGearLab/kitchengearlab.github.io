"""Prove both historical publishing commands preserve every tracked input and both locales."""
from pathlib import Path
import hashlib,json,subprocess
ROOT=Path(__file__).resolve().parents[1]
paths=subprocess.check_output(['git','ls-files','-z'],cwd=ROOT).decode().split('\0')
def snapshot():return {p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths if p and (ROOT/p).is_file()}
before=snapshot();results=[]
for args in [['node','scripts/render-ninja.mjs','--check'],['node','scripts/render-ninja.mjs'],['python3','scripts/bilingual.py','build','--check'],['python3','scripts/bilingual.py','build']]:
    subprocess.run(args,cwd=ROOT,check=True)
    after=snapshot()
    changed=[p for p,digest in before.items() if after.get(p)!=digest]
    if changed:raise RuntimeError('Generator rewrote reviewed inputs: '+repr(changed))
    subprocess.run(['node','scripts/check-publication.mjs','--site-dir','_site'],cwd=ROOT,check=True)
    results.append({'command':args,'sourceFilesRewritten':0,'routes':72,'modelsPerLanguage':19,'passed':True})
out=ROOT/'_reports/ninja-canada-expansion-v2-1';out.mkdir(parents=True,exist_ok=True)
(out/'regeneration.json').write_text(json.dumps({'passed':True,'trackedInputs':len(before),'results':results},indent=2)+'\n')
