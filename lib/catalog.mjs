export function catalogueFromChecklist(db,projectId,time,partId){
 return db.prepare(`INSERT OR IGNORE INTO parts_catalog(id,project_id,machine,material,designation,category,data,source_key,created_at)
 SELECT id,project_id,json_extract(data,'$.machine'),json_extract(data,'$.material'),json_extract(data,'$.designation'),json_extract(data,'$.category'),data,
 json_array(COALESCE(json_extract(data,'$.source_file'),''),json_extract(data,'$.source_row'),json_extract(data,'$.machine'),json_extract(data,'$.material'),COALESCE(json_extract(data,'$.order_no'),''),COALESCE(json_extract(data,'$.order_pos'),'')),? FROM parts WHERE project_id=?${partId?' AND id=?':''}`).bind(time,projectId,...partId?[partId]:[]);
}
