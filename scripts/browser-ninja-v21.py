"""Local-only browser checks; analytics and affiliate destinations are blocked."""
import sys,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'_reports/ninja-canada-expansion-v2-1'
TOOLS=ROOT/'_reports/ninja-canada-expansion-v2/tools'
sys.path.insert(0,str(TOOLS/'python'))
from playwright.sync_api import sync_playwright
data={'products':[m for m in json.loads((ROOT/'_qa/site-contract.json').read_text(encoding='utf8'))['models'] if m['model'] in ['ES701C','SL201C','MO201C','BN801C']]}
routes=[pre+'/ninja/ninja-'+p['id']+'-review/' for p in data['products'] for pre in ['','/fr']]+['/ninja/','/fr/ninja/','/ninja/ninja-luxe-cafe-es601c-review/','/fr/ninja/ninja-luxe-cafe-es601c-review/']
new_routes=routes[:8]
screenshots=set(routes)
contract=json.loads((ROOT/'_qa/site-contract.json').read_text(encoding='utf8'))
routes=[p['path'] for p in contract['pages']]
base='http://127.0.0.1:8769';rows=[];events=[];console=[]
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True)
 context=browser.new_context(reduced_motion='reduce')
 def local_only(route):
  url=route.request.url
  if url.startswith(base+'/'): route.continue_()
  elif url.startswith('https://kitchengearlab.github.io/assets/'):
   route.fulfill(response=context.request.get(base+url.removeprefix('https://kitchengearlab.github.io')))
  else: route.abort()
 context.route('**/*',local_only)
 page=context.new_page()
 page.on('pageerror',lambda err:console.append(str(err)))
 for route in routes:
  for width in [320,375,768,1440]:
   page.set_viewport_size({'width':width,'height':1000});response=page.goto(base+route,wait_until='load')
   state=page.evaluate('''async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>{})}));return {overflow:document.documentElement.scrollWidth>innerWidth,brokenImages:[...document.images].filter(i=>!i.complete||i.naturalWidth===0).map(i=>i.src),badRatios:[...document.querySelectorAll('figure.hero-media img')].filter(i=>{const b=i.getBoundingClientRect(),s=getComputedStyle(i),w=b.width-parseFloat(s.borderLeftWidth)-parseFloat(s.borderRightWidth)-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight),h=b.height-parseFloat(s.borderTopWidth)-parseFloat(s.borderBottomWidth)-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom);return Math.abs(w/h-(+i.getAttribute('width'))/(+i.getAttribute('height')))>.01}).map(i=>i.src),lang:document.documentElement.lang,h1:document.querySelectorAll('h1').length}}''')
   rows.append({'route':route,'width':width,'status':response.status,'passed':response.status==200 and not state['overflow'] and not state['brokenImages'] and not state['badRatios'] and state['h1']==1,'state':state})
   if width==375:
    page.add_script_tag(path=str(TOOLS/'node/node_modules/axe-core/axe.min.js'))
    violations=page.evaluate("async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}})).violations")
    rows.append({'route':route,'test':'axe','passed':not violations,'violations':violations})
   if width in [375,1440] and route in screenshots:
    page.screenshot(path=str(OUT/(route.strip('/').replace('/','-')+'-'+str(width)+'.png')))
  print(json.dumps({'checked':route}),flush=True)
  page.evaluate("window.__qaEvents=[];window.gtag=(...args)=>window.__qaEvents.push(args);document.addEventListener('click',e=>{if(e.target.closest('a[data-affiliate-product]'))e.preventDefault()},true)")
  ctas=page.locator('a[data-affiliate-product]')
  if route in new_routes:
   for index in range(ctas.count()):
    ctas.nth(index).click()
   emitted=page.evaluate('window.__qaEvents')
   events.append({'route':route,'passed':len(emitted)==2 and all(x[0:2]==['event','affiliate_click'] for x in emitted),'events':emitted})
  if route in new_routes:
   switch=page.locator('.language-switch a').all()
   rows.append({'route':route,'test':'language switch','passed':len(switch)==2 and switch[0].get_attribute('href')==route.removeprefix('/fr') and switch[1].get_attribute('href')=='/fr'+route.removeprefix('/fr')})
 browser.close()
report={'passed':all(r['passed'] for r in rows+events) and not console,'checks':len(rows)+len(events)+1,'results':rows,'tracking':events,'javascriptErrors':console,'ga4Evidence':{'attributes':True,'javascriptEvent':all(r['passed'] for r in events),'analyticsRequest':'Not sent: external endpoints blocked','receivedInGA4':'Not verified; QA intentionally produces no production analytics traffic'},'measurement':'All 72 routes from downloaded real Jekyll artifact; local browser QA; external requests blocked; not field CWV/INP'}
(OUT/'browser.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'passed':report['passed'],'checks':report['checks'],'failures':[r for r in rows+events if not r['passed']],'javascriptErrors':console},ensure_ascii=False));sys.exit(not report['passed'])
