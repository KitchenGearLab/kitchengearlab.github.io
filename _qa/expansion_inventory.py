"""Independent source inventory for the original 498 expansion assertions."""
from pathlib import Path
from html.parser import HTMLParser
import json,re,hashlib,subprocess,zipfile,io
ORIGIN='https://kitchengearlab.github.io'
ROOT=Path(__file__).resolve().parents[1]
MAIN='076e2d265770fb7d4fe18200adcdc46b579c9b31'
class Document(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.tags = []
        self.schemas = []
        self.jsonld = None
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags.append((tag, attrs))
        if tag == 'script' and attrs.get('type') == 'application/ld+json':
            self.jsonld = ''

    def handle_data(self, data):
        if self.jsonld is not None:
            self.jsonld += data

    def handle_endtag(self, tag):
        if tag == 'script' and self.jsonld is not None:
            try:
                self.schemas.append({'valid': True, 'data': json.loads(self.jsonld)})
            except ValueError as error:
                self.schemas.append({'valid': False, 'error': str(error)})
            self.jsonld = None

def inventory(baseline=False):
    if baseline:
        archive=zipfile.ZipFile(io.BytesIO(subprocess.check_output(['git','archive','--format=zip',MAIN],cwd=ROOT)))
        sources={f:archive.read(f).decode('utf8').replace('\r\n','\n') for f in archive.namelist() if f.endswith(('.html','.xml'))}
    else:
        sources={p.relative_to(ROOT).as_posix():p.read_text(encoding='utf8') for p in ROOT.rglob('*') if p.is_file() and p.suffix in ('.html','.xml') and not any(x.startswith(('.','_')) or x in ('scripts','vendor','node_modules') for x in p.relative_to(ROOT).parts)}
        sources['_includes/header.html']=(ROOT/'_includes/header.html').read_text(encoding='utf8')
    pages={}
    for file,text in sources.items():
        if not file.endswith('.html') or any(p.startswith(('.','_')) for p in file.split('/')):continue
        d=Document(text);url=ORIGIN+'/'+file.removesuffix('index.html');a=[]
        for t,x in d.tags:
            if t=='a' and re.search(r'amazon\.|amzn\.',x.get('href','')):
                match=re.search(r'/dp/([A-Z0-9]{10})',x['href']);a.append({'url':x['href'],'asin':match[1] if match else None,'rel':x.get('rel'),'tracking':{k:v for k,v in x.items() if k.startswith('data-')}})
        pages[file]={'url':url,'canonical':next((a.get('href') for t,a in d.tags if t=='link' and a.get('rel')=='canonical'),None),'hreflang':{a['hreflang']:a['href'] for t,a in d.tags if t=='link' and a.get('rel')=='alternate' and a.get('hreflang')},'affiliates':a,'h1Count':sum(t=='h1' for t,a in d.tags),'ga4Ids':sorted(set(re.findall(r'G-[A-Z0-9]{6,}',text))),'schemas':d.schemas}
    by_url={p['url']:p for p in pages.values()}
    return {'pages':pages,'trackedHashes':{f:hashlib.sha256(s.encode()).hexdigest() for f,s in sources.items()},'counts':{'html':len(pages),'affiliateLinks':sum(len(p['affiliates']) for p in pages.values()),'canonicalErrors':sum(p['canonical']!=p['url'] for p in pages.values()),'hreflangErrors':sum(u not in by_url or by_url[u]['hreflang']!=p['hreflang'] for p in pages.values() for u in p['hreflang'].values()),'invalidJsonLd':sum(not s['valid'] for p in pages.values() for s in p['schemas'])}}
