import {illustrationCandidates,illustrationAssetSetting} from './stock-illustrations.mjs';
import {withCategoryBanner,hasPublicListingPhoto} from './listing-banner.mjs';
export const IMAGE_REUSE_GAP=50;
export const usesLibrary=p=>!hasPublicListingPhoto(p)&&(!p.image||p.illustrationKind==='banner'||/^\/(?:banners|illustrations)\//.test(p.image)||p.image==='/banner.png'||p.image.startsWith('/api/files?action=illustration&')||p.media?.some(m=>m.kind==='image'&&m.visibility&&m.visibility!=='public'));
export function allocateIllustrations(rows,{hot={},contexts={}}={}){
 const ordered=rows.filter(r=>r.status==='published').sort((a,b)=>Number(hot[b.public_data.slug]===true)-Number(hot[a.public_data.slug]===true)||String(b.reviewed_at||b.created_at||'').localeCompare(String(a.reviewed_at||a.created_at||''))||Number(b.public_data.listingSequence||0)-Number(a.public_data.listingSequence||0)||a.public_data.slug.localeCompare(b.public_data.slug));
 const reserved=new Set(ordered.map(r=>r.public_data.illustrationAssetId).filter(Boolean)),globalLast=new Map(),typeLast=new Map(),usage=new Map(),positions=new Map(),assigned=new Map(),identity=a=>a.visualFamily||a.distinctOriginal||a.id;
 for(const [index,row]of ordered.entries()){
  const p=row.public_data,type=p.type,reuseGap=type==='Đất cho thuê'?29:IMAGE_REUSE_GAP,pos=positions.get(type)||0;positions.set(type,pos+1);if(!usesLibrary(p))continue;
  const all=illustrationCandidates({...p,noFood:/không.*hàng ăn|không.*ăn uống/iu.test(p.description||'')}),wantTall=Number(p.floors)>=4&&['Nhà nguyên căn','Mặt bằng kinh doanh','Văn phòng'].includes(type),tall=wantTall?all.filter(a=>a.setting==='interior'||a.depictedFloors>=4):[],pool=wantTall?tall:all,history=typeLast.get(type)||new Map();typeLast.set(type,history);
  const eligible=pool.filter(a=>index-(globalLast.get(identity(a))??-Infinity)>reuseGap&&pos-(history.get(identity(a))??-Infinity)>reuseGap);
  // Do not relax the spacing when an exact-context photo pool is small.
  // Render a clearly labelled local diagram instead of reusing a nearby photo.
  if(!eligible.length){
   const styles=Array.from({length:128},(_,n)=>n),key=n=>'diagram-style-'+n;
   const available=styles.filter(n=>index-(globalLast.get(key(n))??-Infinity)>reuseGap&&pos-(history.get(key(n))??-Infinity)>reuseGap);
   available.sort((a,b)=>(usage.get(key(a))||0)-(usage.get(key(b))||0)||a-b);
   const style=available[0],original=key(style);globalLast.set(original,index);history.set(original,pos);usage.set(original,(usage.get(original)||0)+1);
   assigned.set(row.id||p.slug,withCategoryBanner({...p,illustrationAssetId:null,illustrationOriginalId:original,illustrationProcedural:true,illustrationStyleIndex:style,illustrationAllocationVersion:'strict-spacing-v4',illustrationAllocationWarning:'Đang dùng đồ họa minh họa dựng tại website để giãn ảnh gốc ít nhất 50 tin; không gọi API AI.'}));continue;
  }
  const context=contexts[row.id]||'unknown',penalty=a=>(a.id.startsWith('context-')?0:1)+(p.frontage&&a.depictedFrontage?Math.abs(a.depictedFrontage-p.frontage)/p.frontage:0)+(Number(p.floors)>0&&Number(p.floors)<4&&a.depictedFloors>=4?4:0)+(context==='street'?(illustrationAssetSetting(a)==='street'?2-Math.min(2,a.streetActivity||0):6):['alley','interior'].includes(context)?(illustrationAssetSetting(a)==='interior'?0:3):0);
  eligible.sort((a,b)=>penalty(a)-penalty(b)||Number(b.id===p.illustrationAssetId)-Number(a.id===p.illustrationAssetId)||Number(reserved.has(a.id))-Number(reserved.has(b.id))||(usage.get(identity(a))||0)-(usage.get(identity(b))||0)||Number(!!b.distinctOriginal)-Number(!!a.distinctOriginal)||Number(!!p.illustrationScene&&b.scene===p.illustrationScene)-Number(!!p.illustrationScene&&a.scene===p.illustrationScene)||a.id.localeCompare(b.id));
  const asset=eligible[0],key=identity(asset);globalLast.set(key,index);history.set(key,pos);usage.set(key,(usage.get(key)||0)+1);
  assigned.set(row.id||p.slug,withCategoryBanner({...p,illustrationAssetId:asset.id,illustrationOriginalId:key,illustrationProcedural:false,illustrationStyleIndex:null,illustrationAllocationVersion:'strict-spacing-v4',illustrationAllocationWarning:null}));
 }return rows.map(r=>assigned.has(r.id||r.public_data.slug)?{...r,public_data:assigned.get(r.id||r.public_data.slug)}:r);
}
