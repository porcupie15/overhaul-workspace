import {check} from './domain.mjs';
export async function siteAssignment(db,b,old={all_sites:1,sites:'[]'}){
 const allSites=b.all_sites??!!(old.all_sites??1),sites=b.sites??JSON.parse(old.sites||'[]');
 check(typeof allSites==='boolean'&&Array.isArray(sites)&&sites.length<=500&&sites.every(id=>typeof id==='string'&&id.length<=160)&&(allSites||sites.length),'Choose at least one site or All sites.');
 for(const id of sites)check(await db.prepare('SELECT id FROM sites WHERE id=? AND deleted_at IS NULL').bind(id).first(),'Selected site not found.');
 return {allSites,sites:[...new Set(sites)]};
}
export async function withSiteScope(db,s,account){
 s.all_sites=!!account.all_sites;s.sites=JSON.parse(account.sites||'[]');
 if(!s.all_sites)s.site_projects=(await db.prepare("SELECT id FROM projects WHERE COALESCE(site_id,'legacy') IN (SELECT value FROM json_each(?))").bind(JSON.stringify(s.sites)).all()).results.map(p=>p.id);
 return s;
}
