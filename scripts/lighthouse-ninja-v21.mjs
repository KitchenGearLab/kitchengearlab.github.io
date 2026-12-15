/** Reuse the existing Lighthouse checker under identical before/after settings. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const arg=(name,fallback)=>{const i=process.argv.indexOf(name);return i<0?fallback:process.argv[i+1]};
const out=resolve(arg('--output-dir',resolve(root,'_reports/ninja-canada-expansion-v2-1')));
const tools=resolve(arg('--tools-dir',resolve(root,'_reports/ninja-canada-expansion-v2/tools/node')));
const data={products:JSON.parse(await readFile(resolve(root,'_qa/site-contract.json'),'utf8')).models.filter(m=>['ES701C','SL201C','MO201C','BN801C'].includes(m.model))};
const samples=['/ninja/','/fr/ninja/','/ninja/ninja-luxe-cafe-es601c-review/','/fr/ninja/ninja-luxe-cafe-es601c-review/'];
const newRoutes=data.products.flatMap(p=>['','/fr'].map(pre=>pre+'/ninja/ninja-'+p.id+'-review/'));
const results=[];
for(const [phase,routes,port] of [['before',samples,8770],['after',[...samples,...newRoutes],8769]]){
 for(const [index,route] of routes.entries()){
  const folder=resolve(out,'lighthouse-'+phase,String(index));await mkdir(folder,{recursive:true});
  const args=['scripts/lighthouse-check.mjs','--tools-dir',tools,'--output-dir',folder,'--phase',phase,'--base-url','http://127.0.0.1:'+port,'--route',route];
  if(arg('--chrome-path'))args.push('--chrome-path',arg('--chrome-path'));
  const code=await new Promise((res,rej)=>{const child=spawn(process.execPath,args,{cwd:root,stdio:'inherit'});child.once('error',rej);child.once('exit',res)});
  if(code===0){const summary=JSON.parse(await readFile(resolve(folder,'summary.json'),'utf8'));results.push(...summary.results.map(r=>({...r,phase})));}
  else results.push({route,phase,error:'Checker exited '+code});
  await writeFile(resolve(out,'lighthouse.json'),JSON.stringify({measurement:'Real Jekyll 3.10.0 artifact; same Chrome and Lighthouse settings; Analytics blocked; no field CWV or INP',results},null,2)+'\n');
 }
}
