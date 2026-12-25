// Local, crop-free picture normalization. Only a derived JPEG is uploaded after owner approval.
export async function adaptFormatPhoto(file,channel,format){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('JPG, PNG veya WEBP (20 MiB altında) gerekli');
 const target=format==='story'?{w:1080,h:1920}:channel==='instagram'?{w:1080,h:1350}:{w:1200,h:1200};
 const url=URL.createObjectURL(file);let image=new Image();
 try{image.src=url;await image.decode();if(!image.naturalWidth||!image.naturalHeight)throw Error('Görsel okunamadı');
  const canvas=document.createElement('canvas');canvas.width=target.w;canvas.height=target.h;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Medya dönüştürücü kullanılamıyor');
  ctx.fillStyle='#f3f1fa';ctx.fillRect(0,0,target.w,target.h);const r=Math.min(target.w/image.naturalWidth,target.h/image.naturalHeight);const w=image.naturalWidth*r,h=image.naturalHeight*r;ctx.drawImage(image,(target.w-w)/2,(target.h-h)/2,w,h);
  for(const q of [.92,.85,.77,.66,.55,.42]){const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',q));if(blob&&blob.size<=4*1024*1024)return new File([blob],file.name.replace(/\.[^.]+$/,'')+'-evos.jpg',{type:'image/jpeg'})}
  throw Error('Uyarlanmış görsel yükleme sınırını aşıyor');
 }finally{URL.revokeObjectURL(url)}
}
