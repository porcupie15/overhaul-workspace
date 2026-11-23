// OOXML drawings keep authorized thumbnails inside the workbook, without remote image loads.
export function addWorkbookImages(files,sheets){
 const relationship='http://schemas.openxmlformats.org/package/2006/relationships',office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';let media=0;
 sheets.forEach((sheet,index)=>{
  const images=(sheet.images||[]).filter(x=>/^data:image\/jpeg;base64,/.test(x.src||''));if(!images.length)return;
  const id=index+1,anchors=[],rels=[];
  images.forEach((image,n)=>{const bytes=Uint8Array.from(atob(image.src.split(',')[1]),x=>x.charCodeAt(0)),name='photo'+(++media)+'.jpg',rid='image'+(n+1);files.push(['xl/media/'+name,bytes]);rels.push(`<Relationship Id="${rid}" Type="${office}/image" Target="../media/${name}"/>`);
   anchors.push(`<xdr:oneCellAnchor><xdr:from><xdr:col>${image.col||0}</xdr:col><xdr:colOff>38100</xdr:colOff><xdr:row>${image.row||1}</xdr:row><xdr:rowOff>38100</xdr:rowOff></xdr:from><xdr:ext cx="${Math.round((image.width||280)*9525)}" cy="${Math.round((image.height||200)*9525)}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${n+1}" name="Photo ${n+1}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`);
  });
  files.push([`xl/drawings/drawing${id}.xml`,`<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${office}">${anchors.join('')}</xdr:wsDr>`],[`xl/drawings/_rels/drawing${id}.xml.rels`,`<Relationships xmlns="${relationship}">${rels.join('')}</Relationships>`]);
  const xml=files.find(f=>f[0]===`xl/worksheets/sheet${id}.xml`);xml[1]=xml[1].replace('</worksheet>','<drawing r:id="embeddedPhotos"/></worksheet>');
  const path=`xl/worksheets/_rels/sheet${id}.xml.rels`,rel=`<Relationship Id="embeddedPhotos" Type="${office}/drawing" Target="../drawings/drawing${id}.xml"/>`,existing=files.find(f=>f[0]===path);if(existing)existing[1]=existing[1].replace('</Relationships>',rel+'</Relationships>');else files.push([path,`<Relationships xmlns="${relationship}">${rel}</Relationships>`]);
  const types=files.find(f=>f[0]==='[Content_Types].xml');types[1]=types[1].replace('</Types>',`<Override PartName="/xl/drawings/drawing${id}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>`);
 });
 if(media){const types=files.find(f=>f[0]==='[Content_Types].xml');types[1]=types[1].replace('</Types>','<Default Extension="jpg" ContentType="image/jpeg"/></Types>');}
}
