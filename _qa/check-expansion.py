"""Expansion contracts across the full bilingual site, without weakening old checks."""
import json,re,sys,xml.etree.ElementTree as ET
from pathlib import Path
from collections import Counter
from urllib.parse import urlsplit,unquote,urljoin
from expansion_inventory import Document,inventory
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'_reports/ninja-canada-expansion-v2-1';OUT.mkdir(parents=True,exist_ok=True)
before=inventory(True);after=inventory()
c=json.loads((ROOT/'_qa/site-contract.json').read_text(encoding='utf8'))
data={'products':[]}
for m in c['models']:
 if m['model'] not in ('ES701C','SL201C','MO201C','BN801C'):continue
 p={**m,'source':m['sources'][0]['url']}
 for lang,pre in [('en',''),('fr','fr/')]:
  text=(ROOT/(pre+'ninja/ninja-'+m['id']+'-review/index.html')).read_text(encoding='utf8');p[lang]={'specs':re.findall('<tr>',text),'faqs':re.findall('<details>',text)}
 data['products'].append(p)
origin='https://kitchengearlab.github.io'
checks=[]
def ok(name,result):checks.append({'name':name,'passed':bool(result)})
old=set(before['pages']);current=set(after['pages']);new=current-old
ok('Exactly eight added pages; no historical URL removed',len(new)==8 and old<=current)
contract=json.loads((ROOT/'_qa/site-contract.json').read_text(encoding='utf8'))
journal=json.loads((ROOT/'_qa/changes-v21.json').read_text(encoding='utf8'))
allowed={'ninja/index.html','fr/ninja/index.html','sitemap.xml','_includes/header.html'} | {op['file'] for op in journal['operations'] if op['file'] in before['pages']}
changed={f for f,h in before['trackedHashes'].items() if after['trackedHashes'].get(f)!=h and f.endswith(('.html','.xml'))}
ok('Only explicitly journaled editorial changes plus the approved V2 hubs, sitemap and navigation',changed==allowed)
for file,p in before['pages'].items():
 a=after['pages'][file]
 ok('Historical affiliate URLs and tracking preserved: '+file,not (Counter(json.dumps(x,sort_keys=True) for x in p['affiliates'])-Counter(json.dumps(x,sort_keys=True) for x in a['affiliates'])))
 ok('Historical GA4 and language pairing unchanged: '+file,p['ga4Ids']==a['ga4Ids'] and p['canonical']==a['canonical'] and p['hreflang']==a['hreflang'])
ok('24 added affiliate anchors',after['counts']['affiliateLinks']-before['counts']['affiliateLinks']==24)
docs={f:Document((ROOT/f).read_text(encoding='utf-8')) for f in current}
incoming={f:0 for f in current}
broken=[];fragments=[];titles=[];descriptions=[]
for file,doc in docs.items():
 page=after['pages'][file]
 text=(ROOT/file).read_text(encoding='utf-8')
 titles+=re.findall(r'<title>(.*?)</title>',text)
 descriptions+=re.findall(r'<meta name="description" content="([^"]+)"',text)
 ids=[a['id'] for t,a in doc.tags if 'id' in a]
 ok('Unique IDs and one H1: '+file,len(ids)==len(set(ids)) and page['h1Count']==1)
 for tag,a in doc.tags:
  if tag not in ['a','link','img','script','source']:continue
  urls=[a.get('href'),a.get('src')]+[x.strip().split(' ')[0] for x in a.get('srcset','').split(',') if x.strip()]
  for target in filter(None,urls):
   absolute=urlsplit(urljoin(page['url'],target))
   if absolute.netloc!='kitchengearlab.github.io':continue
   path=unquote(absolute.path).lstrip('/')+('index.html' if absolute.path.endswith('/') else '')
   if not (ROOT/path).is_file():broken.append((file,target));continue
   if tag=='a' and path in incoming and path!=file:incoming[path]+=1
   if absolute.fragment and path in docs:
    if not any(attrs.get('id')==unquote(absolute.fragment) for t,attrs in docs[path].tags):fragments.append((file,target))
  if tag=='a' and 'amazon.' in a.get('href',''):
   ok('Direct Canada tag and rel: '+file,bool(re.fullmatch(r'https://www\.amazon\.ca/dp/[A-Z0-9]{10}\?tag=kitchengearla-20',a['href'])) and set(['sponsored','noopener','noreferrer'])<=set(a.get('rel','').split()))
 if file in new:
  model=next(p for p in data['products'] if p['model'].lower() in file)
  fr=file.startswith('fr/')
  ok('Correct localized language: '+file,f'<html lang="'+('fr-CA' if fr else 'en-CA')+'">' in text)
  image=next(m['image'] for m in contract['models'] if m['model']==model['model'])
  admitted=image['status']=='ADMITTED_EDITORIAL_ILLUSTRATION'
  ok('Only approved truthful product imagery; blocked visuals absent; no fabricated offers: '+file,(('AI-generated' if not fr else 'générée par IA') in text and image['rights']['status']=='OWNER_CONFIRMED' if admitted else not re.search(r'<(?:img|picture)\b|og:image|twitter:image|"(?:image|primaryImageOfPage)"',text)) and not re.search(r'"@type"\s*:\s*"(?:Offer|Product|Review|AggregateRating)"',text))
  ok('Two verified tracked placements: '+file,len(page['affiliates'])==2 and all(a['asin']==model['asin'] and a['tracking'].get('data-affiliate-product')==model['id'] for a in page['affiliates']) and {a['tracking'].get('data-placement') for a in page['affiliates']}=={'hero','conclusion'})
  ok('Disclosure before the first purchase: '+file,text.index('En tant que Partenaire Amazon' if fr else 'As an Amazon Associate')<text.index('https://www.amazon.ca/dp/'))
  ok('No invented rating, price or index block: '+file,not re.search(r'\$\s*\d|CAD\s*\d|noindex|AggregateRating',text))
  ok('Official source and factual parity: '+file,model['source'] in text and len(model['en']['specs'])==len(model['fr']['specs']) and len(model['en']['faqs'])==len(model['fr']['faqs']))
ok('No new orphan pages',all(incoming[f]>0 for f in new))
ok('No broken resources or fragments',not broken and not fragments)
ok('Unique titles and descriptions',len(titles)==len(set(titles))==72 and len(descriptions)==len(set(descriptions))==72)
ok('No canonical, hreflang or JSON-LD error',all(after['counts'][k]==0 for k in ['canonicalErrors','hreflangErrors','invalidJsonLd']))
tree=ET.parse(ROOT/'sitemap.xml');ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','x':'http://www.w3.org/1999/xhtml'}
urls=tree.findall('s:url',ns)
ok('Sitemap exact set of 72 routes',{u.find('s:loc',ns).text for u in urls}=={p['url'] for p in after['pages'].values()} and len(urls)==72)
for u in urls:
 url=u.find('s:loc',ns).text;p=next(p for p in after['pages'].values() if p['url']==url)
 ok('Sitemap language pair: '+url,{n.get('hreflang'):n.get('href') for n in u.findall('x:link',ns)}==p['hreflang'])
for lang in ['','fr/']:
 file=lang+'ninja/index.html';text=(ROOT/file).read_text(encoding='utf-8')
 graph=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',text,re.S)[1])['@graph']
 listing=next(n for n in graph if n['@type']=='ItemList')
 ok('19 distinct hub guides: '+file,listing['numberOfItems']==len(listing['itemListElement'])==19 and len({n.get('url') for n in listing['itemListElement']})==19)
report={'passed':all(x['passed'] for x in checks),'checks':len(checks),'failures':[x for x in checks if not x['passed']],'historicalChanges':sorted(changed),'newPages':sorted(new),'broken':broken,'fragments':fragments,'tests':checks}
(OUT/'targeted-static.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k!='tests'},ensure_ascii=False));sys.exit(not report['passed'])
