(() => {
  const salePrice=value=>Number(value)>0?new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3}).format(value>=1000?value/1000:value)+(value>=1000?' tỷ đồng':' triệu đồng'):'Giá liên hệ';
  const isSale=post=>post?.transactionType?post.transactionType==='sale':post?.transaction==='sale'||post?.isSale===true;
  const isDual=p=>p?.transactionType==='both'||p?.transactionOrigin==='both';
  const supportsTransaction=(p,kind)=>isDual(p)||(isSale(p)?'sale':'rent')===kind;
  const viewHref=(p,kind)=>{const u=new URL(p.href||'/tin?slug='+p.slug,'https://nguonchothue.vn');if(kind==='sale')u.searchParams.set('transaction','sale');else u.searchParams.delete('transaction');return u.pathname+u.search+u.hash;};
  // Project public copy without modifying the shared source or private record.
  const copyParts=value=>String(value||'').split(/\r?\n|[;；]|,\s*(?=(?:[Gg]iá\s*(?:thuê|bán))\s*[:：])|\s+[·|]\s+|(?<=[.!?])\s+(?=[\p{Lu}])/u).map(s=>s.trim()).filter(Boolean);
  function transactionCopy(p,kind){
    const source=p.transactionCopySource||{title:p.title,description:p.description,facts:p.facts,notes:p.notes,imageAlt:p.imageAlt};
    if(p.adminAuthoredCopy===true)return {transactionCopySource:source,title:source.title,description:source.description,facts:source.facts,notes:source.notes,imageAlt:source.imageAlt};
    const sale=kind==='sale',label=sale?'Bán':'Cho thuê';
    const normalize=value=>String(value||'').replace(/(?:cho\s+thuê\s*(?:và|hoặc|\/|&)\s*(?:mua\s*\/\s*)?bán|bán\s*(?:và|hoặc|\/|&)\s*(?:cho\s+)?thuê)/giu,label);
    const opposite=sale?/(?:cho\s+thuê|giá\s+thuê|tiền\s+thuê|khách\s+thuê|người\s+thuê|hợp\s+đồng\s+thuê|thời\s+hạn\s+thuê|thuê|đặt\s+cọc|thanh\s+toán\s+\d+\s+tháng|\/\s*tháng)/iu:/(?:giá\s+bán|mua\s*bán|bán|khách\s+mua|người\s+mua|sang\s+tên|chuyển\s+quyền)/iu;
    const clean=value=>copyParts(value).map(normalize).filter(line=>!opposite.test(line)&&!/(?:giá\s*(?:thuê|bán)?\s*[:：]|\d[\d.,]*\s*(?:triệu|tr(?:iệu)?|tỷ|tỉ|đồng|vnd|vnđ)\b|\d[\d.,]*\s*đ\s*\/)/iu.test(line)).join('\n');
    // Build the heading from verified public fields, keeping prices in their own field.
    const category=String(p.type||'bất động sản').replace(/đất cho thuê/giu,'đất').toLocaleLowerCase('vi');
    const title=label+' '+category+(Number(p.size)>0?' '+sizeText(p.size)+(p.areaPerFloor?'/sàn':''):'')+(p.address||p.area?' — '+(p.address||p.area):'');
    const price=sale?p.salePrice:(p.rentalPrice??p.price),from=sale?p.salePriceFrom:(p.rentalPriceFrom??p.priceFrom);
    const facts=[...new Set((source.facts||[]).flatMap(value=>copyParts(clean(value))))];
    const description=[clean(source.description),sale?'Giá bán: '+priceText(price,from,{transactionType:'sale'})+'.':'Giá thuê: '+priceText(price,from,{transactionType:'rent'})+'.'].filter(Boolean).join('\n\n');
    return {transactionCopySource:source,title,description,facts,notes:(source.notes||[]).map(clean).filter(Boolean),imageAlt:clean(source.imageAlt)||title};
  }
  const transactionView=(p,kind)=>{
    if(!isDual(p))return p;
    const copy=transactionCopy(p,kind);
    return kind==='sale'?{...p,...copy,transactionOrigin:'both',transactionType:'sale',pricePeriod:'one_time',rentalPriceOptions:p.rentalPriceOptions??p.priceOptions,priceOptions:undefined,href:viewHref(p,kind),rentalPriceFrom:(p.rentalPriceFrom??p.priceFrom)===true,rentalPricePerM2:p.rentalPricePerM2??p.pricePerM2,rentalPrice:p.rentalPrice??p.price,price:p.salePrice,pricePerM2:p.salePricePerM2||null,priceFrom:p.salePriceFrom===true,isTransfer:false,transferPrice:null,transferNegotiable:false}:{...p,...copy,transactionOrigin:'both',transactionType:'rent',pricePeriod:'monthly',href:viewHref(p,kind),rentalPrice:p.rentalPrice??p.price,price:p.rentalPrice??p.price,priceFrom:(p.rentalPriceFrom??p.priceFrom)===true,pricePerM2:p.rentalPricePerM2??p.pricePerM2,priceOptions:p.rentalPriceOptions??p.priceOptions};
  };
  const priceText=(value,from=false,post={})=>isSale(post)?(Number(value)>0&&from?'Từ ':'')+salePrice(value):Number(value)>0?(from?'Từ ':'')+new Intl.NumberFormat('vi-VN').format(value)+' triệu đồng/tháng':'Giá liên hệ';
  const sizeText=value=>Number(value)>0?new Intl.NumberFormat('vi-VN').format(value)+' m²':'Diện tích đang cập nhật';
  const transferText=post=>'Giá chuyển nhượng: '+(Number(post.transferPrice)>0?new Intl.NumberFormat('vi-VN').format(post.transferPrice)+' triệu đồng':'Liên hệ')+(post.transferNegotiable?' — Có thể thương lượng':'');
  const files = new Map(), albums = new Map();
  const readyFiles = new Map();
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const url = listing => new URL(listing.href||'/bds/'+listing.slug,'https://nguonchothue.vn').href;
  function publicLines(value){let internal=false;return String(value||'').split(/\r?\n/).filter(line=>{const folded=line.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();if(/(?:luu y|ghi chu|thong tin)\s+noi bo|(?:phan|muc)\s+(?:rieng tu|noi bo)|danh rieng cho.*moi gioi/.test(folded))internal=true;return !internal&&!/\bdu kien\b.*\bchot\b|\bchot\b.*\b(?:khoang|tam|tu)\b|\b(?:muc|chu|thuong luong|co the)\b.*\bchot\b|(?:gia|thong tin)\s+bao khach|\bbao khach\b|phi chenh|gia chu(?:\s+chao)?\b/.test(folded)}).join('\n')}
  const publicCaption = value => publicLines(value).replace(/(^|[^\p{L}\p{N}_])(?:(?:hoa\s*hồng|hoa\s*hong|phí\s*môi\s*giới|phi\s*moi\s*gioi)\s*[:：=]\s*[^\n]*|(?:hoa\s*hồng|hoa\s*hong|hh)\s*[:：=]?\s*(?=\d|thỏa\s*thuận|thoa\s*thuan|thương\s*lượng|thuong\s*luong)[^\n]*|h\s*\d+(?:[.,]\d+)?\s*%[^\n]*)/gimu,'$1').replace(/\s+#\s*(?=\n|$)/g,'').replace(/\n{3,}/g,'\n\n').trim();
  const captionFold=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  // Same comparison is used by the server composer and the detail views.
  function detailKey(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase()
    .replace(/(\d)[.,](\d)/g,'$1d$2').replace(/m\s*[²2]/g,'m2').replace(/(\d)\s*(m2|m|trieu|ty)(?![a-z])/g,'$1 $2')
    .replace(/\btrieu dong\b/g,'trieu').replace(/\b(?:cong trinh ve sinh|nha ve sinh)\b/g,'wc').replace(/\b(?:dt|dien tich tung tang)\s*[:：]?/g,'')
    .replace(/[^a-z0-9]+/g,' ').replace(/\bkinh doanh cac mo hinh sach\b|\bcac mo hinh kinh doanh sach\b/g,'mo hinh sach').trim();}
  const technicalDetail=value=>/dien tich chinh hien thi/.test(detailKey(value));
  function detailCovered(detail,text){
    const key=detailKey(detail);if(!key)return true;
    const parts=copyParts(text).map(detailKey),all=' '+parts.join(' ')+' ';
    if(parts.some(p=>p===key||p==='co '+key||'co '+p===key))return true;
    if(!/^(?:khong|chua) /.test(key)&&parts.some(p=>! /^(?:khong|chua) /.test(p)&&(' '+p+' ').includes(' '+key+' ')))return true;
    const price=key.match(/^gia (?:thue|ban) (.+)$/);if(price&&all.includes(' gia '+price[1]+' '))return true;
    if(/^co mai che/.test(key)&&parts.some(p=>!/^(?:khong|chua) /.test(p)&&/mai che/.test(p)))return true;
    const floors=key.match(/^so tang (\d+)$/);if(floors&&all.includes(' '+floors[1]+' tang '))return true;
    if(/mo hinh sach/.test(key)&&/^(?:uu tien|phu hop)/.test(key)&&all.includes(' mo hinh sach '))return true;
    return false;
  }
  function detailFacts(post){
    const out=[];for(const raw of post.facts||[])for(const line of copyParts(raw)){
      if(technicalDetail(line)||detailCovered(line,[post.description,...out].join('\n')))continue;out.push(line);
    }return out;
  }
  const captionNumber=value=>{let raw=String(value).replace(/\s/g,'');if(raw.includes('.')&&raw.includes(',')){const decimal=raw.lastIndexOf('.')>raw.lastIndexOf(',')?'.':',';raw=raw.replace(decimal==='.'?/,/g:/\./g,'').replace(decimal,'.');}else{const parts=raw.split(/[.,]/);if(parts.length>1)raw=parts.slice(1).every(p=>p.length===3)?parts.join(''):parts.length===2?parts.join('.'):raw;}const n=Number(raw);return Number.isFinite(n)?n:raw;};
  function captionFactKeys(value,listing){
    const s=String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/m\s*(?:²|\^\s*2)/g,'m2');
    if(/\b(?:khong|chua)\b/.test(s))return [];
    const keys=[],n='(\\d+(?:[.,]\\d+)*)',floor=s.match(/^(?:tang|t)\s*(\d+)\s*[:=]/)?.[1]||'main';
    for(const m of s.matchAll(new RegExp(n+'\\s*m2\\b','g')))keys.push('area:'+floor+':'+captionNumber(m[1]));
    for(const m of s.matchAll(new RegExp('(?:mat tien|\\bmt|chieu ngang)\\s*[:=]?\\s*'+n+'(?:\\s*[-–—]\\s*'+n+')?\\s*m\\b','g')))keys.push('frontage:'+Math.max(captionNumber(m[1]),captionNumber(m[2]||m[1])));
    for(const m of s.matchAll(new RegExp(n+'\\s*(trieu(?:\\s+dong)?|tr\\b|ty\\b|dong\\b|vnd\\b)(?:\\s*\\/\\s*(thang|th)\\b)?','g'))){const before=s.slice(0,m.index),rent=m[3]||/(?:gia thue|tien thue|thue)\s*[:=]?\s*$/.test(before),sale=/gia ban\s*[:=]?\s*$/.test(before)||isSale(listing)||listing.transactionType==='both';if(rent||sale)keys.push((rent?'rent:':'sale:')+floor+':'+captionNumber(m[1])*(m[2]==='ty'?1000:/^(?:dong|vnd)$/.test(m[2])?.000001:1));}
    return keys;
  }
  const captionLineKey=value=>detailKey(value).replace(/^co /,'').replace(/\bve sinh\b/g,'wc').replace(/\bdien 3 pha\b/g,'dien ba pha').replace(/\bt(\d+)\b/g,'tang $1');
  function authoredCaption(listing){
    const title=publicCaption(listing.title)||'Thông tin BĐS',address=String(listing.address||'').trim();
    const price=listing.transactionType==='both'?'Giá thuê: '+priceText(listing.rentalPrice??listing.price,listing.rentalPriceFrom??listing.priceFrom,{})+' · Giá bán: '+salePrice(listing.salePrice):isSale(listing)?'Giá bán: '+priceText(listing.price,listing.priceFrom,listing):'Giá thuê: '+priceText(listing.price,listing.priceFrom,listing);
    const intro=[title,listing.code?'Mã tin: '+listing.code:'',address&&!/liên hệ.*vị trí/iu.test(address)&&!captionFold(title).includes(captionFold(address))?'Khu vực: '+address:'',Number(listing.size)>0?'Diện tích: '+sizeText(listing.size)+(listing.areaPerFloor?'/sàn':''):'',Number(listing.frontage)>0?'Mặt tiền: '+listing.frontage+' m':'',price];
    const body=publicCaption(listing.description||'').split(/\n+/).flatMap(copyParts).flatMap(s=>s.split(/,\s*(?=(?:mặt tiền|diện tích|giá thuê|giá bán|có|container|vệ sinh|điện|phù hợp|không|mặt bằng)\b)/iu)).concat((listing.facts||[]).flatMap(copyParts));
    const out=[],facts=new Set(),seen=new Set();
    for(const [i,raw]of [...intro,...body].entries()){
      const line=String(raw||'').replace(/<[^>]*>/g,'').replace(/https?:\/\/\S+|www\.\S+/gi,'').replace(/^[•●▪✓✅📍📐💰\s-]+/u,'').trim(),key=captionLineKey(line),folded=captionFold(line);
      if(!line||!key||/^(?:lien he|hotline|vui long truy cap|xem chi tiet|anh minh hoa|banner minh hoa|ma tin\s*$)/.test(folded)||/^(?:vi tri|dia chi|khu vuc|uu the(?: vi tri)?|phu hop da dang mo hinh khai thac)$/.test(folded))continue;
      if(/^(?:nguồn|nguon)\s*[:=]/iu.test(line)||/(?:gia\s+(?:sang nhuong|chuyen nhuong|nhuong|trao doi|thuong luong|chot|chu)|phuong an gia|hoa hong|phi moi gioi|chu nha|doi tac|nguon\s*:)/.test(folded))continue;
      const metrics=captionFactKeys(line,listing),metricLine=/^(?:dien tich|dt\b|mat tien|mt\b|chieu ngang|gia thue|tien thue|gia ban|thue\s*\d|ban\s*\d|tang\s*\d|t\d|\d[\d.,]*\s*m)/.test(folded)&&!folded.replace(/\d+(?:[.,]\d+)*/g,' ').replace(/\b(?:dien tich|tung tang|mat tien|chieu ngang|gia thue|gia ban|tien thue|trieu dong|trieu|dong|thang|m2|mt|dt|m|ty|tr|vnd|tang|san|su dung|tu|la|rong|tong|ban|thue)\b/g,'').replace(/[\d\s]/g,'');
      if(metrics.length&&metricLine&&metrics.every(k=>facts.has(k)))continue;
      if(seen.has(key))continue;
      // Preserve distinct floor areas, values and negations; exact prose duplicates collapse.
      if(i>=intro.length&&!metrics.length&&out.some(s=>captionLineKey(s)===key))continue;
      out.push(line);seen.add(key);for(const k of metrics)facts.add(k);
    }
    const heading=out.shift()||title,details=out.filter(line=>!/^Mã tin:/u.test(line));
    const summary=[],features=[];for(const line of details)(/^(?:Khu vực|Diện tích|Mặt tiền|Giá thuê|Giá bán):/u.test(line)?summary:features).push(line.replace(/^(?:Khu vực|Diện tích):\s*/u,''));
    return [[heading,...summary].join(' · '),features.map(line=>'• '+line).join('\n'),listing.isIllustration?'Ảnh minh họa tham khảo.':'','Liên hệ: 0906 215 365 (Call/Zalo)'].filter(Boolean).join('\n\n');
  }
  function compactCaption(listing){
    if(listing.adminAuthoredCopy===true)return authoredCaption(listing);

    const address=String(listing.address||listing.area||'').trim();
    const heading=listing.type?(listing.transactionType==='both'?'Cho thuê / Bán ':isSale(listing)?'Bán ':listing.isTransfer?'Sang nhượng ':'Cho thuê ')+String(isSale(listing)&&listing.type==='Đất cho thuê'?'Đất':listing.type).toLocaleLowerCase('vi')+(address?' — '+address:''):publicCaption(listing.title)||'Bất động sản cho thuê';
    const dimensions=[Number(listing.size)>0?sizeText(listing.size)+(listing.areaPerFloor?'/sàn':''):'',Number(listing.floors)>0?listing.floors+' tầng':'',listing.bedrooms!=null?'Phòng ngủ: '+listing.bedrooms+'.':'',listing.bathrooms!=null?'Phòng WC: '+listing.bathrooms+'.':'',Number(listing.frontage)>=3.5?'MT '+String(listing.frontage).replace('.',',')+' m':'',listing.transactionType==='both'?'Thuê: '+priceText(listing.rentalPrice??listing.price,listing.rentalPriceFrom??listing.priceFrom,{})+' · Bán: '+salePrice(listing.salePrice):priceText(listing.price,listing.priceFrom,listing)].filter(Boolean).join(' · ');
    const selected=[],seen=new Set();
    const candidates=publicCaption(listing.description||'').split(/\n+/).concat(listing.facts||[]);
    for(const raw of candidates){
      const line=publicCaption(raw).replace(/^[•●▪✓✅📍📐💰\s]+/u,'').replace(/(?:theo thông tin nguồn cung cấp|theo nguồn cung cấp)\s*[:：]?/giu,'').replace(/\s+([.,])/g,'$1').trim(),folded=captionFold(line);
      if(!line||line.length>200||selected.length>=4)continue;
      if(/^(?:cho thue|sang nhuong|chuyen nhuong|dien tich|gia thue|gia ban|gia lien he|mat tien|so tang|phong ngu|phong wc|ket cau su dung|vi tri|dia chi|khu vuc|lien he|hotline|ma tin|anh minh hoa|banner minh hoa|thong tin theo nguon|voi quy mo|khach co the|anh chi quan tam|hen xem|mo hinh cu the|so nguoi su dung)/.test(folded))continue;
      if(/(?:hoa hong|phi moi gioi|nguon|chu nha|doi tac|gia chot|gia chu|thuong luong|dang kinh doanh|gia sang nhuong)/.test(folded))continue;
      if(!folded||seen.has(folded)||selected.some(s=>captionFold(s).includes(folded)||folded.includes(captionFold(s))))continue;
      seen.add(folded);selected.push(line.replace(/[;；]+$/u,''));
    }
    return [[heading,dimensions].filter(Boolean).join(' · '),selected.map(s=>'• '+s).join('\n'),listing.isIllustration?'Ảnh minh họa tham khảo.':'','Liên hệ: 0906 215 365 (Call/Zalo)'].filter(Boolean).join('\n\n');
  }
  const text = listing => compactCaption(listing)+'\nXem chi tiết: '+url(listing);
  if(typeof module!=='undefined'&&module.exports){module.exports={detailKey,detailCovered,detailFacts,technicalDetail,compactCaption,text,publicCaption,priceText,isSale,isDual,supportsTransaction,transactionView};return;}

  function status(element, message) {
    const target = element?.closest('.sharing-tools')?.querySelector('.share-status') || document.querySelector('#share-status');
    if (target) target.textContent = message;
  }
  async function copy(listing, element) {
    try {
      await navigator.clipboard.writeText(text(listing));
      status(element, 'Đã sao chép bài đăng và liên kết. Anh/chị có thể dán để chia sẻ.');
      return true;
    } catch {
      const field = document.createElement('textarea');
      field.value = text(listing); field.style.position = 'fixed'; field.style.opacity = '0'; document.body.append(field); field.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch {} field.remove();
      status(element, ok ? 'Đã sao chép bài đăng.' : 'Chưa sao chép được. Anh/chị chọn nội dung trong mục Bài đăng để chia sẻ.');
      return ok;
    }
  }
  async function copyLink(listing,element){
    const preview=new URL(url(listing));if(String(listing.slug||'').startsWith('live-'))preview.searchParams.set('share','2-'+String(listing.contentRevision||'initial'));
    const link=preview.href;let ok=false;
    try{await navigator.clipboard.writeText(link);ok=true;}catch{
      const field=document.createElement('textarea');field.value=link;field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();try{ok=document.execCommand('copy');}catch{}field.remove();
    }
    if(ok){status(element,'Đã sao chép liên kết bài viết.');const label=element.dataset.linkCopyLabel||element.textContent;element.dataset.linkCopyLabel=label;element.textContent='Đã chép liên kết';element.setAttribute('aria-live','polite');setTimeout(()=>{if(element.isConnected)element.textContent=label;},1800);}
    else{const host=element.closest('.sharing-tools,.card-share')||element.parentElement;host.querySelector('.share-link-fallback')?.remove();const box=document.createElement('label');box.className='share-link-fallback';box.textContent='Chọn và sao chép liên kết:';const input=document.createElement('input');input.type='text';input.readOnly=true;input.value=link;input.setAttribute('aria-label','Liên kết bài viết');box.append(input);host.append(box);input.focus();input.select();status(element,'Trình duyệt chưa cho sao chép tự động. Anh/chị có thể sao chép liên kết trong ô vừa hiện.');}
    return ok;
  }
  async function publicImageSources(listing){
    if(!String(listing.slug||'').startsWith('live-'))return imageSources(listing);
    const r=await fetch('/api/files?action=public-media&slug='+encodeURIComponent(listing.slug),{cache:'no-store'});if(!r.ok)throw Error('Chưa kiểm tra được ảnh công khai.');const data=await r.json();return data.media.length?data.media.map(m=>'/api/files?action=media&public=1&id='+encodeURIComponent(m.id)+'&slug='+encodeURIComponent(listing.slug)):[(listing.image&&listing.image.startsWith('/api/files?action=illustration&')&&new URL(listing.image,'https://nguonchothue.vn').searchParams.get('slug')===listing.slug)?listing.image:'/api/files?action=illustration&slug='+encodeURIComponent(listing.slug)];
  }
  async function prepare(listing){try{const sources=await publicImageSources(listing),r=await fetch(sources[0]);if(!r.ok)return null;const blob=await r.blob();return new File([blob],listing.code+'.jpg',{type:blob.type||'image/jpeg'});}catch{return null;}}
  function imageSources(listing){
    const media=(listing.media||[]).filter(m=>m.kind==='image'&&(!m.visibility||m.visibility==='public'));
    return media.length?media.slice(0,12).map(m=>'/api/files?action=media&public=1&id='+encodeURIComponent(m.id)+'&slug='+encodeURIComponent(listing.slug)):[listing.shareImage||listing.image];
  }
  function prepareAll(listing){
    albums.set(listing.id,(async()=>{const sources=await publicImageSources(listing),results=await Promise.all(sources.map(async(src,i)=>{try{const response=await fetch(src);if(!response.ok)throw Error('image');const blob=await response.blob();if(!/^image\/(?:jpeg|png|webp)$/.test(blob.type))throw Error('image');return new File([blob],`${listing.code.replace(/[^A-Z0-9-]/gi,'-')}-${i+1}.${blob.type==='image/png'?'png':blob.type==='image/webp'?'webp':'jpg'}`,{type:blob.type})}catch{return null}}));const prepared=results.filter(Boolean);readyFiles.delete(listing.id);readyFiles.set(listing.id,prepared);while(readyFiles.size>3){const oldest=readyFiles.keys().next().value;readyFiles.delete(oldest);albums.delete(oldest);files.delete(oldest)}return prepared})());
    return albums.get(listing.id);
  }
  function canShareFiles(prepared){try{return !!prepared.length&&!!navigator.canShare?.({files:prepared})}catch{return false}}
  async function nativeShare(listing,element,prepared){
    const payload={title:publicCaption(listing.title),text:text(listing)};
    if(canShareFiles(prepared))payload.files=prepared;else {payload.text=compactCaption(listing);payload.url=url(listing);}
    try{await navigator.share(payload);status(element,'Đã gửi yêu cầu chia sẻ. Chọn Facebook/Zalo, nơi đăng và xác nhận trong ứng dụng. Nếu ứng dụng không nhận phần chữ, dán bài đã sao chép.');return true}
    catch(error){if(error.name!=='AbortError')status(element,'Chưa chia sẻ được trực tiếp. Anh/chị dùng bảng sao chép bài và ảnh.');return false}
  }
  async function share(listing,element){
    const promise=prepareAll(listing);
    if(navigator.share){const prepared=await promise;if(navigator.userActivation?.isActive!==false&&await nativeShare(listing,element,prepared))return true}
    return composer(listing,element,'');
  }
  async function png(file){if(file.type==='image/png')return file;const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);bitmap.close();return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Không tạo được ảnh PNG.')),'image/png'))}
  // Standard ZIP (stored entries) built locally; photos and caption never leave the browser.
  function photoBundle(listing,selected){
    const encoder=new TextEncoder(),table=new Uint32Array(256);
    for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;table[n]=c>>>0}
    const crc=bytes=>{let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0};
    return (async()=>{const chunks=[],directory=[];let offset=0;
      const entries=[{name:'BAI-DANG-VA-LINK.txt',blob:new Blob([text(listing)],{type:'text/plain;charset=utf-8'})},...selected.map((file,i)=>({name:`anh-${i+1}.${file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg'}`,blob:file}))];
      for(const entry of entries){const bytes=new Uint8Array(await entry.blob.arrayBuffer()),name=encoder.encode(entry.name),checksum=crc(bytes),local=new Uint8Array(30+name.length),v=new DataView(local.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,0x21,true);v.setUint32(14,checksum,true);v.setUint32(18,bytes.length,true);v.setUint32(22,bytes.length,true);v.setUint16(26,name.length,true);local.set(name,30);
        const central=new Uint8Array(46+name.length),d=new DataView(central.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint16(14,0x21,true);d.setUint32(16,checksum,true);d.setUint32(20,bytes.length,true);d.setUint32(24,bytes.length,true);d.setUint16(28,name.length,true);d.setUint32(42,offset,true);central.set(name,46);chunks.push(local,bytes);directory.push(central);offset+=local.length+bytes.length;
      }
      const size=directory.reduce((n,b)=>n+b.length,0),end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true);return new Blob([...chunks,...directory,end],{type:'application/zip'});
    })();
  }
  const shareQueue=new Map(),destinationProgress=new Map();let previousSelection=new Set(),shareSession=0;
  window.addEventListener('admin-session',()=>{shareSession++;shareQueue.clear();destinationProgress.clear();previousSelection.clear();const dialog=document.querySelector('#share-composer');dialog?.close();dialog?.remove()});
  function mountDestinations(dialog,listing,element,initialPlatform){
    const session=shareSession,root=document.createElement('section');root.className='share-destinations';root.hidden=true;dialog.querySelector('.share-steps').after(root);
    const alive=()=>dialog.isConnected&&dialog.open&&session===shareSession;
    let items=[],revision=null,platform=initialPlatform||'',saving=false,publicPosts=[];const pendingPostIDs=new Set();
    const key=String(listing.id);if(!destinationProgress.has(key))destinationProgress.set(key,{selected:new Set(previousSelection),opened:new Set(),done:new Set(),links:new Map()});const progress=destinationProgress.get(key);
    const builtins=[{id:'facebook-profile',platform:'facebook',name:'Trang cá nhân Facebook',url:'https://www.facebook.com/me/',builtin:true},{id:'zalo-diary',platform:'zalo',name:'Zalo — chọn Nhật ký trong ứng dụng',url:'https://chat.zalo.me/',builtin:true}];
    const say=text=>{if(alive())root.querySelector('[data-target-message]').textContent=text};
    const all=()=>[...items,...builtins],visible=()=>all().filter(t=>!platform||t.platform===platform),chosen=()=>visible().filter(t=>progress.selected.has(t.id));
    root.innerHTML=`<h3>Chọn nơi chia sẻ</h3><p class="sample-note">Tích chọn nhiều nhóm rồi mở theo lượt. Dán bài, chọn ảnh và bấm Đăng trong từng nhóm. Chỉ anh đánh dấu đã đăng; website không tự đăng thay anh.</p><label>Nền tảng<select data-target-platform><option value="facebook">Facebook</option><option value="zalo">Zalo</option><option value="">Cả hai</option></select></label><div class="share-target-options"></div><div class="share-buttons"><button type="button" data-target-select-all>Chọn tất cả đang hiện</button><button type="button" data-target-clear>Bỏ chọn</button><button type="button" data-target-copy>Sao chép bài & link</button><button type="button" data-target-bundle>Tải bộ ảnh & bài</button><button type="button" data-target-open-all>Mở các nhóm đã chọn</button><button type="button" data-target-next>Mở nhóm tiếp theo</button></div><p data-target-progress></p><p data-target-message role="status"></p><details class="share-target-manager"><summary>Thêm / sửa danh sách nhóm của anh</summary><p class="sample-note">Danh sách lưu riêng cho quản trị. Anh có thể bổ sung link sau.</p><form data-target-form><input name="targetId" type="hidden"><label>Tên nhóm<input name="targetName" maxlength="100" required></label><label>Nền tảng<select name="targetPlatform"><option value="facebook">Facebook</option><option value="zalo">Zalo</option></select></label><label>Link nhóm<input name="targetURL" type="url" maxlength="500" placeholder="https://www.facebook.com/groups/… hoặc https://zalo.me/g/…" required></label><div class="share-buttons"><button type="submit">Lưu nhóm</button><button type="button" data-target-cancel>Bỏ sửa</button><button type="button" data-target-reload>Tải lại danh sách</button></div></form><div data-target-management></div><details><summary>Dán nhiều link nhóm một lần</summary><label>Mỗi dòng: Tên nhóm | Link nhóm<textarea data-target-bulk rows="4" placeholder="Nhóm thuê mặt bằng | https://www.facebook.com/groups/…"></textarea></label><button type="button" data-target-import>Thêm các dòng vào danh sách</button></details></details><details class="share-post-queue"><summary>Hàng chờ chia sẻ nhiều bài</summary><p class="sample-note">Hàng chờ giữ trong phiên trang này. Mỗi lượt mở một bài với bộ ảnh riêng; không gộp nội dung nhiều BĐS vào cùng một bài.</p><div class="share-buttons"><button type="button" data-queue-current>Thêm bài đang xem</button><button type="button" data-queue-next>Bài tiếp theo</button><button type="button" data-queue-text>Tải nội dung hàng chờ</button></div><ol data-queue-list></ol><label>Tìm bài đã đăng<input data-queue-search type="search" placeholder="Mã hoặc tiêu đề"></label><div data-queue-picker>Đang tải danh sách bài…</div><button type="button" data-queue-add>Thêm các bài đã tích</button></details>`;
    const form=root.querySelector('[data-target-form]');root.querySelector('[data-target-platform]').value=platform;
    function render(){if(!alive())return;const rows=visible();for(const t of rows){const previous=progress.links.get(t.id);if(previous&&previous!==t.url){progress.selected.delete(t.id);progress.opened.delete(t.id);progress.done.delete(t.id);previousSelection.delete(t.id)}progress.links.set(t.id,t.url)}root.querySelector('.share-target-options').innerHTML=rows.map(t=>`<article class="share-target-row"><label><input type="checkbox" data-target-check="${t.id}" ${progress.selected.has(t.id)?'checked':''}><span><strong>${escape(t.name)}</strong><small>${t.builtin?(t.platform==='zalo'?'Dùng Chia sẻ bài & ảnh trên điện thoại, chọn Nhật ký nếu ứng dụng hỗ trợ.':'Mở trang của anh rồi tạo bài đăng.'):escape(t.url)}</small></span></label><div><a href="${escape(t.url)}" target="_blank" rel="noopener noreferrer" data-target-link="${t.id}">Mở ${t.builtin?'trang':'nhóm'}</a>${t.builtin&&navigator.share?'<button type="button" data-target-native>Chia sẻ qua ứng dụng</button>':''}<span class="share-target-state">${progress.done.has(t.id)?'Anh đã đánh dấu đăng':progress.opened.has(t.id)?'Đã yêu cầu mở; chưa xác nhận đăng':'Chưa mở'}</span><label class="share-target-done"><input type="checkbox" data-target-done="${t.id}" ${progress.done.has(t.id)?'checked':''}> Tôi đã đăng</label></div></article>`).join('');
      const selected=chosen();root.querySelector('[data-target-progress]').textContent='Đã chọn '+selected.length+' nơi · Đã yêu cầu mở '+selected.filter(t=>progress.opened.has(t.id)).length+' · Anh đánh dấu đã đăng '+selected.filter(t=>progress.done.has(t.id)).length;
      root.querySelector('[data-target-open-all]').disabled=!selected.length;root.querySelector('[data-target-next]').disabled=!selected.some(t=>!progress.opened.has(t.id)&&!progress.done.has(t.id));
      root.querySelector('[data-target-management]').innerHTML=items.length?items.map(t=>`<div class="share-target-edit-row"><span>${escape(t.name)} · ${t.platform==='facebook'?'Facebook':'Zalo'}</span><button type="button" data-target-edit="${t.id}">Sửa</button><button type="button" data-target-remove="${t.id}">Bỏ nhóm</button></div>`).join(''):'<p>Chưa có nhóm nào. Thêm link ở trên hoặc dán nhiều dòng.</p>';
    }
    async function load(){try{const response=await fetch('/api/workspace?view=share-destinations',{cache:'no-store'});if(!alive())return;if(response.status===401||response.status===403){root.remove();return}const data=await response.json();if(!response.ok)throw Error(data.error||'Chưa tải được nhóm.');items=data.items;revision=data.revision;root.hidden=false;render();say('Danh sách nhóm chỉ hiển thị với quản trị viên.')}catch(error){if(alive()){root.hidden=false;say(error.message)}}}
    async function save(next){if(saving)return false;saving=true;form.querySelector('button[type=submit]').disabled=true;try{const response=await fetch('/api/workspace',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'share-destinations-save',revision,items:next})}),data=await response.json();if(!alive())return false;if(!response.ok)throw Error(data.error||'Chưa lưu được danh sách.');items=data.items;revision=data.revision;render();say('Đã lưu danh sách nhóm riêng của anh.');return true}catch(error){say(error.message);return false}finally{saving=false;if(alive())form.querySelector('button[type=submit]').disabled=false}}
    form.onsubmit=async event=>{event.preventDefault();const id=form.elements.targetId.value||crypto.randomUUID(),entry={id,name:form.elements.targetName.value,platform:form.elements.targetPlatform.value,url:form.elements.targetURL.value};const next=items.some(t=>t.id===id)?items.map(t=>t.id===id?entry:t):[...items,entry];if(await save(next))form.reset()};
    function openTarget(target){let tab;try{tab=window.open('about:blank','_blank');if(!tab)return false;tab.opener=null;tab.location.replace(target.url);progress.opened.add(target.id);return true}catch{try{tab?.close()}catch{}return false}}
    function queueRender(){if(!alive())return;root.querySelector('[data-queue-list]').innerHTML=[...shareQueue.values()].map(p=>`<li><span>${escape(p.code)} · ${escape(p.title)}${String(p.id)===key?' (đang xem)':''}</span><button type="button" data-queue-open="${p.id}">Chuẩn bị bài</button><button type="button" data-queue-remove="${p.id}">Bỏ</button></li>`).join('')||'<li>Chưa có bài trong hàng chờ.</li>'}
    function addQueue(posts){let added=0;for(const p of posts){if(shareQueue.size>=20&&!shareQueue.has(String(p.id)))break;if(!shareQueue.has(String(p.id)))added++;shareQueue.set(String(p.id),p);pendingPostIDs.delete(String(p.id))}queueRender();picker();say('Hàng chờ có '+shareQueue.size+' bài; vừa thêm '+added+'. Tối đa 20 bài mỗi phiên.')}
    function openPost(id){const p=shareQueue.get(String(id));if(!p)return;dialog.close();composer(p,element,platform)}
    function picker(){if(!alive())return;const query=root.querySelector('[data-queue-search]').value.toLocaleLowerCase('vi');root.querySelector('[data-queue-picker]').innerHTML=publicPosts.filter(p=>(p.code+' '+p.title).toLocaleLowerCase('vi').includes(query)).map(p=>`<label><input type="checkbox" data-queue-pick="${p.id}" ${shareQueue.has(String(p.id))||pendingPostIDs.has(String(p.id))?'checked':''} ${shareQueue.has(String(p.id))?'disabled':''}><span>${escape(p.code)} · ${escape(p.title)}</span></label>`).join('')||'<p>Chưa có bài phù hợp.</p>'}
    root.addEventListener('change',event=>{const target=event.target;if(target.hasAttribute('data-target-platform')){platform=target.value;render()}else if(target.dataset.targetCheck){target.checked?progress.selected.add(target.dataset.targetCheck):progress.selected.delete(target.dataset.targetCheck);previousSelection=new Set(progress.selected);render()}else if(target.dataset.targetDone){target.checked?progress.done.add(target.dataset.targetDone):progress.done.delete(target.dataset.targetDone);render()}else if(target.dataset.queuePick){target.checked?pendingPostIDs.add(target.dataset.queuePick):pendingPostIDs.delete(target.dataset.queuePick)}});
    root.addEventListener('click',async event=>{const button=event.target.closest('button,a');if(!button)return;const id=button.dataset.targetLink;if(id){event.preventDefault();const t=all().find(t=>t.id===id);if(t&&openTarget(t))render();else say('Trình duyệt chưa mở được tab. Anh cho phép cửa sổ bật lên hoặc dùng chuột phải → Mở liên kết trong tab mới.');return}
      if(button.hasAttribute('data-target-select-all')){visible().forEach(t=>progress.selected.add(t.id));previousSelection=new Set(progress.selected);render()}
      else if(button.hasAttribute('data-target-clear')){visible().forEach(t=>progress.selected.delete(t.id));previousSelection=new Set(progress.selected);render()}
      else if(button.hasAttribute('data-target-native')){const native=dialog.querySelector('[data-native-prepared]');if(native.disabled)say('Chờ chuẩn bị ảnh xong, rồi dùng Chia sẻ bài & ảnh bên dưới.');else native.click()}
      else if(button.hasAttribute('data-target-copy'))say(await copy(listing,element)?'Đã sao chép nội dung gọn và link BĐS.':'Anh chọn nội dung trong ô bài đăng bên dưới để sao chép.')
      else if(button.hasAttribute('data-target-bundle')){const download=dialog.querySelector('[data-download-bundle]');if(download.disabled)say('Ảnh chưa chuẩn bị xong hoặc chưa được chọn. Chọn ảnh ở phần bên dưới rồi tải.');else download.click()}
      else if(button.hasAttribute('data-target-open-all')||button.hasAttribute('data-target-next')){const pending=chosen().filter(t=>!progress.opened.has(t.id)&&!progress.done.has(t.id)),batch=pending.slice(0,button.hasAttribute('data-target-next')?1:10);let opened=0;for(const t of batch)if(openTarget(t))opened++;render();say('Đã yêu cầu mở '+opened+' nơi; anh dán bài, thêm ảnh và xác nhận đăng ở từng nơi.'+(opened<batch.length?' Trình duyệt đã chặn một số tab. Dùng link Mở nhóm ở từng dòng, hoặc cho phép cửa sổ bật lên của website.':'')+(pending.length>batch.length?' Mỗi lượt mở tối đa 10 nơi.':''));}
      else if(button.hasAttribute('data-target-reload'))await load();
      else if(button.hasAttribute('data-target-cancel'))form.reset();
      else if(button.dataset.targetEdit){const t=items.find(t=>t.id===button.dataset.targetEdit);if(t){form.elements.targetId.value=t.id;form.elements.targetName.value=t.name;form.elements.targetPlatform.value=t.platform;form.elements.targetURL.value=t.url;form.scrollIntoView({block:'nearest'})}}
      else if(button.dataset.targetRemove)await save(items.filter(t=>t.id!==button.dataset.targetRemove));
      else if(button.hasAttribute('data-target-import')){const lines=root.querySelector('[data-target-bulk]').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);if(!lines.length){say('Dán tên và link nhóm trước.');return}const added=lines.map((line,i)=>{const parts=line.split('|').map(s=>s.trim()),url=parts.at(-1);let platform='';try{const host=new URL(url).hostname;platform=['facebook.com','www.facebook.com','m.facebook.com'].includes(host)?'facebook':'zalo'}catch{}return {id:crypto.randomUUID(),platform,url,name:parts.length>1?parts.slice(0,-1).join(' | '):'Nhóm '+(i+1)}});if(await save([...items,...added]))root.querySelector('[data-target-bulk]').value=''}
      else if(button.hasAttribute('data-queue-current'))addQueue([listing]);
      else if(button.hasAttribute('data-queue-add')){addQueue(publicPosts.filter(p=>pendingPostIDs.has(String(p.id))))}
      else if(button.dataset.queueOpen)openPost(button.dataset.queueOpen);
      else if(button.dataset.queueRemove){shareQueue.delete(button.dataset.queueRemove);pendingPostIDs.delete(button.dataset.queueRemove);queueRender();picker()}
      else if(button.hasAttribute('data-queue-next')){const entries=[...shareQueue.keys()],index=entries.indexOf(key),next=index<0?entries[0]:entries[index+1];if(next)openPost(next);else say('Đã đến cuối hàng chờ. Anh có thể chọn lại một bài trong danh sách; website chưa tự xác nhận bài đã đăng.')}
      else if(button.hasAttribute('data-queue-text')){if(!shareQueue.size){say('Hàng chờ chưa có bài.');return}const blob=new Blob([[...shareQueue.values()].map(p=>text(p)).join('\n\n====================\n\n')],{type:'text/plain;charset=utf-8'}),objectURL=URL.createObjectURL(blob),a=document.createElement('a');a.href=objectURL;a.download='HANG-CHO-CHIA-SE.txt';dialog.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(objectURL),1000);say('Đã chuẩn bị nội dung từng bài trong hàng chờ; mỗi bài có mô tả gọn và link riêng.')}
    });
    root.querySelector('[data-queue-search]').oninput=picker;queueRender();
    load().then(async()=>{if(!alive()||root.hidden||!root.isConnected)return;try{const responses=await Promise.all([fetch('/api/catalog',{cache:'no-store'}),fetch('/listings.json',{cache:'no-store'})]);if(responses.some(r=>!r.ok))throw Error();const [catalog,base]=await Promise.all(responses.map(r=>r.json()));if(!alive())return;publicPosts=[...new Map([...base,...catalog.posts].map(p=>[String(p.id),p])).values()];picker()}catch{if(alive())root.querySelector('[data-queue-picker]').textContent='Chưa tải được danh sách bài. Anh vẫn có thể thêm bài đang xem.'}});
  }
  function composer(listing,element,platform=''){
    document.querySelector('#share-composer')?.close();const dialog=document.createElement('dialog');dialog.id='share-composer';dialog.className='share-composer';let urls=[],disposed=false;const photos=[];
    const name=platform==='facebook'?'Facebook':platform==='zalo'?'Zalo':'Facebook / Zalo';
    dialog.innerHTML=`<div class="share-composer-heading"><h2>Đăng bài & ảnh lên ${name}</h2><button type="button" data-share-close aria-label="Đóng">×</button></div><ol class="share-steps"><li>Chọn ảnh muốn đính kèm bên dưới, hoặc thêm ảnh từ máy.</li><li>Sao chép bài: nội dung đã kèm link website.</li><li>Điện thoại: chia sẻ ảnh qua ứng dụng. Máy tính: mở Facebook, dán bài rồi chọn Ảnh/video để thêm ảnh.</li></ol><label>Bài đăng kèm link website<textarea rows="6" readonly>${escape(text(listing))}</textarea></label><div class="share-buttons"><button type="button" data-copy-caption>1. Sao chép bài & link</button><button type="button" data-native-prepared disabled>Đang chuẩn bị ảnh…</button><button type="button" data-download-bundle disabled>Tải bộ ảnh & bài (ZIP)</button><a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer">Mở Facebook để đăng bài</a><a href="https://chat.zalo.me/" target="_blank" rel="noopener noreferrer">Mở Zalo</a></div><label class="share-add-photos">Thêm ảnh từ máy (không lưu lên website)<input type="file" data-add-share-photos accept="image/jpeg,image/png,image/webp" multiple disabled></label><p class="share-composer-status" role="status">Đang tải ảnh…</p><div class="share-composer-images"></div><details class="share-link-only"><summary>Chỉ muốn chia sẻ liên kết?</summary><a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url(listing))}" target="_blank" rel="noopener noreferrer">Chia sẻ liên kết Facebook</a></details><p class="sharing-note">Facebook không cho cửa sổ chia sẻ liên kết tự đính ảnh từ website. Chia sẻ qua thiết bị có thể không giữ phần chữ/link: hãy dán bài đã sao chép nếu thiếu. Trên máy tính, tải từng ảnh hoặc giải nén bộ ZIP rồi chọn ảnh trong ô Ảnh/video của Facebook. Anh/chị kiểm tra và bấm Đăng trong ứng dụng.</p>`;
    document.body.append(dialog);dialog.addEventListener('close',()=>{disposed=true;urls.forEach(URL.revokeObjectURL);dialog.remove()});dialog.querySelector('[data-share-close]').onclick=()=>dialog.close();dialog.showModal();
    const message=value=>{if(!disposed)dialog.querySelector('.share-composer-status').textContent=value};
    const selected=()=>photos.filter(p=>p.checkbox.checked).map(p=>p.file),native=dialog.querySelector('[data-native-prepared]'),download=dialog.querySelector('[data-download-bundle]');
    function update(){const count=selected().length;native.textContent=navigator.share?(canShareFiles(selected())?'2. Chia sẻ bài & '+count+' ảnh':'Chia sẻ liên kết (thiết bị chưa gửi được ảnh)'):'Chia sẻ ảnh trực tiếp không khả dụng';native.disabled=!navigator.share;download.disabled=!count;download.textContent=count?'Tải '+count+' ảnh & bài (ZIP)':'Chọn ảnh để tải bộ ZIP';}
    const copyCaption=async()=>{const ok=await copy(listing,element);message(ok?'Đã sao chép bài và link website. Dán vào nội dung bài đăng trên Facebook/Zalo.':'Chọn nội dung bài trong ô phía trên để sao chép.');};
    dialog.querySelector('[data-copy-caption]').onclick=copyCaption;copyCaption();
    native.onclick=async()=>{const chosen=selected();if(!canShareFiles(chosen))message('Thiết bị chỉ hỗ trợ gửi liên kết. Để đăng kèm ảnh, dùng Tải ảnh hoặc Sao chép ảnh bên dưới.');const ok=await nativeShare(listing,element,chosen);if(ok)message(canShareFiles(chosen)?'Đã gửi ảnh và bài kèm link tới bảng chia sẻ. Chọn Facebook, kiểm tra nội dung; nếu thiếu chữ/link hãy dán bài đã sao chép.':'Đã mở chia sẻ liên kết. Muốn đính ảnh, dùng Sao chép ảnh / Tải ảnh rồi thêm vào bài Facebook.');else message('Chưa hoàn tất chia sẻ. Anh/chị có thể chọn lại hoặc tải ảnh, sao chép bài để đăng thủ công.');};
    download.onclick=async()=>{const chosen=selected();if(!chosen.length)return;download.disabled=true;try{const blob=await photoBundle(listing,chosen);if(disposed)return;const objectURL=URL.createObjectURL(blob);urls.push(objectURL);const a=document.createElement('a');a.href=objectURL;a.download=(listing.code||'bai-dang').replace(/[^A-Z0-9-]/gi,'-')+'-facebook.zip';dialog.append(a);a.click();a.remove();message('Đã chuẩn bị bộ ZIP gồm ảnh đã chọn và BAI-DANG-VA-LINK.txt. Giải nén, dán bài rồi chọn ảnh trong Facebook.')}catch{message('Chưa tạo được bộ ZIP. Anh/chị tải từng ảnh bên dưới.')}finally{if(!disposed)update()}};
    function addPhoto(file){const i=photos.length,objectURL=URL.createObjectURL(file);urls.push(objectURL);const article=document.createElement('article');article.innerHTML=`<label class="share-photo-choice"><input type="checkbox" checked> Đính kèm ảnh ${i+1}</label><img src="${objectURL}" alt="Ảnh ${i+1} của tin đăng"><div class="share-buttons"><button type="button" data-copy-photo disabled>Đang chuẩn bị…</button><a href="${objectURL}" download="${escape(file.name)}">Tải ảnh ${i+1}</a></div><p role="status"></p>`;dialog.querySelector('.share-composer-images').append(article);const checkbox=article.querySelector('input'),button=article.querySelector('button'),label=article.querySelector('p');photos.push({file,checkbox});checkbox.onchange=update;
      if(!window.ClipboardItem||!navigator.clipboard?.write){button.textContent='Dùng Tải ảnh để chèn ảnh';return}
      png(file).then(blob=>{if(disposed)return;button.disabled=false;button.textContent='Sao chép ảnh '+(i+1);button.onclick=()=>{navigator.clipboard.write([new ClipboardItem({'image/png':blob})]).then(()=>label.textContent='Đã sao chép ảnh. Dán vào ô đăng bài trên Facebook/Zalo.').catch(()=>label.textContent='Chưa sao chép được ảnh. Dùng nút Tải ảnh rồi chọn ảnh trong ứng dụng.')}}).catch(()=>{button.textContent='Dùng Tải ảnh để lấy ảnh này'});
    }
    const upload=dialog.querySelector('[data-add-share-photos]');upload.onchange=()=>{const added=[...upload.files];let rejected=0;for(const file of added){if(!/^image\/(?:jpeg|png|webp)$/.test(file.type)||file.size>10*1024*1024||photos.length>=12||photos.reduce((n,p)=>n+p.file.size,0)+file.size>40*1024*1024){rejected++;continue}addPhoto(file)}upload.value='';update();message('Đã chuẩn bị '+photos.length+' ảnh; đang chọn '+selected().length+' ảnh.'+(rejected?' Một số tệp bị bỏ qua: chỉ nhận JPG/PNG/WebP, tối đa 10 MB/ảnh, 12 ảnh và tổng 40 MB.':' Ảnh thêm từ máy chỉ dùng để chia sẻ, không tải lên website.'));};
    mountDestinations(dialog,listing,element,platform);
    prepareAll(listing).then(prepared=>{if(disposed)return;prepared.forEach(file=>{if(file.size<=10*1024*1024&&photos.reduce((n,p)=>n+p.file.size,0)+file.size<=40*1024*1024)addPhoto(file)});upload.disabled=false;update();message(photos.length?'Đã chuẩn bị '+photos.length+' / '+imageSources(listing).length+' ảnh kèm bài và link. Bỏ tích ảnh không muốn chia sẻ hoặc thêm ảnh từ máy.':'Chưa tải được ảnh của tin. Anh/chị có thể thêm ảnh từ máy để chia sẻ kèm bài và link.');}).catch(()=>{if(!disposed){upload.disabled=false;update();message('Chưa kiểm tra được danh sách ảnh công khai. Anh/chị đóng bảng và thử lại.');}});
    return dialog;
  }
  function markup(listing) {
    return `<div class="sharing-tools"><div class="share-buttons"><button type="button" data-share-id="${listing.id}" data-share-action="copy">Sao chép bài đăng</button><button type="button" data-share-id="${listing.id}" data-share-action="copy-link">Sao chép liên kết</button><button type="button" data-share-id="${listing.id}" data-share-action="native">Chia sẻ bài & ảnh</button><a data-share-id="${listing.id}" data-share-action="facebook" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url(listing))}" target="_blank" rel="noopener noreferrer">Facebook · Bài & ảnh</a><a data-share-id="${listing.id}" data-share-action="zalo" href="https://chat.zalo.me/" target="_blank" rel="noopener noreferrer">Zalo</a></div><p class="share-status" role="status"></p><p class="sharing-note">Bấm Facebook/Zalo để chuẩn bị bài và ảnh. Trên thiết bị hỗ trợ, dùng bảng chia sẻ; trên máy tính có nút sao chép bài, sao chép ảnh và tải ảnh. Anh/chị chọn nơi đăng rồi xác nhận trong ứng dụng.</p></div>`;
  }
  document.addEventListener('click', event => {
    const target = event.target.closest('[data-share-action]'); if (!target) return;
    const raw = window.RENTAL_LISTINGS?.find(h => h.id === Number(target.dataset.shareId)); const listing=raw?transactionView(raw,new URLSearchParams(location.search).get('transaction')==='sale'?'sale':'rent'):null; if (!listing) return;
    const action = target.dataset.shareAction;
    if (action === 'copy-link') copyLink(listing,target);
    else if (action === 'copy') copy(listing, target);
    else if (action === 'native') share(listing, target);
    else if (action === 'facebook') {event.preventDefault();composer(listing,target,'facebook');}
    else if (action === 'zalo') {event.preventDefault();composer(listing,target,'zalo');}
  });
  document.addEventListener('pointerover', event => {
    const element = event.target.closest('[data-share-id]');
    if(element?.dataset.shareAction==='copy-link')return;
    if (element) { const listing = window.RENTAL_LISTINGS?.find(h => h.id === Number(element.dataset.shareId)); if (listing) {prepare(listing);if(element.dataset.shareAction!=='copy')prepareAll(listing).catch(()=>{});} }
  });
  window.addEventListener('pagehide',()=>document.querySelector('#share-composer')?.close());
  function register(listing){const rows=window.RENTAL_LISTINGS||(window.RENTAL_LISTINGS=[]);const index=rows.findIndex(row=>row.id===listing.id);if(index>=0&&JSON.stringify([rows[index].image,rows[index].shareImage,rows[index].mediaRevision,rows[index].media])!==JSON.stringify([listing.image,listing.shareImage,listing.mediaRevision,listing.media])){files.delete(listing.id);albums.delete(listing.id);readyFiles.delete(listing.id)}if(index<0)rows.push(listing);else rows[index]=listing;}
  let privateEpoch=0;
  async function loadPrivate(host){if(host.dataset.privateLoaded||document.visibilityState==='hidden')return;host.dataset.privateLoaded='true';const epoch=privateEpoch;try{const r=await fetch('/api/files?action=private-media&slug='+encodeURIComponent(host.dataset.privateMedia),{cache:'no-store'});if(!r.ok)return;const data=await r.json();if(epoch!==privateEpoch||!host.isConnected)return;host.innerHTML=data.media?.length?'<h3>Ảnh riêng tư — chỉ tài khoản được cấp quyền</h3><div class="portal-gallery">'+data.media.map(m=>'<div><img loading="lazy" src="/api/files?action=media&id='+encodeURIComponent(m.id)+'" alt="Ảnh riêng tư"><p>'+escape(m.accessReason||'Ảnh được Admin cấp quyền xem')+'</p><a href="/api/files?action=media&id='+encodeURIComponent(m.id)+'&download=1">Tải ảnh riêng tư</a></div>').join('')+'</div>':'';}catch{}}
  const scanPrivate=()=>document.querySelectorAll('[data-private-media]:not([data-private-loaded])').forEach(loadPrivate);
  const clearPrivate=()=>{privateEpoch++;document.querySelectorAll('[data-private-media]').forEach(h=>{h.replaceChildren();delete h.dataset.privateLoaded;});};
  for(const name of ['admin-session','member-session'])window.addEventListener(name,()=>{clearPrivate();scanPrivate();});
  document.addEventListener('visibilitychange',()=>{clearPrivate();if(document.visibilityState!=='hidden')scanPrivate();});window.addEventListener('pagehide',clearPrivate);
  new MutationObserver(scanPrivate).observe(document.body,{childList:true,subtree:true});scanPrivate();
  window.RentalSharing = {detailKey,detailCovered,detailFacts,technicalDetail,isSale,isDual,supportsTransaction,transactionView,register,priceText,sizeText,transferText,url, text, copy, share, prepare, markup, escape, prepareAll,composer,copyLink,publicCaption,photoBundle,invalidate:listing=>{files.delete(listing.id);albums.delete(listing.id);readyFiles.delete(listing.id)}};
})();
