// Read only the IDs referenced by this project's issues. A UNION view joined to
// issues can otherwise materialize the entire ordered + unordered catalogue.
export async function issueSources(db,projectId,ids){
 const unique=[...new Set(ids)];if(!unique.length)return [];
 const parts=(await db.prepare(`SELECT id,project_id,data,'checklist' AS source_kind FROM parts INDEXED BY sqlite_autoindex_parts_1 WHERE id IN (SELECT value FROM json_each(?)) AND project_id=?`).bind(JSON.stringify(unique),projectId).all()).results;
 const found=new Set(parts.map(p=>p.id)),missing=unique.filter(id=>!found.has(id));
 const catalogue=missing.length?(await db.prepare(`SELECT id,project_id,data,'catalogue' AS source_kind FROM parts_catalog INDEXED BY sqlite_autoindex_parts_catalog_1 WHERE id IN (SELECT value FROM json_each(?)) AND project_id=?`).bind(JSON.stringify(missing),projectId).all()).results:[];
 return [...parts,...catalogue];
}
