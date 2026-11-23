import assert from 'node:assert/strict';
import {readWorkspaceLocation,workspaceSearch} from '../lib/workspace-location.mjs';
const project='3bcacd02-c3c6-4ec2-9e9c-0bef6be795fa';
for(const role of ['team_lead','engineer','customer'])for(const view of ['dashboard','checklist','issues','notes','timeline','onsite']){const expected={project,view,site:'site-1'};assert.deepEqual(readWorkspaceLocation(workspaceSearch(expected,role),role),expected);}
for(const role of ['team_lead','engineer'])assert.equal(readWorkspaceLocation('?visit='+project+'&view=manpower',role).view,'manpower');
assert.deepEqual(readWorkspaceLocation('?visit='+project,'team_lead'),{project,view:'dashboard',site:''});
assert.deepEqual(readWorkspaceLocation('?view=access','customer'),{project:'',view:'projects',site:''});
assert.equal(readWorkspaceLocation('?visit='+project+'&view=manpower','customer').view,'dashboard');
assert.equal(readWorkspaceLocation('?visit=..%2Fprivate&view=checklist','team_lead').project,'');
assert.equal(readWorkspaceLocation('?visit='+project+'&view=unknown','engineer').view,'dashboard');
assert.equal(workspaceSearch({view:'access',project,site:''},'team_lead'),'?view=access');
assert(!workspaceSearch({project,view:'dashboard',site:''},'team_lead').includes('password'));
console.log('PASS workspace URL state: project/view/site roundtrip; Lead/Engineer manpower; legacy links; invalid IDs/views and unauthorized screens fall back safely.');
