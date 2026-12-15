import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(root,'_reports/ninja-canada-expansion-v2-1');
const report=JSON.parse(await readFile(resolve(out,'lighthouse.json'),'utf8'));
const after=report.results.filter(r=>r.phase==='after');
const errors=report.results.filter(r=>r.error);
const failed=after.filter(r=>!r.scores||r.scores.performance<95||r.scores.seo!==100||r.metrics['largest-contentful-paint'].value>2500||r.metrics['cumulative-layout-shift'].value>.1||r.metrics['total-blocking-time'].value>200);
const result={passed:report.results.length===32&&after.length===24&&!errors.length&&!failed.length,baselineAudits:8,candidateAudits:after.length,thresholds:{performance:95,seo:100,lcpMs:2500,cls:.1,tbtMs:200},failed:failed.map(r=>({route:r.route,device:r.device,scores:r.scores,metrics:r.metrics})),errors};
await writeFile(resolve(out,'lighthouse-gate.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));if(!result.passed)process.exitCode=1;
