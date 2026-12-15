"""Verify downloaded files against SHA-256 manifests emitted by the real Jekyll job."""
from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'_reports/ninja-canada-expansion-v2-1'
rows=[]
for directory,report in [('real-artifact','jekyll-build.json'),('real-baseline','jekyll-baseline.json')]:
    metadata=json.loads((OUT/'build-evidence'/report).read_text(encoding='utf8'));site=OUT/directory
    files={p.relative_to(site).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in site.rglob('*') if p.is_file()}
    assert metadata['engine']=='Jekyll' and metadata['jekyll']=='3.10.0' and metadata['liquid']=='4.0.4'
    assert metadata['environment']=='production' and metadata['safe'] and not metadata['incremental']
    assert files==metadata['files'],directory+' does not match actual job output'
    assert metadata['htmlPages']==72 and sum(f.endswith('.html') for f in files)==72
    rows.append({'directory':directory,'passed':True,'engine':metadata['engine'],'jekyll':metadata['jekyll'],'ruby':metadata['ruby'],'sourceSha':metadata['sourceSha'],'htmlPages':72,'files':len(files),'allFileChecksumsVerified':True})
(OUT/'artifact-integrity.json').write_text(json.dumps({'passed':True,'artifacts':rows},indent=2)+'\n')
print(json.dumps(rows))
