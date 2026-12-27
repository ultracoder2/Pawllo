// Client-side photo resize/compression before upload: cap longest side
// at 1600px, re-encode JPEG/WebP at 0.82. GIFs and already-small files
// pass through untouched; any failure falls back to original file.
export const MAX_IMAGE_DIMENSION = 1600;
export function resizeDimensions(w:number,h:number,max=MAX_IMAGE_DIMENSION){
  if(w<=max&&h<=max) return {width:w,height:h};
  const s=max/Math.max(w,h);
  return {width:Math.round(w*s),height:Math.round(h*s)};
}
export async function resizeImageFile(file:File):Promise<File>{
  if(typeof document==="undefined"||file.type==="image/gif"||!file.type.startsWith("image/")) return file;
  try{
    const bmp=await createImageBitmap(file);
    const {width,height}=resizeDimensions(bmp.width,bmp.height);
    if(width===bmp.width&&height===bmp.height&&file.size<600_000){bmp.close?.();return file;}
    const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext("2d");if(!ctx)return file;
    ctx.drawImage(bmp,0,0,width,height);bmp.close?.();
    const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,"image/jpeg",0.82));
    if(!blob||blob.size>=file.size) return file;
    return new File([blob],file.name.replace(/\.[^.]+$/,"")+".jpg",{type:"image/jpeg"});
  }catch{return file;}
}
