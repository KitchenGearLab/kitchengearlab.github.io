/** Render the complete reviewed bilingual static source through Jekyll; never rewrite editorial HTML. */
import {resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {validate,ROOT} from '../_qa/validate-site.mjs';
const result=await validate({mode:'regeneration'});
if(!result.passed){console.error(JSON.stringify({...result,tests:undefined},null,2));process.exit(1)}
if(process.argv.includes('--check'))console.log(JSON.stringify({passed:true,models:result.modelsPerLanguage,pages:result.pages,editorialSource:'static EN/FR HTML',sourceFilesRewritten:0}));
else{const r=spawnSync(process.env.KGL_RUBY||'ruby',[resolve(ROOT,'scripts/build-publication.rb')],{cwd:ROOT,stdio:'inherit'});if(r.error)throw r.error;process.exitCode=r.status??1}
