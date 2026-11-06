export async function preparePhoto(source){
 if(!['image/jpeg','image/png','image/webp'].includes(source.type))throw Error('Choose a JPEG, PNG or WebP photo.');
 if(source.size>25000000)throw Error('Choose a photo smaller than 25 MB.');
 const bitmap=await createImageBitmap(source),scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const context=canvas.getContext('2d');if(!context){bitmap.close();throw Error('Photo preview is unavailable.');}context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.85));if(!blob||blob.size>2000000)throw Error('This photo is too large. Try a smaller image.');return new File([blob],'issue-photo.jpg',{type:'image/jpeg'});
}
