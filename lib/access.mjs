export function machinesForProjects(projects,allProjects,selectedIds){
 return [...new Set(projects.filter(p=>allProjects||selectedIds.includes(p.id)).flatMap(p=>p.machines||[]))].sort();
}
