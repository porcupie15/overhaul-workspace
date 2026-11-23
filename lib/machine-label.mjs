export function machineLabel(machine,types=[]){
 const entry=types.find(row=>row.machine===machine);
 return (machine||'')+(entry?.type_name?' - '+entry.type_name:'')+(entry?.model?' ['+entry.model+']':'');
}
