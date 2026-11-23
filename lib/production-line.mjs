const pattern=/\b(PET(?:\s+line)?|Glass(?:\s+line)|Can(?:\s+line)|Hot\s+Fill|ASEPTIC|RGB|CSD|NT|Line)\b(?:\s*[-#:]?\s*(\d+[a-z]?)(?![a-z0-9]))?/gi;
const names={pet:'PET',glass:'Glass Line',can:'Can Line',hot:'Hot Fill',aseptic:'ASEPTIC',rgb:'RGB',csd:'CSD',nt:'NT',line:'Line'};

export function productionLine(projectName){
 const matches=[...String(projectName||'').matchAll(pattern)];
 const match=matches.find(item=>item[2]&&item[1].toLowerCase()!=='line')||matches.find(item=>item[2])||matches[0];
 if(!match)return '';
 const label=names[match[1].toLowerCase().split(/\s+/)[0]];
 return match[2]?label+' '+match[2].toUpperCase():label;
}
