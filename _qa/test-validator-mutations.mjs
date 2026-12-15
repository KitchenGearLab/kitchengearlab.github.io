/** Regression guards must reject representative faults, using only a disposable artifact copy. */
import {cp,readFile,writeFile,mkdir,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,validate} from './validate-site.mjs';
const source=resolve(ROOT,process.argv[2]||'_site');
const target=resolve(ROOT,'_reports/ninja-canada-expansion-v2-1/mutation-site');
await mkdir(target,{recursive:true});await cp(source,target,{recursive:true});
const baseline=await validate({siteDir:target,writeReport:false});assert.equal(baseline.passed,true,JSON.stringify(baseline.errors));
const file='ninja/ninja-luxe-cafe-pro-es701c-review/index.html';
const cases=[
 ['Wrong Canadian affiliate ASIN',file,s=>s.replace('https://www.amazon.ca/dp/B0FB9MMJJ4','https://www.amazon.ca/dp/B000000000'),'affiliate'],
 ['Hero lazy loading',file,s=>s.replace('loading="eager"','loading="lazy"'),'Hero LCP'],
 ['Missing intrinsic dimensions',file,s=>s.replace('width="960" height="540"',''),'Image alt'],
 ['Wrong canonical',file,s=>s.replace('rel="canonical" href="https://kitchengearlab.github.io/ninja/ninja-luxe-cafe-pro-es701c-review/"','rel="canonical" href="https://kitchengearlab.github.io/"'),'canonical'],
 ['Broken contextual fragment',file,s=>s.replace('href="#sources"','href="#nonexistent"'),'fragment'],
 ['Wrong structured locale',file,s=>s.replace('"inLanguage": "en-CA"','"inLanguage": "fr-CA"'),'schema'],
 ['Public QA leak','_qa/leak.txt',()=> 'private QA leak','private'],
 ['Missing French route','fr/ninja/ninja-luxe-cafe-pro-es701c-review/index.html',()=>null,'route']
];
const rows=[];
for(const[name,path,change,expected]of cases){
 const full=resolve(target,path);let original=null;try{original=await readFile(full)}catch{}
 await mkdir(resolve(full,'..'),{recursive:true});const next=change(original?.toString('utf8')||'');
 if(next===null)await unlink(full);else await writeFile(full,next);
 let result;try{result=await validate({siteDir:target,writeReport:false})}catch(e){result={passed:false,errors:[e.message]}}
 assert.equal(result.passed,false,name+' was incorrectly accepted');
 if(name!=='Missing French route')assert.ok(result.errors.some(e=>e.toLowerCase().includes(expected.toLowerCase())),name+' did not trigger its specific guard');
 rows.push({name,passed:true,rejectedBy:result.errors});
 if(original===null)await unlink(full);else await writeFile(full,original);
}
const report={passed:true,mutations:rows.length,results:rows};
await writeFile(resolve(ROOT,'_reports/ninja-canada-expansion-v2-1/mutations.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:true,mutations:rows.length}));
