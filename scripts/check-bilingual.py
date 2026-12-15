"""Bilingual validation of the actual production artifact, using the shared contract."""
from pathlib import Path
import subprocess,sys,json,re,hashlib
from bilingual import values,norm
from html.parser import HTMLParser
ROOT=Path(__file__).resolve().parents[1]
args=sys.argv[1:]
if '--site-dir' not in args: args=['--site-dir',str(ROOT/'_site')]+args
code=subprocess.run(['node',str(ROOT/'_qa/validate-site.mjs'),*args],cwd=ROOT).returncode
if code: raise SystemExit(code)
site=Path(args[args.index('--site-dir')+1]);contract=json.loads((ROOT/'_qa/site-contract.json').read_text(encoding='utf8'))
translation=json.loads((ROOT/'_qa/translation-contract.json').read_text(encoding='utf8'))
forbidden=set(translation['forbiddenEnglishSegmentHashes']);tests=[]
def ck(name,passed):tests.append({'name':name,'passed':bool(passed)})
class Document(HTMLParser):
    def __init__(self,s):super().__init__();self.tags=[];self.feed(s)
    def handle_starttag(self,t,a):self.tags.append((t,dict(a)))
for pair in contract['pairs']:
    en=(site/pair['file']).read_text(encoding='utf8');fr=(site/('fr/'+pair['file'])).read_text(encoding='utf8')
    for lang,s in [('en',en),('fr',fr)]:
        path=pair[lang];doc=Document(s)
        switch=re.search(r'<!-- bilingual:switch:start -->(.*?)<!-- bilingual:switch:end -->',s,re.S)
        links=[a for t,a in Document(switch[1] if switch else '').tags if t=='a']
        ck('Exact locale switch and active state '+path,[a.get('href') for a in links]==[pair['en'],pair['fr']] and [a.get('href') for a in links if a.get('aria-current')=='page']==[path])
        ck('Five navigation categories '+path,s.count('class="ninja-mega-category"')==len(contract['rules']['categories']))
        for t,a in doc.tags:
            href=a.get('href','')
            if t=='a' and href.startswith('/') and href.endswith('/') and href not in [pair['en'],pair['fr']]:ck('Same-language navigation '+path+' '+href,href.startswith('/fr/')==(lang=='fr'))
        visible=norm(re.sub('<[^>]+>',' ',re.search(r'<main\b[^>]*>(.*?)</main>',s,re.S)[1]))
        def visit(v):
            if isinstance(v,list):
                for n in v:visit(n)
            elif isinstance(v,dict):
                if v.get('@type')=='Question':ck('Schema FAQ visibly present '+path,norm(v['name']) in visible and norm(v['acceptedAnswer']['text']) in visible)
                for n in v.values():visit(n)
        for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>',s,re.S):visit(json.loads(block))
    untranslated=[v for v in values(fr) if hashlib.sha256(v.encode()).hexdigest() in forbidden]
    ck('No untranslated reviewed editorial segments '+pair['fr'],not untranslated)
    scripts=lambda s:re.findall(r'<script(?![^>]*application/ld\+json)[^>]*>.*?</script>',s,re.S)
    ck('Identical executable scripts; no runtime translator '+pair['en'],scripts(en)==scripts(fr))
report={'passed':all(t['passed'] for t in tests),'checks':len(tests),'translationContract':translation['catalogueSegments'],'tests':tests,'errors':[t['name'] for t in tests if not t['passed']]}
out=ROOT/'_reports/ninja-canada-expansion-v2-1';out.mkdir(parents=True,exist_ok=True);(out/'bilingual-semantics.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps({k:v for k,v in report.items() if k!='tests'},ensure_ascii=False));raise SystemExit(not report['passed'])
