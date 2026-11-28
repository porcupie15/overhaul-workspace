import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));process.chdir(root);mkdirSync('.sites-runtime',{recursive:true});
// Keep role guidance and handover regressions in the normal handoff gate.
for(const file of ['tests/help-guide.mjs','tests/onsite-service-review.mjs']){
 const result=spawnSync(process.execPath,[file],{stdio:'inherit',cwd:root,env:process.env});if(result.error)throw result.error;if(result.status!==0)process.exit(result.status??1);
}
for(const file of ['tests/manpower-scale.mjs','tests/workspace-location.mjs','tests/guided-schema.mjs','tests/local-checklist-60.mjs','tests/checklist-acceptance.mjs','tests/manpower.mjs','tests/read-optimization.mjs','tests/work-planning.mjs','tests/sites-history.mjs','tests/performance-attachments.mjs','tests/api.mjs','tests/access.mjs','tests/offline.mjs','tests/thai.mjs','tests/report.mjs','tests/print-report.mjs','tests/report-photos.mjs','tests/enhancements.mjs','tests/turso.mjs','tools/test-turso-api.mjs','tools/test-import-portable.mjs']){
 const result=spawnSync(process.execPath,[file],{stdio:'inherit',cwd:root,env:process.env});if(result.error)throw result.error;if(result.status!==0)process.exit(result.status??1);
}
console.log('All source handoff checks passed.');

