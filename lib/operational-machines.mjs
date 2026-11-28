// DL is an auxiliary delivery-list label in combined sales exports, not equipment.
export const isOperationalMachine=value=>String(value??'').trim().toUpperCase()!=='DL';
export const operationalMachineSql=column=>`UPPER(TRIM(${column})) <> 'DL'`;
// Imported and API-normalized identifiers are trimmed; equality keeps existing
// project/machine indexes usable instead of scanning all source rows.
export const operationalProjectColumns=`p.*,(EXISTS(SELECT 1 FROM parts t WHERE t.project_id=p.id AND json_extract(t.data,'$.machine') IN ('DL','dl','Dl','dL')) OR EXISTS(SELECT 1 FROM parts_catalog c WHERE c.project_id=p.id AND c.machine IN ('DL','dl','Dl','dL'))) AS has_auxiliary_dl`;
export function operationalProject(row){
 if(!row)return row;
 const {has_auxiliary_dl,...p}=row;
 if(has_auxiliary_dl)p.removed_machines=JSON.stringify([...new Set([...JSON.parse(p.removed_machines||'[]'),'DL'])]);
 return p;
}
