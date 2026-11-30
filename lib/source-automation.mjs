import {ensureUsdRate} from './usd-pricing.mjs';
import {resolveLegacyLocation} from './legacy-geography.mjs';
import {photoInstructions} from './photo-instructions.mjs';
import {requestPhotoChoices} from './telegram-photo-choices.mjs';
import {privateMediaCommand} from './media-access.mjs';
import {listingIntent,transactionType,saleCopy,salePrice} from './transactions.mjs';
import {requestReviewChoice} from './source-review-choices.mjs';
import {linkedBot} from './linked-telegram-bots.mjs';
import {isCustomerDemand} from './source-inline.mjs';
import {sourceControl} from './source-command.mjs';
import {requestDuplicateConfirmation} from './source-duplicate-confirmation.mjs';
import {editCommands} from './telegram-edit-commands.mjs';
import {taggedCategories} from './source-tags.mjs';
import {sourceReply} from './source-bot-health.mjs';
import {isUpdateCommand,applySourceUpdate,updateReference} from './source-updates.mjs';
import {trustedDraft} from './trusted-intake.mjs';
import {extractDimensions,dimensionFacts} from './property-dimensions.mjs';
import {extractSourceInfo} from './property-source.mjs';
import {extractRentPricing,parseSourceNumber,foldVietnamese,extractTransferPricing,rentPricingSummary} from './source-pricing.mjs';
import {canonicalizeSubset} from './listing-catalog.mjs';
import {sourceFeatures} from './source-features.mjs';
import {extractByRules} from './source-rules.mjs';
import {providedImage,inspectTelegramAsset as inspectAsset} from './telegram-media.mjs';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {db,supa,problem} from './platform.mjs';
import {draft,categories,areas,safePublicText} from './posts.mjs';
import {listings} from '../api/admin.mjs';

export const normalize=value=>String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
// Owner policy: Telegram publishing is rules-only. Legacy AI env vars and
// provider credentials must never silently re-enable billable work here.
export function automationConfiguration(){return {mode:'provided',enabled:process.env.TELEGRAM_AUTO_PUBLISH==='true',aiReady:false,autoImages:false,imageReady:false,imageProvider:'none',bannerMode:'category',dailyLimit:null,paidAI:false}}
// Only paid AI extraction consumes the daily budget; prepared copy uses the same
// atomic claim and retry protection without a daily posting cap.
export function sourceClaimLimit(config){return config.mode==='ai'&&config.aiReady?config.dailyLimit:0}
export function sourceClaimMessage(job,config){
 const next=' Mở Quản trị → Nguồn từ bot Telegram để kiểm tra và thử lại.';
 if((job.attempts||0)>=3)return 'Nguồn đã lưu nhưng đã đủ 3 lần thử xử lý.'+next;
 if(sourceClaimLimit(config)>0)return 'Nguồn đã lưu; hạn mức xử lý AI '+config.dailyLimit+' lượt/ngày đã hết. Hạn mức tính từ 00:00 giờ Việt Nam; tin soạn sẵn không chịu hạn mức này.'+next;
 return 'Nguồn đã lưu; chưa nhận được lượt xử lý. Nội dung vẫn được giữ riêng.'+next;
}
const review=message=>problem(422,message);
const numeric=value=>{if(typeof value==='number')return value;return parseSourceNumber(String(value||''))};
function evidence(source,quote){return typeof quote==='string'&&quote.trim().length>1&&normalize(source).includes(normalize(quote))}
function numericEvidence(quote,value){return [...String(quote).matchAll(/\d+(?:[.,]\d+)*/g)].some(match=>numeric(match[0])===value)}
export function validateExtraction(item,source,{allowIncomplete=false}={}){
 if(isCustomerDemand(source))throw review('Nhu cầu tìm thuê của khách được giữ riêng, không đăng thành nguồn hàng.');
 if(!item||item.listingCount!==1||!['rent','sale','both'].includes(item.intent))throw review('Nguồn chưa xác định đúng một BĐS bán hoặc cho thuê. Cần kiểm tra thủ công.');
 const expected=listingIntent(source);if(item.intent!==expected)throw review('Loại giao dịch chưa khớp bài gốc. Cần kiểm tra để tránh nhầm mua bán và cho thuê.');item={...item,transactionType:expected};
 const tagType=taggedCategories(source)[0];if(tagType)item={...item,type:tagType};
 const price=allowIncomplete&&item.price==null?null:numeric(item.price),size=allowIncomplete&&item.size==null?null:numeric(item.size);
 if(!categories.includes(item.type)||!(areas.includes(item.area)||item.area==='Hà Nội')||price!==null&&(!Number.isFinite(price)||price<=0||price>1000000)||size!==null&&(!Number.isFinite(size)||size<=0||size>10000000))throw review('Thiếu hoặc chưa xác định rõ danh mục, khu vực, giá thuê và diện tích.');
 const pricing=extractRentPricing(source,{allowIncomplete,allowUncertain:allowIncomplete,transaction:expected==='both'?'rent':null});if(expected==='both'){const sale=extractRentPricing(source,{allowIncomplete:true,allowUncertain:true,transaction:'sale'});if(!(sale.price>0)||!(pricing.price>0)||numeric(item.salePrice)!==sale.price)throw review('Chưa xác nhận được riêng giá thuê và giá bán trong nguồn.');item={...item,salePrice:sale.price,salePricePerM2:sale.pricePerM2,salePriceEvidence:sale.priceEvidence};}
 if((pricing.price===null)!==(price===null)||(pricing.size===null)!==(size===null)||price!==null&&(Math.abs(pricing.price-price)>0.000001||!evidence(source,item.priceEvidence))||size!==null&&(Math.abs(pricing.size-size)>0.000001||!evidence(source,item.sizeEvidence)))throw review('Giá hoặc diện tích phân tích chưa khớp dữ liệu gốc. Nguồn được giữ lại để tránh đăng sai tiền thuê.');
 // Unknown position is explicit, never invented, and no longer blocks an otherwise usable listing.
 const suppliedLocation=String(item.location||'').trim();
 if(suppliedLocation&&evidence(source,suppliedLocation)&&safePublicText(suppliedLocation)&&suppliedLocation.length<=120&&!/\d/.test(suppliedLocation))item.location=suppliedLocation;
 else item.location='';
 const geography=resolveLegacyLocation(source);
 if(item.area!=='Hà Nội'&&!(geography.status==='resolved'&&geography.area===item.area))throw review('Khu vực chưa có bằng chứng địa chỉ hoặc dữ liệu địa giới cũ để xác nhận.');
 if(!item.location)item.location=item.area==='Hà Nội'?'Liên hệ để biết vị trí':item.area;
 if(item.privateAddress&&!evidence(source,item.privateAddress))throw review('Địa chỉ do bộ phân tích trả về chưa có trong nguồn.');
 item.privateAddress=String(item.privateAddress||'');
 const details=[];
 for(const [field,label,unit] of [['frontage','Mặt tiền','m']]){const value=numeric(item[field]),quote=item[field+'Evidence'];if(value>0&&value<1000&&evidence(source,quote)&&numericEvidence(quote,value)&&new RegExp(unit==='tầng'?'tầng':'(?:mét|m\\b)','iu').test(quote))details.push(label+': '+value+' '+unit+'.')}
 let transferPrice=null;
 if(/sang nhuong|chuyen nhuong/.test(foldVietnamese(source))){transferPrice=numeric(item.transferPrice);if(!(transferPrice>0)||!evidence(source,item.transferEvidence)||!numericEvidence(item.transferEvidence,transferPrice)||!/(sang nhuong|chuyen nhuong)/.test(foldVietnamese(item.transferEvidence))||!/(triệu|tr\b)/iu.test(item.transferEvidence)){if(!allowIncomplete)throw review('Nguồn có chuyển nhượng nhưng chưa xác định rõ giá chuyển nhượng; cần kiểm tra để không nhầm giá thuê.');transferPrice=null;}}
 if(allowIncomplete)transferPrice=extractTransferPricing(source).transferPrice;
 return {...item,...pricing,...extractDimensions(source),...extractTransferPricing(source),price,size,details,transferPrice,sourceText:source};
}
export function addressKey(address,area){let value=normalize(address);for(const term of ['ha noi',normalize(area),'dia chi','so nha','mat bang','cho thue','duong','pho','so'])value=value.replace(new RegExp('\\b'+term+'\\b','g'),' ');return value.replace(/\s+/g,' ').trim()}
export function hasSpecificAddress(value){return /(?:^|\s)(?:so\s+)?\d+[a-z]?(?:[ /.-]\d+)*\s+(?:(?:duong|pho|ngo|ngach)\s+)?[a-z]/.test(normalize(value))}
export function sourceSignature(value){return normalize(String(value||'').replace(/#[\p{L}\p{N}_]+/gu,'').replace(/(?:https?:\/\/|www\.)\S+/giu,'').replace(/(?:\+84|0)[\d .-]{8,15}/g,''))}
export function fingerprint(item){return createHash('sha256').update((transactionType(item)==='sale'?'sale|':transactionType(item)==='both'?'both|':'')+(hasSpecificAddress(item.privateAddress)?[addressKey(item.privateAddress,item.area),normalize(item.area),item.size].join('|'):'source|'+sourceSignature(item.sourceText||[item.location,item.type,item.size,item.price].join('|')))).digest('hex')}
export function sameProperty(item,existing){
 const p=existing.public_data||existing;if(transactionType(item)!==transactionType(p)&&transactionType(item)!=='both'&&transactionType(p)!=='both')return false;const privateAddress=existing.private_data?.address||existing.address;
 const oldText=existing.private_data?.sourceText;if(oldText&&item.sourceText&&sourceSignature(oldText)===sourceSignature(item.sourceText))return true;
 if(!hasSpecificAddress(item.privateAddress)||!hasSpecificAddress(privateAddress))return false;
 if(normalize(p.area)!==normalize(item.area)||numeric(p.size)!==item.size)return false;
 const a=addressKey(item.privateAddress,item.area),b=addressKey(privateAddress,item.area);
 return Boolean(a&&b&&(a===b||((' '+a+' ').includes(' '+b+' ')||(' '+b+' ').includes(' '+a+' '))&&/\d/.test(a)&&/\d/.test(b)));
}
async function sendSourceResult(text,bot,source,phase='result'){return sourceReply(async(method,body)=>{const response=await fetch('https://api.telegram.org/bot'+(bot?.token||process.env.TELEGRAM_SOURCE_BOT_TOKEN).trim()+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(bot?.owner?{...body,chat_id:bot.owner}:body),signal:AbortSignal.timeout(6000)}),result=await response.json();if(!response.ok||!result.ok)throw Object.assign(Error('Telegram rejected source result'),{telegramCode:result.error_code||response.status,retryAfter:result.parameters?.retry_after});return result.result},text,{recordId:source?.id,replyTo:source?.message_id,botId:bot?.id,phase})}
async function patch(id,body){return db('source_inbox',{method:'PATCH',query:'?id=eq.'+id,body})}
export async function processSource(id,{legacyListings=listings}={}){
 const config=automationConfiguration();if(!config.enabled)return;
 let source,album=[],editing=false;
 const sendResult=text=>sendSourceResult(text,linkedBot(source?.media?.find(m=>m.kind==='telegram-origin')?.bot||'source'),source);
 const sendPhotoQuestion=text=>sendSourceResult(text,linkedBot(source?.media?.find(m=>m.kind==='telegram-origin')?.bot||'source'),source,'photo-choice');
 try{
  {
   const rows=await db('source_inbox',{query:'?id=eq.'+id});const first=rows[0];if(!first||first.media?.some(m=>m.kind==='health-probe'))return;
   if(first.media_group_id&&!first.parsed_data?._duplicateDecision){
    // Telegram delivers each album photo separately. Let the whole batch arrive before claiming one leader.
    await new Promise(resolve=>setTimeout(resolve,4000));
    album=await db('source_inbox',{query:'?chat_id=eq.'+encodeURIComponent(first.chat_id)+'&media_group_id=eq.'+encodeURIComponent(first.media_group_id)+'&order=message_id.asc&limit=12'});
    const captioned=album.filter(row=>row.content?.trim());id=(album[0]||first).id;
   }
   editing=first.parsed_data?._duplicateDecision?.state==='approved'||isUpdateCommand(album.length?album.map(r=>r.content||'').join('\n'):first.content||'');
  }
  const claimed=editing?await claimEditJob(id):await supa('/rest/v1/rpc/claim_source_job',{method:'POST',body:{job_id:id,daily_limit:sourceClaimLimit(config)}});source=claimed?.[0];if(!source){
   if(album.length){const current=(await db('source_inbox',{query:'?id=eq.'+id}))[0];if(['published','updated'].includes(current?.processing_status)&&current.result_url){const targetSlug=current.result_url.match(/live-\d{10,20}/)?.[0];if(targetSlug)for(const row of album)if(row.id!==id&&row.processing_status==='received'){const instructions=photoInstructions(album.map(r=>r.content||'').join('\n')),caption=instructions.visibility==='owner'?'chỉ mình tôi':instructions.cover?'công khai':instructions.visibility==='public'?'công khai':'';const updated=await applySourceUpdate({...row,content:caption},{targetSlug,appendOnly:true});await requestPhotoChoices({...row,content:caption},updated,text=>sendSourceResult(text,linkedBot(row.media?.find(m=>m.kind==='telegram-origin')?.bot||'source'),row,'photo-choice')).catch(()=>{});await patch(row.id,{processing_status:'grouped',processing_error:'Đã bổ sung ảnh vào tin cùng album.',result_url:current.result_url});await import('./customer-sheets.mjs').then(m=>m.autoCustomerSheet()).catch(()=>{});}}}
   if(!album.length){const waiting=(await db('source_inbox',{query:'?id=eq.'+id}))[0];if(waiting&&['published','updated'].includes(waiting.processing_status)&&waiting.result_url){const slug=waiting.result_url.match(/live-\d{10,20}/)?.[0],post=slug?(await db('posts',{query:'?public_data->>slug=eq.'+slug+'&limit=1'}))[0]:null;if(post)await requestPhotoChoices(waiting,post,text=>sendSourceResult(text,linkedBot(waiting.media?.find(m=>m.kind==='telegram-origin')?.bot||'source'),waiting,'photo-choice')).catch(()=>{});}if(waiting&&['received','blocked','failed'].includes(waiting.processing_status))await sendResult(sourceClaimMessage(waiting,config));}
   return;
  }
  if(album.length){
   const captions=[...new Set(album.map(row=>row.content?.trim()).filter(Boolean))];
   source.content=captions.join('\n\n');source.media=album.flatMap(row=>row.media||[]);
  }
  source.content=String(source.content||'');if(!source.content.trim()&&!source.media?.length)throw review('Chưa có nội dung hoặc ảnh để đăng.');
  if(sourceControl(source.content))throw review('Lệnh điều khiển Telegram không phải nội dung BĐS. Không tạo bài đăng.');
  if(isUpdateCommand(source.content)){let targetSlug;const originalId=(source.media||[]).find(m=>m.kind==='source-reference')?.source_id;if(!updateReference(source.content)&&/^[a-f0-9-]{36}$/i.test(originalId||'')&&originalId!==id){let original=(await db('source_inbox',{query:'?id=eq.'+originalId}))[0];if(original&&!isUpdateCommand(original.content)){if(['review','failed','blocked'].includes(original.processing_status))await patch(originalId,{processing_status:'received',processing_error:'',attempts:0,parsed_data:null});await processSource(originalId,{legacyListings});original=(await db('source_inbox',{query:'?id=eq.'+originalId}))[0];targetSlug=original?.result_url?.match(/live-\d{10,20}/)?.[0];if(!targetSlug)throw problem(409,original?.processing_error?'Bài gốc chưa đăng được: '+original.processing_error:'Bài gốc chưa trả kết quả đăng. Nội dung Reply được giữ riêng; chưa tạo bài trùng.');}}const updated=await applySourceUpdate(source,{targetSlug});await patch(id,{processing_status:'updated',processing_error:'',result_url:updated.public_data.href,processed_at:new Date().toISOString()});source.result_url=updated.public_data.href;await sendResult('Đã '+(updated.updateSummary?.mode==='replace'?'thay thế nội dung':updated.updateSummary?.mode==='append'?'bổ sung':'cập nhật')+' '+updated.public_data.code+' — không tạo bài trùng.\nThay đổi: '+(updated.updateSummary?.changed||[]).map(k=>({price:'Giá thuê',pricePerM2:'Đơn giá/m²',priceBasis:'Cách tính giá',size:'Diện tích',floors:'Số tầng',frontage:'Mặt tiền',roadWidth:'Đường rộng',type:'Loại tin',address:'Vị trí',bedrooms:'Phòng ngủ',bathrooms:'WC',description:'Mô tả',media:'Ảnh/video'})[k]).join(', ')+'\n'+updated.public_data.title+'\n'+rentPricingSummary(updated.public_data)+(editCommands(source.content).availability?'\nTrạng thái: '+({paused:'Tạm dừng',rented:'Đã cho thuê',sold:'Đã bán',available:'Còn hàng',awaiting:'Chờ xác nhận'})[editCommands(source.content).availability]:'')+(editCommands(source.content).hot!==undefined?'\nHOT: '+(editCommands(source.content).hot?'Bật':'Tắt'):'')+'\nhttps://nguonchothue.vn'+updated.public_data.href);await requestPhotoChoices(source,updated,sendPhotoQuestion).catch(()=>{});await import('./customers.mjs').then(m=>m.matchNewStock()).then(()=>import('./customer-sheets.mjs')).then(m=>m.autoCustomerSheet()).catch(()=>{});return;}
  // Completion recovery avoids republishing or paying for another image after a response failure.
  const existing=await db('posts',{query:'?source_inbox_id=eq.'+id+'&select=id,public_data'});
  if(existing[0]){await patch(id,{processing_status:'published',processing_error:'',result_url:existing[0].public_data.href,processed_at:new Date().toISOString()});await requestPhotoChoices(source,existing[0],sendPhotoQuestion).catch(()=>{});await sendResult('Tin đã đăng lên website: '+existing[0].public_data.code+'\nhttps://nguonchothue.vn'+existing[0].public_data.href);return}
  await ensureUsdRate(source.content);
  const item=validateExtraction(extractByRules(source.content,{allowIncomplete:true,allowUncertain:true}),source.content,{allowIncomplete:true});
  if(item.type==='Bất động sản khác'&&!item.privateAddress&&item.location==='Liên hệ để biết vị trí'&&item.price==null&&item.size==null)throw review('Chưa nhận diện được thông tin BĐS trong nội dung. Không tạo bài đăng trống.');
  if(!source.content.trim())item.sourceText='telegram-media:'+([...new Set((source.media||[]).map(m=>m.unique_id||m.file_id))].sort().join('|'));
  const duplicateDecision=source.parsed_data?._duplicateDecision;
  const duplicateApproved=duplicateDecision?.state==='approved';
  await patch(id,{parsed_data:{...item,...(source.parsed_data?._automationQuota?{_automationQuota:source.parsed_data._automationQuota}:{}),...(duplicateDecision?{_duplicateDecision:duplicateDecision}:{})}});
  const staticPublic=JSON.parse(await readFile(new URL('../public/listings.json',import.meta.url),'utf8'));
  const privateRows=await legacyListings();
  const staticRows=privateRows.map(row=>({public_data:staticPublic.find(p=>p.slug===row.slug)||row,private_data:{address:row.address}}));
  let match=staticRows.find(row=>sameProperty(item,row));
  for(let offset=0;!match;offset+=500){const rows=await db('posts',{query:'?select=id,public_data,private_data&order=created_at.desc&limit=500&offset='+offset});match=rows.find(row=>sameProperty(item,row));if(rows.length<500)break;}
  if(match&&!duplicateApproved){await requestDuplicateConfirmation(source,item,match,sendResult);return;}
  const key=fingerprint(item);
  const reserved=duplicateApproved?[{source_id:id}]:await db('source_fingerprints',{method:'POST',query:'?on_conflict=fingerprint',body:{fingerprint:key,source_id:id},headers:{Prefer:'resolution=ignore-duplicates,return=representation'}});
  if(!reserved.length){const owners=await db('source_fingerprints',{query:'?fingerprint=eq.'+key});if(owners[0]?.source_id!==id){await requestDuplicateConfirmation(source,item,null,sendResult);return}}
  // Reuse an already stored image on retry. No raw address or original caption is sent to image generation.
  let attached=[],imageWarning='';
  const suppliedPhotos=(source.media||[]).filter(m=>m.kind==='image');
  {
   const photos=[...new Map((source.media||[]).filter(m=>m.kind==='image').map(m=>[m.unique_id||m.file_id,m])).values()];
   if(photos.length>12)throw review('Mỗi bài tối đa 12 ảnh.');
   for(const [index,photo] of photos.entries()){
    const found=await db('assets',{query:'?path=like.telegram/'+id+'-'+index+'.*'});
    attached.push(found[0]?await inspectAsset(found[0],{forcePrivate:privateMediaCommand(source.content),forcePublic:photoInstructions(source.content).visibility==='public'}):await providedImage(photo,id,index,{forcePrivate:privateMediaCommand(source.content),forcePublic:photoInstructions(source.content).visibility==='public'}));
   }
  }
  const generated=attached.some(a=>a.path?.startsWith('automation/')||a.path?.startsWith('editor-ai/telegram/'));const illustration=generated||!attached.length;
  const illustrationText=generated?'Ảnh minh họa được tạo bằng AI, không phải ảnh thực tế của BĐS.':attached.length?'Ảnh do nguồn cung cấp; vui lòng đối chiếu hiện trạng khi xem BĐS.':'Banner minh họa theo danh mục, không phải ảnh chụp thực tế của BĐS.';
  const features=sourceFeatures(source.content);
  const unitFact=item.pricePerM2?'Đơn giá: '+(item.priceFrom?'Từ ':'')+new Intl.NumberFormat('vi-VN').format(item.pricePerM2)+' đồng/m²/tháng'+(item.size&&item.price?'; tổng tiền thuê tính theo '+new Intl.NumberFormat('vi-VN').format(item.size)+' m² là '+(item.priceFrom?'từ ':'')+new Intl.NumberFormat('vi-VN').format(item.price)+' triệu đồng/tháng.':'; tổng tiền thuê chờ bổ sung diện tích.') :'';
  const post=await trustedDraft({text:source.content,item,assetIds:attached.map(a=>a.id)});
  // Unit pricing already appears once in verified facts; do not append duplicate copy.
  post.status='published';post.source_inbox_id=id;post.reviewed_at=new Date().toISOString();post.private_data.sourceText=source.content;post.private_data.automation=true;post.private_data.imageGenerationWarning=imageWarning;post.private_data.telegramMediaKeys=Object.fromEntries([...new Map((source.media||[]).filter(m=>m.kind==='image').map(m=>[m.unique_id||m.file_id,m])).values()].map((m,i)=>[m.unique_id||m.file_id,attached[i]?.id]).filter(([,id])=>id));
  if(item.transferPrice)post.private_data.privateTransferPrice=item.transferPrice;post.public_data.priceFrom=item.priceFrom===true;post.public_data.priceBasis=item.priceBasis;post.public_data.pricePerM2=item.pricePerM2;post.public_data.facts=[...new Set([...dimensionFacts(post.public_data),...(unitFact?[unitFact]:[]),...(item.floorAreas||[]).map(f=>'Tầng '+f.floor+': '+f.size+' m².'),...item.details,...features])];if(transactionType(item)==='sale')post.public_data.facts=post.public_data.facts.map(saleCopy);post.public_data.isIllustration=illustration;post.public_data.illustrationKind=generated?'ai':attached.length?'source':'banner';post.public_data.imageAlt=(generated?'Ảnh minh họa bằng AI cho ':attached.length?'Ảnh do nguồn cung cấp: ':'Banner minh họa website: ')+item.type;post.public_data.publishedDate=new Date().toISOString().slice(0,10);post.public_data.notes=[...post.public_data.notes,illustrationText,'Thông tin theo nguồn cung cấp; cần xác nhận tình trạng còn trống.'];
  if(generated){post.public_data.media=post.public_data.media.map(m=>({...m,isIllustration:true}));post.public_data.shareText+='\nẢnh minh họa được tạo bằng AI, không phải ảnh thực tế của BĐS.';}
  const saved=await db('posts',{method:'POST',query:'?on_conflict=source_inbox_id',body:post,headers:{Prefer:'resolution=ignore-duplicates,return=representation'}});
  let final=saved[0]||(await db('posts',{query:'?source_inbox_id=eq.'+id}))[0];if(!final)throw problem(502,'Chưa xác nhận tin đã được lưu.');
  final=(await canonicalizeSubset([final]))[0];await db('posts',{method:'PATCH',query:'?id=eq.'+final.id,body:{public_data:final.public_data}});
  await patch(id,{processing_status:'published',processing_error:'',result_url:final.public_data.href,processed_at:new Date().toISOString()});source.result_url=final.public_data.href;
  await sendResult('Đã tự đăng '+final.public_data.code+'\n'+final.public_data.title+'\n'+(transactionType(final.public_data)==='sale'?'Giá bán: '+salePrice(final.public_data.price):rentPricingSummary(final.public_data))+'\n'+(generated?'kèm ảnh minh họa AI':attached.length?'kèm ảnh anh gửi':'với banner minh họa website')+': https://nguonchothue.vn'+final.public_data.href+(imageWarning?'\nẢnh AI chưa hoàn tất: '+imageWarning:''));
  await requestPhotoChoices(source,final,sendPhotoQuestion).catch(()=>{});
  await import('./customers.mjs').then(m=>m.matchNewStock()).then(()=>import('./customer-sheets.mjs')).then(m=>m.autoCustomerSheet()).catch(()=>{});
 }catch(error){
  if(!source)return;const state=error.status===422?'review':error.status===503?'blocked':'failed';
  const message=error.status?error.message:'Xử lý bị gián đoạn. Nguồn đã lưu; anh có thể thử lại trong quản trị.';
  await patch(id,{processing_status:state,processing_error:message}).catch(()=>{});
  try{if(await requestReviewChoice(source,message,sendResult))return;}catch{}
  await sendResult('Nguồn chưa được tự đăng: '+message+' Nội dung được giữ riêng; anh gửi lại bản đã bổ sung để xử lý.');
 }finally{
  if(source&&album.length)for(const row of album)if(row.id!==id)await patch(row.id,{processing_status:'grouped',processing_error:'Ảnh thuộc album đã ghép với nguồn '+id,...(source.result_url?{result_url:source.result_url}:{}),processed_at:new Date().toISOString()}).catch(()=>{});
 }
}

// Editing existing text/status does not consume the new-post/AI daily budget.
async function claimEditJob(id){
 const job=(await db('source_inbox',{query:'?id=eq.'+id}))[0];
 if(!job||!['received','failed','blocked'].includes(job.processing_status)||(job.attempts||0)>=3)return [];
 return db('source_inbox',{method:'PATCH',query:'?id=eq.'+id+'&processing_status=eq.'+job.processing_status+'&attempts=eq.'+(job.attempts||0),body:{processing_status:'processing',processing_error:'',processing_started_at:new Date().toISOString(),attempts:(job.attempts||0)+1}});
}
