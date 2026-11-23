const projectViews=new Set(['dashboard','checklist','issues','notes','timeline','onsite','manpower']);
const leadViews=new Set(['executive','notifications','backups','access','passwords','deleted']);
const id=value=>typeof value==='string'&&value.length<=160&&/^[A-Za-z0-9_-]+$/.test(value)?value:'';
function allowed(view,role){return view==='projects'||(projectViews.has(view)&&!(role==='customer'&&view==='manpower'))||(role==='team_lead'&&leadViews.has(view));}
export function readWorkspaceLocation(search,role){
 const params=new URLSearchParams(search);const project=id(params.get('visit')),site=id(params.get('site'));
 let view=params.get('view')||(project?'dashboard':'projects');
 if(!allowed(view,role)||projectViews.has(view)&&!project)view=project?'dashboard':'projects';
 return {project:projectViews.has(view)?project:'',view,site};
}
export function workspaceSearch(location,role){
 const params=new URLSearchParams();if(location.project)params.set('visit',location.project);if(location.view)params.set('view',location.view);if(location.site)params.set('site',location.site);
 const safe=readWorkspaceLocation(params.toString(),role);const result=new URLSearchParams();
 if(safe.project)result.set('visit',safe.project);if(safe.view!=='projects')result.set('view',safe.view);if(safe.site)result.set('site',safe.site);
 return result.size?'?'+result.toString():'';
}
