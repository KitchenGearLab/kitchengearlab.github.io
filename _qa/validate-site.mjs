/** Shared bilingual contracts. Declarations and reviewed deltas are independent of the observed artifact. */
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
export const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const hash=b=>createHash('sha256').update(b).digest('hex');
export const attrs=s=>Object.fromEntries([...s.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1],decode(m[2]??m[3])]));
export const decode=s=>String(s).replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>');
export const normalize=s=>s.replaceAll('\r\n','\n').replace(/^---\n[\s\S]*?\n---\n/,'').replace(/\{% include header\.html part="head" %\}|<!-- header:head:start -->[\s\S]*?<!-- header:head:end -->/g,'HEADER_HEAD').replace(/\{% include header\.html %\}|<!-- shared:header:start -->[\s\S]*?<!-- shared:header:end -->/g,'HEADER_BODY').replace(/\n+/g,'\n').trim();
export const fileFor=url=>{let p=decodeURIComponent(new URL(url,'https://kitchengearlab.github.io').pathname).slice(1);return p.endsWith('/')?p+'index.html':p||'index.html'};
export function dimensions(b){
 if(b.toString('hex',0,8)==='89504e470d0a1a0a')return[b.readUInt32BE(16),b.readUInt32BE(20)];
 if(b.toString('ascii',0,4)!=='RIFF')return null;
 const type=b.toString('ascii',12,16);
 if(type==='VP8 ')return[b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
 if(type==='VP8X')return[1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
 if(type==='VP8L'){const n=b.readUInt32LE(21);return[(n&16383)+1,((n>>>14)&16383)+1]}
 return null;
}
export async function walk(root,dir='',publicOnly=true){const out=[];for(const e of await readdir(resolve(root,dir),{withFileTypes:true})){
 if(publicOnly&&(e.name.startsWith('.')||e.name.startsWith('_')||['scripts','vendor','node_modules','Gemfile','Gemfile.lock'].includes(e.name)))continue;
 const f=dir?dir+'/'+e.name:e.name;if(e.isSymbolicLink())throw Error('Symlink not allowed: '+f);
 if(e.isDirectory())out.push(...await walk(root,f,publicOnly));else if(!publicOnly||f!=='assets/images/hero/ninja-crispi-fn101cgy-original.png')out.push(f);
 }return out.sort()}
export async function contract(){return JSON.parse(await readFile(resolve(ROOT,'_qa/site-contract.json'),'utf8'))}
export async function reviewedSources(c){
 const journal=JSON.parse(await readFile(resolve(ROOT,'_qa/changes-v21.json'),'utf8'));
 if(journal.baseSha!==c.baselineSha)throw Error('Change journal baseline mismatch');
 const files=new Set(c.pages.map(p=>p.file).concat(['sitemap.xml']));const expected=new Map();
 for(const file of files)expected.set(file,execFileSync('git',['show',c.baselineSha+':'+file],{cwd:ROOT,encoding:'utf8'}).replaceAll('\r\n','\n'));
 for(const change of journal.operations){
  if(!files.has(change.file)||!change.reason)throw Error('Unscoped editorial change');
  let s=expected.get(change.file);const count=s.split(change.before).length-1;
  if(count!==change.count)throw Error('Change journal occurrence mismatch: '+change.file);
  expected.set(change.file,s.split(change.before).join(change.after));
 }
 return expected;
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const multiset=rows=>rows.map(r=>JSON.stringify(Object.fromEntries(Object.entries(r).sort()))).sort();
export async function validate({siteDir=ROOT,mode='site',writeReport=true}={}){
 const c=await contract(),root=resolve(siteDir),artifact=root!==ROOT;
 const tests=[],failures=[];const ok=(name,value)=>{const row={name,passed:!!value};tests.push(row);if(!row.passed)failures.push(name)};
 const files=await walk(root),known=new Set(files),allFiles=artifact?await walk(root,'',false):files;
 const forbidden=allFiles.filter(f=>/(?:^|\/)(?:[._][^/]*|scripts|vendor|node_modules|Gemfile(?:\.lock)?)(?:\/|$)|\.(?:pyc|mjs|rb|py|md|log|zip|7z|bak|tmp)$|-original\.png$/i.test(f));
 ok('No technical/private files in public artifact',!forbidden.length);
 const declared=c.pages.map(p=>p.file).sort(),observed=files.filter(f=>f.endsWith('.html')).sort();
 ok('Exact declared bilingual route inventory',same(declared,observed));
 if(artifact)ok('Exact intended public source/artifact file inventory',same(files,await walk(ROOT)));
 ok('Model and page declarations are unique',new Set(c.models.map(p=>p.model)).size===c.models.length&&new Set(declared).size===declared.length);
 ok('Two declared locale routes per page pair',c.pages.length===c.pairs.length*2);
 const expected=await reviewedSources(c),htmls=new Map();
 for(const p of c.pages){try{htmls.set(p.file,await readFile(resolve(root,p.file),'utf8'))}catch{ok('Required route exists: '+p.file,false)}}
 for(const[file,value]of expected){const actual=await readFile(resolve(ROOT,file),'utf8');ok('Exact journaled source changes: '+file,actual.replaceAll('\r\n','\n')===value)}
 for(const[file,digest]of Object.entries(c.protectedFiles)){
  const fingerprint=b=>hash(c.textProtectedFiles.includes(file)?b.toString('utf8').replaceAll('\r\n','\n'):b);
  const b=await readFile(resolve(ROOT,file));ok('Protected historical source/asset hash: '+file,fingerprint(b)===digest);
  if(artifact&&!file.startsWith('_')&&!file.split('/').some(p=>p.startsWith('.')))ok('Published static asset matches reviewed bytes: '+file,known.has(file)&&fingerprint(await readFile(resolve(root,file)))===digest);
 }
 const incoming=new Map(declared.map(f=>[f,new Set()])),contextIncoming=new Map(declared.map(f=>[f,new Set()]));
 const titles=new Set(),descriptions=new Set(),canonicalSet=new Set();let affiliateCount=0,images=0,jsonLd=0;const allAffiliates=[];
 const declaredAsins=new Set(c.pages.flatMap(p=>p.affiliateAnchors.map(a=>a.href.match(/\/dp\/([A-Z0-9]{10})/)?.[1])).filter(Boolean));
 for(const page of c.pages){
  const s=htmls.get(page.file);if(!s)continue;
  const title=decode(s.match(/<title>([\s\S]*?)<\/title>/)?.[1]??'');
  const desc=attrs(s.match(/<meta name="description"[^>]*>/)?.[0]??'').content;
  const canonical=attrs(s.match(/<link rel="canonical"[^>]*>/)?.[0]??'').href;
  const pfx=page.lang==='fr-CA'?'/fr':'';
  ok('Protected title/H1/canonical: '+page.file,title===page.title&&s.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1]===page.h1&&canonical===page.canonical);
  ok('Unique title/description/canonical: '+page.file,!!title&&!!desc&&!titles.has(title)&&!descriptions.has(desc)&&!canonicalSet.has(canonical));titles.add(title);descriptions.add(desc);canonicalSet.add(canonical);
  ok('One H1 and proper document language: '+page.file,(s.match(/<h1\b/g)||[]).length===1&&s.includes('<html lang="'+page.lang+'">'));
  ok('Viewport and indexable static document: '+page.file,/<meta name="viewport"/.test(s)&&!/<meta[^>]+(?:content="[^"]*noindex|http-equiv="refresh")/i.test(s));
  ok('GA4 configuration unchanged: '+page.file,same([...new Set(s.match(/G-[A-Z0-9]{6,}/g)||[])].sort(),page.ga4Ids));
  ok('No unresolved build tags: '+page.file,artifact?!/\{%|\{\{/.test(s):!s.replaceAll('{% include header.html part="head" %}','').replaceAll('{% include header.html %}','').match(/\{%|\{\{/));
  ok('No fabricated physical-test or price claims: '+page.file,!/we have physically tested|we tested the|test-driven|checks we run|CAD\s*\d|\$\s*\d/i.test(s));
  const alts=Object.fromEntries([...s.matchAll(/<link\b[^>]*>/g)].map(m=>attrs(m[0])).filter(a=>a.rel==='alternate'&&a.hreflang).map(a=>[a.hreflang,a.href]));
  ok('Exact reciprocal/self hreflang pair: '+page.file,same(Object.entries(alts).sort(),Object.entries(page.pair).map(([k,v])=>[k,c.origin+v]).sort()));
  const ids=[...s.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);ok('Unique HTML IDs: '+page.file,new Set(ids).size===ids.length);
  if(artifact){
   ok('Jekyll only transformed the approved includes/frontmatter: '+page.file,normalize(s)===normalize(expected.get(page.file)));
   const header=s.match(/<!-- shared:header:start -->[\s\S]*?<!-- shared:header:end -->/)?.[0]??'';
   ok('One shared header and declared category navigation: '+page.file,(s.match(/<header\b/g)||[]).length===1&&(header.match(/class="ninja-mega-category"/g)||[]).length===c.rules.categories.length);
   ok('Exact locale-switch destinations: '+page.file,same([...header.matchAll(/<a\b[^>]*hreflang="(?:en|fr)-CA"[^>]*>/g)].map(m=>attrs(m[0]).href),[page.pair['en-CA'],page.pair['fr-CA']]));
   for(const model of c.models)ok('All model navigation retained: '+page.file+' '+model.model,header.includes('href="'+pfx+model.path+'"'));
  }
  const anchors=[...s.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(m=>({...attrs(m[1]),text:decode(m[2].replace(/<[^>]+>/g,'')),index:m.index}));
  const purchases=anchors.filter(a=>/amazon\.|amzn\./.test(a.href??''));affiliateCount+=purchases.length;
  const commercialAttrs=a=>Object.fromEntries(Object.entries(a).filter(([k])=>!['text','index'].includes(k)));
  ok('Exact historical affiliate destinations/attributes: '+page.file,same(multiset(purchases.map(commercialAttrs)),multiset(page.affiliateAnchors)));
  const disclosure=page.lang==='fr-CA'?'En tant que Partenaire Amazon':'As an Amazon Associate I earn from qualifying purchases.';
  const beforePurchase=s.slice(0,purchases[0]?.index??s.length);
  ok('Localized disclosure before the first purchase: '+page.file,s.includes(disclosure)&&(!purchases.length||/Affiliate disclosure:|Divulgation d[’']affiliation\s*:|En tant que Partenaire Amazon|As an Amazon Associate I earn from qualifying purchases\./.test(beforePurchase)));
  for(const a of purchases){
   const asin=a.href.match(/^https:\/\/www\.amazon\.ca\/dp\/([A-Z0-9]{10})\?tag=kitchengearla-20$/)?.[1];
   ok('Canada ASIN/tag/rel and explicit CTA wording: '+page.file,!!asin&&declaredAsins.has(asin)&&['sponsored','noopener','noreferrer'].every(t=>(a.rel??'').split(/\s+/).includes(t))&&a.target==='_blank'&&/Amazon(?:\.ca| Canada)|Amazon\.ca|Amazon Canada/i.test(a.text));
   ok('Unresolved Philips ASIN stays inactive: '+page.file,!['B0D8QM24ZT','B0FJSDQRR8'].includes(asin));allAffiliates.push({...a,file:page.file});
  }
  for(const warning of page.protectedWarnings)ok('Exact existing voltage/importation warning retained: '+page.file,s.includes(warning));
  for(const a of anchors.filter(a=>/^https?:/.test(a.href??'')&&!a.href.startsWith(c.origin)&&!/amazon\.|amzn\./.test(a.href))){
   ok('Only declared non-commercial references: '+page.file,page.referenceUrls.includes(a.href)&&!/(?:^|\s)btn(?:\s|$)/.test(a.class??'')&&a.role!=='button');
  }
  for(const match of s.matchAll(/<(?:a|link|script|img|source)\b[^>]*>/g)){
   const a=attrs(match[0]),urls=[a.href,a.src,...(a.srcset??'').split(',').map(x=>x.trim().split(/\s+/)[0])].filter(Boolean);
   for(const href of urls){if(/^(?:data|mailto|tel|javascript):/.test(href))continue;const u=new URL(href,page.canonical);if(u.origin!==c.origin)continue;const file=fileFor(u.href);
    ok('Internal target exists: '+page.file+' '+href,known.has(file));
    if(htmls.has(file)&&match[0].startsWith('<a')){if(file!==page.file)incoming.get(file).add(page.file);const mainStart=s.indexOf('<main'),mainEnd=s.indexOf('</main>');if(match.index>mainStart&&match.index<mainEnd)contextIncoming.get(file).add(page.file);if(u.hash)ok('Internal fragment exists: '+page.file+' '+href,htmls.get(file).includes('id="'+decodeURIComponent(u.hash.slice(1))+'"'))}
   }
   if(match[0].startsWith('<img')){images++;const file=fileFor(a.src??'');ok('Image alt and explicit positive dimensions: '+page.file,'alt'in a&&+a.width>0&&+a.height>0);if(known.has(file)){const d=dimensions(await readFile(resolve(root,file)));if(d)ok('Intrinsic image dimensions/proportions: '+page.file,Math.abs(a.width/a.height-d[0]/d[1])<0.01)}}
  }
  for(const block of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){
   try{const schema=JSON.parse(block[1]);jsonLd++;ok('Valid JSON-LD context: '+page.file,schema['@context']==='https://schema.org');
    if(/^(?:fr\/)?ninja\//.test(page.file)){
     ok('No invented product/offer/rating/review schema: '+page.file,!/"@type"\s*:\s*"(?:Review|AggregateRating|Offer|Product|FAQPage)"/.test(block[1]));
     const graph=schema['@graph'];const ids=new Set(graph.map(n=>n['@id']).filter(Boolean));ok('Unique schema identities: '+page.file,ids.size===graph.filter(n=>n['@id']).length);
     function refs(v){if(Array.isArray(v))v.forEach(refs);else if(v&&typeof v==='object'){if(Object.keys(v).length===1&&v['@id'])ok('Resolved schema reference: '+page.file,ids.has(v['@id']));if(v.inLanguage)ok('Localized schema language: '+page.file,v.inLanguage===page.lang);Object.values(v).forEach(refs)}}refs(graph);
     const crumb=graph.find(n=>n['@type']==='BreadcrumbList');ok('Ordered source-backed breadcrumbs: '+page.file,crumb?.itemListElement.every((n,i)=>n.position===i+1&&n.item.startsWith(c.origin+'/')));
     const article=graph.find(n=>n['@type']==='Article');if(article)ok('Article headline/locale matches visible metadata: '+page.file,article.headline===title&&article.inLanguage===page.lang);
    }
   }catch(e){ok('JSON-LD parse: '+page.file+' '+e.message,false)}
  }
 }
 ok('Exact affiliate inventory derived from declared page records',affiliateCount===c.pages.reduce((n,p)=>n+p.affiliateAnchors.length,0));
 for(const[file,from]of incoming)ok('No orphan page: '+file,file==='index.html'||from.size>0);
 const xml=await readFile(resolve(root,'sitemap.xml'),'utf8'),entries=[...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m=>m[1]),locs=entries.map(s=>decode(s.match(/<loc>(.*?)<\/loc>/)?.[1]??''));
 ok('Exact canonical sitemap URL set and no duplicates',same([...locs].sort(),c.pages.map(p=>p.canonical).sort()));
 for(const page of c.pages){const block=entries.find(s=>s.includes('<loc>'+page.canonical+'</loc>'))??'';const pairs=Object.fromEntries([...block.matchAll(/<xhtml:link\b[^>]*>/g)].map(m=>attrs(m[0])).map(a=>[a.hreflang,a.href]));ok('Sitemap reciprocal annotation: '+page.file,same(Object.entries(pairs).sort(),Object.entries(page.pair).map(([k,v])=>[k,c.origin+v]).sort()));const modified=htmls.get(page.file)?.match(/"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})"/)?.[1],date=block.match(/<lastmod>(.*?)<\/lastmod>/)?.[1];if(modified&&date)ok('Sitemap lastmod never precedes actual editorial revision: '+page.file,date>=modified)}
 for(const model of c.models){
  ok('Verified model-ASIN evidence retained: '+model.model,model.purchaseVerification.status==='verified'&&!!model.purchaseVerification.checked&&!!(model.purchaseVerification.evidenceUrl||model.purchaseVerification.evidenceReference));
  for(const pre of ['','/fr']){
   const file=fileFor(pre+model.path),s=htmls.get(file)??'',links=allAffiliates.filter(a=>a.file===file),fr=pre==='/fr';
   ok('Two unambiguous tracked guide placements: '+file,links.length===2&&same(links.map(a=>a['data-placement']).sort(),['conclusion','hero'])&&links.every(a=>a['data-affiliate-product']===model.id&&a['data-asin']===model.asin));
   ok('Model intent and useful specification/FAQ coverage: '+file,s.includes(model.model)&&(s.match(/<tr>/g)||[]).length>=7&&(s.match(/<details>/g)||[]).length>=3&&s.includes('id="alternatives"')&&s.includes('id="sources"'));
   ok('Localized no-hands-on method and existing click script: '+file,s.includes(fr?'Aucun essai':'No hands-on testing')&&s.includes('/assets/js/ninja-affiliate.js'));
   const main=s.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]??'';
   if(model.image.status==='BLOCKED_MATERIAL_ERROR')ok('Materially incorrect illustration remains absent: '+file,!main.includes('ninja-'+model.id+'-hero-')&&!s.includes('ninja-'+model.id+'-og-'));
   else{
    const hero=main.match(/<figure class="hero-media">([\s\S]*?)<\/figure>/)?.[1]??'';const img=attrs(hero.match(/<img\b[^>]*>/)?.[0]??'');
    ok('Hero LCP image eager and high priority: '+file,img.loading==='eager'&&img.fetchpriority==='high'&&!!img.src);
    if(model.image.status==='ADMITTED_EDITORIAL_ILLUSTRATION')ok('Illustration rights, localized caption and social/schema consistency: '+file,model.image.rights.status==='OWNER_CONFIRMED'&&hero.includes(fr?'générée par IA':'AI-generated')&&s.includes('ninja-'+model.id+'-og-1200x630.webp')&&s.includes('primaryImageOfPage'));
   }
   const hub=htmls.get(fileFor(pre+'/ninja/'))??'';const cards=[...hub.matchAll(/<article class="collection-card">([\s\S]*?)<\/article>/g)];const card=cards.find(m=>m[1].includes('data-affiliate-product="'+model.id+'"'))?.[1]??'';
   ok('One matching hub card and purchase destination: '+pre+' '+model.model,!!card&&(card.match(new RegExp('data-affiliate-product="'+model.id+'"','g'))||[]).length===1&&card.includes('href="'+pre+model.path+'"'));
   if(model.image.status==='ADMITTED_EDITORIAL_ILLUSTRATION')ok('Admitted hub thumbnail is lazy and points to same guide: '+pre+' '+model.model,card.includes('loading="lazy"')&&card.includes('ninja-'+model.id+'-hero-'));
  }
  for(const asset of model.image.assets){const b=await readFile(resolve(root,asset.path));ok('Reviewed derivative checksum/dimensions/budget: '+asset.path,hash(b)===asset.sha256&&same(dimensions(b),[asset.width,asset.height])&&b.length<=(model.image.status==='HISTORICAL_APPROVED'?180000:c.rules.imageBudgetBytes))}
 }
 for(const pre of ['','/fr']){const hub=htmls.get(fileFor(pre+'/ninja/'))??'';ok('All declared model cards in hub: '+pre,(hub.match(/class="collection-card"/g)||[]).length===c.models.length);const graph=JSON.parse(hub.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];const list=graph.find(n=>n['@type']==='ItemList');ok('Hub structured item count and unique model destinations: '+pre,list.numberOfItems===c.models.length&&new Set(list.itemListElement.map(n=>n.url)).size===c.models.length)}
 for(const pair of c.pairs){const en=htmls.get(pair.file)??'',fr=htmls.get('fr/'+pair.file)??'';const images=s=>[...s.matchAll(/<(?:img|source)\b[^>]*>/g)].map(m=>{const a=attrs(m[0]);return Object.fromEntries(['src','srcset','width','height','loading','decoding','fetchpriority'].filter(k=>k in a).map(k=>[k,a[k]]))});ok('Identical EN/FR images and loading: '+pair.en,same(images(en),images(fr)))}
 const reciprocal=[['/ninja/ninja-luxe-cafe-pro-es701c-review/','/ninja/ninja-luxe-cafe-es601c-review/'],['/ninja/ninja-doublestack-sl201c-review/','/best-air-fryers/ninja-air-fryers/'],['/ninja/ninja-artisan-mo201c-review/','/ninja/ninja-woodfire-og701-review/'],['/ninja/ninja-professional-plus-bn801c-review/','/ninja/ninja-professional-plus-bn751c-review/'],['/ninja/ninja-professional-plus-bn801c-review/','/ninja/ninja-detect-tb300c-review/']];
 for(const[a,b]of reciprocal)for(const pre of ['','/fr'])ok('Reciprocal contextual model links: '+pre+a+' '+b,contextIncoming.get(fileFor(pre+a))?.has(fileFor(pre+b))&&contextIncoming.get(fileFor(pre+b))?.has(fileFor(pre+a)));
 const depth=new Map([['index.html',0]]),queue=['index.html'];while(queue.length){const f=queue.shift(),s=htmls.get(f)??'';const hrefs=[...s.matchAll(/<a\b[^>]*>/g)].map(m=>attrs(m[0]).href).filter(Boolean);if(!artifact&&s.includes('{% include header.html %}')){const page=c.pages.find(p=>p.file===f),pre=page.lang==='fr-CA'?'/fr':'';hrefs.push(...Object.values(page.pair),pre+'/ninja/',...c.models.map(m=>pre+m.path))}for(const href of hrefs){const u=new URL(href,c.origin+'/'+f);if(u.origin!==c.origin)continue;const dest=fileFor(u.href);if(htmls.has(dest)&&!depth.has(dest)){depth.set(dest,depth.get(f)+1);queue.push(dest)}}}for(const m of c.models)for(const pre of ['','/fr'])ok('Model click depth at most three: '+pre+m.path,(depth.get(fileFor(pre+m.path))??Infinity)<=3);
 const result={passed:!failures.length,mode,artifact,checks:tests.length,pages:htmls.size,modelsPerLanguage:c.models.length,affiliateLinks:affiliateCount,imagesChecked:images,jsonLdBlocks:jsonLd,errors:failures,forbiddenFiles:forbidden,tests,limits:['No live price, stock, seller warranty, GA4 receipt, rich-result eligibility or field INP is certified.']};
 if(writeReport){const out=resolve(ROOT,'_reports/ninja-canada-expansion-v2-1');await mkdir(out,{recursive:true});await writeFile(resolve(out,mode+(artifact?'-artifact':'-source')+'.json'),JSON.stringify(result,null,2)+'\n')}
 return result;
}
export async function cli(mode){const i=process.argv.indexOf('--site-dir'),siteDir=i<0?(mode==='publication'?resolve(ROOT,'_site'):ROOT):resolve(process.argv[i+1]);const r=await validate({siteDir,mode});console.log(JSON.stringify({...r,tests:undefined},null,2));if(!r.passed)process.exitCode=1;return r}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await cli('site');
