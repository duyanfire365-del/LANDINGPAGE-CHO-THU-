import {problem} from './platform.mjs';
// Daily public reference rates; no API key or paid AI call. Values are snapshots,
// never silently refreshed on already published VND listings.
const feeds=['https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json','https://latest.currency-api.pages.dev/v1/currencies/usd.json'];
let cached=null,pending=null;
export const hasUsd=value=>/(?:\bUSD\b|US\$|\$|đô\s*la(?:\s*Mỹ)?)/iu.test(String(value||''));
export function usdQuote(){if(!cached||Date.now()-cached.fetchedAt>3600000||Date.now()-Date.parse(cached.asOf)>72*3600000)throw problem(503,'Chưa lấy được tỷ giá USD/VNĐ cập nhật. Nguồn vẫn được giữ lại; hãy thử xử lý lại khi kết nối tỷ giá hoạt động.');return cached;}
export async function ensureUsdRate(text){
 if(!hasUsd(text))return null;
 try{return usdQuote()}catch{}
 if(!pending)pending=(async()=>{for(const source of feeds){try{const response=await fetch(source,{signal:AbortSignal.timeout(5000),cache:'no-store'});if(!response.ok)continue;const data=await response.json(),rate=Number(data.usd?.vnd),asOf=data.date,age=Date.now()-Date.parse(asOf);if(!/^\d{4}-\d{2}-\d{2}$/.test(asOf)||!Number.isFinite(age)||age< -86400000||age>72*3600000||!Number.isFinite(rate)||rate<10000||rate>100000)continue;cached={currency:'USD',targetCurrency:'VND',rate,asOf,source,fetchedAt:Date.now()};return cached;}catch{}}throw problem(503,'Chưa lấy được tỷ giá USD/VNĐ cập nhật. Nguồn vẫn được giữ lại; hãy thử lại, không cần gửi lại bài.');})().finally(()=>{pending=null});
 return pending;
}
export function usdToVnd(amount){return Math.round(amount*usdQuote().rate);}
export function usdAudit(text){return hasUsd(text)?{...usdQuote(),convertedAt:new Date().toISOString()}:null;}
const number=value=>{let s=String(value).replace(/\s/g,'');const parts=s.split(/[.,]/);if(s.includes('.')&&s.includes(',')){const decimal=s.lastIndexOf('.')>s.lastIndexOf(',')?'.':',';s=s.replace(decimal==='.'?/,/g:/\./g,'').replace(decimal,'.');}else if(parts.length>1)s=parts.slice(1).every(p=>p.length===3)?parts.join(''):parts.join('.');return Number(s);};
export function vndSourceCopy(text){if(!hasUsd(text))return String(text||'');const n='\\d+(?:(?:[.,]\\d+)|(?:[ \\u00a0]\\d{3}))*',currency='(?:USD\\b|US\\$|\\$|đô\\s*la(?:\\s*Mỹ)?)';const scaled=String(text||'').replace(new RegExp('('+n+')\\s*(triệu|tr\\b|tỷ\\b|nghìn|ngàn|k\\b)\\s*'+currency,'giu'),(_,a,unit)=>new Intl.NumberFormat('vi-VN').format(usdToVnd(number(a)*(/^(?:triệu|tr)$/iu.test(unit)?1e6:/^tỷ$/iu.test(unit)?1e9:1000)))+' đồng');return scaled.replace(new RegExp('('+n+')\\s*'+currency+'|'+currency+'\\s*('+n+')','giu'),(_,a,b)=>new Intl.NumberFormat('vi-VN').format(usdToVnd(number(a||b)))+' đồng');}
