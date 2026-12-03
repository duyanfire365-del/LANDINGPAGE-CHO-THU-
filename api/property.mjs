import {createRequire} from 'node:module';
const {transactionView,compactCaption}=createRequire(import.meta.url)('../public/sharing.js');
import {canViewNewsDates} from '../lib/news-access.mjs';
import {getNews,renderNewsArticle} from '../lib/news.mjs';
import {canonicalizeSubset} from '../lib/listing-catalog.mjs';
import {readFile} from 'node:fs/promises';
import {configured,db} from '../lib/platform.mjs';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let propertyShell;

function loadPropertyShell() {
  propertyShell ??= readFile(new URL('../lib/property-shell.html', import.meta.url), 'utf8')
    .catch(error => {
      propertyShell = undefined;
      throw error;
    });
  return propertyShell;
}

export default async function handler(req,res){
 if(req.method!=='GET'){res.writeHead(405);return res.end('Method not allowed')}
 try{
  const { searchParams } = new URL(req.url, 'http://localhost');
  const newsSlug = searchParams.get('news');
  if(newsSlug){try{const page=renderNewsArticle(await getNews(newsSlug,{slug:true,showDates:await canViewNewsDates(req,{adminOnly:['services','recruitment'].includes(searchParams.get('section'))}),section:searchParams.get('section')||'news'}));res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(page)}catch(e){res.writeHead(e.status||503,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});return res.end(e.status===404?'Tin tức chưa được đăng hoặc đã được gỡ.':'Chưa tải được tin tức. Vui lòng thử lại.')}}
  const slug=searchParams.get('slug');
  if(!/^live-\d{10,20}$/.test(slug||'')||!configured()){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});return res.end('Tin chưa được đăng hoặc đã được gỡ.')}
  const rows=await db('posts',{query:'?status=eq.published&public_data->>slug=eq.'+encodeURIComponent(slug)+'&select=id,public_data&limit=1'});
  let post=rows[0]?(await canonicalizeSubset(rows))[0]?.public_data:null;if(!post){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});return res.end('Không tìm thấy tin.')}
  const kind=searchParams.get('transaction');if(kind==='sale'||kind==='rent')post=transactionView(post,kind);
  const origin=(process.env.SITE_URL||'https://nguonchothue.vn').replace(/\/$/,'');
  let page=await loadPropertyShell();
  const canonical=new URL('/tin',origin);canonical.searchParams.set('slug',slug);if(kind==='sale')canonical.searchParams.set('transaction','sale');
  const image=new URL(post.shareImage||post.image||'/share-banner-v1.jpg',origin).href;
  const description=compactCaption(post).split('Liên hệ:')[0].replace(/[•\n\r]+/g,' ').replace(/\s+/g,' ').trim().slice(0,280);
  const metadata=`<title>${escape(post.title)} | Nguồn cho thuê BĐS Hà Nội</title><meta name="description" content="${escape(description)}"><link rel="canonical" href="${escape(canonical.href)}"><meta property="og:type" content="article"><meta property="og:locale" content="vi_VN"><meta property="og:site_name" content="Nguồn cho thuê BĐS Hà Nội"><meta property="og:title" content="${escape(post.title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${escape(canonical.href)}"><meta property="og:image" content="${escape(image)}"><meta property="og:image:secure_url" content="${escape(image)}"><meta property="og:image:alt" content="${escape(post.imageAlt||post.title)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(post.title)}"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${escape(image)}">`;
  page=page.replace(/<title>[\s\S]*?<\/title>/,metadata);
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(page);
 }catch{res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end('Chưa tải được tin. Vui lòng thử lại.')}
}
