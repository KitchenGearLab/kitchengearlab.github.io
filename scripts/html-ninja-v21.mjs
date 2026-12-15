import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(import.meta.dirname,'..'),out=resolve(root,'_reports/ninja-canada-expansion-v2-1');
const {HtmlValidate}=await import(pathToFileURL(resolve(root,'_reports/ninja-canada-expansion-v2/tools/node/node_modules/html-validate/dist/esm/index.js')).href);
const validate=new HtmlValidate({extends:['html-validate:recommended'],rules:{'void-style':'off','no-trailing-whitespace':'off','no-inline-style':'off','long-title':'off','no-implicit-close':'error'}});
const data={products:JSON.parse(await readFile(resolve(root,'_qa/site-contract.json'),'utf8')).models.filter(m=>['ES701C','SL201C','MO201C','BN801C'].includes(m.model))};
const files=data.products.flatMap(p=>['','fr/'].map(pre=>pre+'ninja/ninja-'+p.id+'-review/index.html')).concat(['ninja/index.html','fr/ninja/index.html']);
const rows=[];
for(const file of files){const html=await readFile(resolve(out,'real-artifact',file),'utf8');const r=await validate.validateString(html,file);rows.push({file,valid:r.valid,errorCount:r.errorCount,warningCount:r.warningCount,messages:r.results.flatMap(x=>x.messages)});}
await writeFile(resolve(out,'html-validation.json'),JSON.stringify({rules:'html-validate recommended; formatting-only preferences disabled for established markup style',results:rows},null,2)+'\n');
console.log(JSON.stringify(rows.map(r=>({file:r.file,errorCount:r.errorCount,messages:r.messages.map(m=>({ruleId:m.ruleId,message:m.message,line:m.line}))})),null,2));
