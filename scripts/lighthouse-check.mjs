/** Local Lighthouse only. Requires an external tools directory containing lighthouse and chrome-launcher. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const arg=(name,fallback)=>{const i=process.argv.indexOf(name);return i<0?fallback:process.argv[i+1]};
const tools=arg('--tools-dir');if(!tools)throw new Error('--tools-dir is required; do not install dependencies in the project');
const moduleAt=p=>import(pathToFileURL(resolve(tools,'node_modules',p)).href);
const {default:lighthouse}=await moduleAt('lighthouse/core/index.js');
const {default:desktop}=await moduleAt('lighthouse/core/config/desktop-config.js');
const launcher=await moduleAt('chrome-launcher/dist/index.js');
const output=resolve(arg('--output-dir'));await mkdir(output,{recursive:true});
const phase=arg('--phase','after'),base=arg('--base-url','http://127.0.0.1:8000');
const routes=arg('--route')?[arg('--route')]:phase==='before'?['/ninja/','/ninja/ninja-crispi-fn101cgy-review/']:['/','/ninja/','/ninja/ninja-crispi-fn101cgy-review/','/ninja/ninja-woodfire-og701-review/','/best-air-fryers/ninja-vs-philips/'];
const includeTagScript=process.argv.includes('--include-analytics-script');
const manifest={phase,measurement:includeTagScript?'Simulated public-site lab; production analytics JavaScript loaded, measurement/collection endpoints blocked to avoid sending QA visits. No field CWV or INP measured.':'Local simulated lab; external analytics blocked. No field CWV or INP measured.',results:[]};
for(const route of routes)for(const device of (arg('--device')?[arg('--device')]:['mobile','desktop'])){
 const chrome=await launcher.launch({chromePath:arg('--chrome-path','C:/Program Files/Google/Chrome/Application/chrome.exe'),chromeFlags:['--headless=new','--disable-gpu','--no-sandbox']});
 try{
  const result=await lighthouse(base+route,{port:chrome.port,output:'json',logLevel:'error',onlyCategories:['performance','accessibility','best-practices','seo'],blockedUrlPatterns:includeTagScript?['*google-analytics.com*','*analytics.google.com*','*stats.g.doubleclick.net*']:['*googletagmanager.com*','*google-analytics.com*']},device==='desktop'?desktop:undefined);
  const lhr=result.lhr;
  if(lhr.runtimeError)throw new Error(lhr.runtimeError.message);
  const slug=(route==='/'?'home':route.slice(1,-1).replaceAll('/','-'))+'-'+device;
  await writeFile(resolve(output,slug+'.json'),JSON.stringify(lhr,null,2)+String.fromCharCode(10));
  const score=Object.fromEntries(Object.entries(lhr.categories).map(([k,v])=>[k,Math.round(v.score*100)]));
  const metrics=Object.fromEntries(['first-contentful-paint','largest-contentful-paint','total-blocking-time','cumulative-layout-shift','speed-index'].map(k=>[k,{value:lhr.audits[k].numericValue,display:lhr.audits[k].displayValue}]));
  const failed=Object.values(lhr.audits).filter(a=>a.score!==null&&a.score<1&&a.scoreDisplayMode!=='informative').map(a=>({id:a.id,title:a.title,score:a.score,display:a.displayValue}));
  const row={route,device,lighthouseVersion:lhr.lighthouseVersion,chrome:lhr.environment.hostUserAgent,settings:lhr.configSettings,scores:score,metrics,failedAudits:failed,file:slug+'.json',warnings:lhr.runWarnings};
  manifest.results.push(row);await writeFile(resolve(output,'summary.json'),JSON.stringify(manifest,null,2)+String.fromCharCode(10));
  console.log(JSON.stringify({phase,route,device,scores:score,metrics}));
 }finally{await chrome.kill()}
}
