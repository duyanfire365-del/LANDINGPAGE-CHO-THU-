import publishingHandler from './api/publishing.mjs';
import sourceRecoveryHandler from './api/source-recovery.mjs';
import telegramInboxHandler from './api/telegram-inbox.mjs';
import propertyHandler from './api/property.mjs';
import membersHandler from './api/members.mjs';
import workspaceHandler from './api/workspace.mjs';
import catalogHandler from './api/catalog.mjs';
import filesHandler from './api/files.mjs';
import exportsHandler from './api/exports.mjs';
import http from 'node:http';
import chatHandler from './api/chat.mjs';
import leadsHandler from './api/leads.mjs';
import adminHandler from './api/admin.mjs';
import {readFile,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {extname, relative, sep} from 'node:path';
const files={'/listing-count-visibility.js':'listing-count-visibility.js','/dich-vu-ho-tro':'dich-vu-ho-tro.html','/dich-vu-ho-tro/':'dich-vu-ho-tro.html','/tuyen-dung':'tuyen-dung.html','/tuyen-dung/':'tuyen-dung.html','/service-intake.js':'service-intake.js','/service-admin.js':'service-admin.js','/news-reader.js':'news-reader.js','/hanoi-legacy-wards.json':'hanoi-legacy-wards.json','/location-fields.js':'location-fields.js','/sale-content-defaults.json':'sale-content-defaults.json','/site-layout.js':'site-layout.js','/transaction-presentation.js':'transaction-presentation.js','/sale-banner.webp':'sale-banner.webp','/sale-faq.js':'sale-faq.js','/vendor/quill.js':'vendor/quill.js','/vendor/quill.snow.css':'vendor/quill.snow.css','/article-format.js':'article-format.js','/article-editor.js':'article-editor.js','/article-editor.css':'article-editor.css','/kinh-nghiem-tim-mbkd':'kinh-nghiem-tim-mbkd.html','/kinh-nghiem-tim-mbkd/':'kinh-nghiem-tim-mbkd.html','/tin-tuc-hot':'tin-tuc-hot.html','/tin-tuc-hot/':'tin-tuc-hot.html','/news.js':'news.js','/news.css':'news.css','/news-admin.js':'news-admin.js','/share-banner-v1.jpg':'share-banner-v1.jpg','/thanh-vien':'thanh-vien.html','/tin':'tin.html','/admin':'admin.html','/admin/':'admin.html','/admin.html':'admin.html','/admin.js':'admin.js','/admin.css':'admin.css','/chatbot.js':'chatbot.js','/chatbot.css':'chatbot.css','/':'index.html','/styles.css':'styles.css','/app.js':'app.js','/logo.png':'logo.png','/banner.png':'banner.png','/zalo-qr.png':'zalo-qr.png'};
for(const name of ['site-content.js','site-content-admin.js','website-logo-admin.js','matching-bots.js','scan-template.pdf','scan-sources.css','scan-results.js','scan-results-model.js','scan-results.css','scan-template.txt','scan-template.docx','scan-template.xlsx','scan-sources.js','listing-content.js','thanh-vien.html','tin.html','navigation.js','customer-compare.js','google-commands.js','customers.js','need-matching.js','source-inbox.js','source-library.js','source-info.js','inventory.js','branding-tool.js','crm.js','portal.css','portal.js','editor.js','management.js','catalog.js','live-property.js'])files['/'+name]=name;
for(let i=0;i<6;i++)files['/room-'+i+'.svg']='room-'+i+'.svg';
for(const name of ['listings.css','listings-data.js','listings.json','sharing.js','property.js','sitemap.xml'])files['/'+name]=name;
for(const name of await readdir(new URL('./public/images/',import.meta.url)))files['/images/'+name]='images/'+name;
for(const name of await readdir(new URL('./public/bds/',import.meta.url))){files['/bds/'+name]='bds/'+name+'/index.html';files['/bds/'+name+'/']='bds/'+name+'/index.html';}
const types={pdf:'application/pdf',txt:'text/plain; charset=utf-8',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',webp:'image/webp',jpg:'image/jpeg',json:'application/json; charset=utf-8',xml:'application/xml',png:'image/png',svg:'image/svg+xml',html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript'};
// Vercel serves public assets directly. Index the same files on the Node server.
const publicRoot = fileURLToPath(new URL('./public/', import.meta.url));
Object.assign(types, {jpeg:'image/jpeg',avif:'image/avif',gif:'image/gif',ico:'image/x-icon',woff:'font/woff',woff2:'font/woff2',mp4:'video/mp4',webm:'video/webm'});
for (const entry of await readdir(publicRoot, {recursive:true,withFileTypes:true})) {
  if (!entry.isFile() || !Object.hasOwn(types, extname(entry.name).slice(1).toLowerCase())) continue;
  const parts = relative(publicRoot, entry.parentPath).split(sep).filter(Boolean);
  parts.push(entry.name);
  if (parts.some(part => part.startsWith('.'))) continue;
  files['/' + parts.map(encodeURIComponent).join('/')] ??= parts.join('/');
}

http.createServer(async(req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;
res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
if (/^\/(?:admin|thanh-vien)(?:[/.]|$)/.test(pathname)) {
  res.setHeader('Cache-Control','no-store, private');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
}
if (/^\/admin(?:[/.]|$)/.test(pathname)) res.setHeader('X-Frame-Options','DENY');
if (pathname==='/healthz') { res.writeHead(200, {'Content-Type':'text/plain; charset=utf-8'}); return res.end('ok'); }
for(const [path,section]of [['/dich-vu-ho-tro/','services'],['/tuyen-dung/','recruitment']]){if(pathname.startsWith(path)&&pathname!==path){req.url='/api/property?section='+section+'&news='+encodeURIComponent(pathname.slice(path.length));return propertyHandler(req,res)}}if(pathname==='/api/publishing')return publishingHandler(req,res);if(pathname==='/api/source-recovery')return sourceRecoveryHandler(req,res);if(pathname==='/api/telegram-inbox')return telegramInboxHandler(req,res);if(pathname.startsWith('/kinh-nghiem-tim-mbkd/')&&pathname!=='/kinh-nghiem-tim-mbkd/'){req.url='/api/property?news='+encodeURIComponent(pathname.slice('/kinh-nghiem-tim-mbkd/'.length))+'&section=experience';return propertyHandler(req,res)}if(pathname.startsWith('/tin-tuc-hot/')&&pathname!=='/tin-tuc-hot/'){req.url='/api/property?news='+encodeURIComponent(pathname.slice('/tin-tuc-hot/'.length));return propertyHandler(req,res)}if(pathname==='/tin'||pathname==='/tin.html'||pathname==='/api/property')return propertyHandler(req,res);if(pathname==='/api/members')return membersHandler(req,res);if(pathname==='/api/workspace')return workspaceHandler(req,res);if(pathname==='/api/catalog')return catalogHandler(req,res);if(pathname==='/api/files')return filesHandler(req,res);if(pathname==='/api/exports')return exportsHandler(req,res);if(pathname==='/api/admin')return adminHandler(req,res);if(pathname==='/api/chat')return chatHandler(req,res);if(pathname==='/api/leads')return leadsHandler(req,res);const file=Object.hasOwn(files, pathname) ? files[pathname] : undefined;if(!file){res.writeHead(404);return res.end('Not found');}try{const data=await readFile(fileURLToPath(new URL('./public/'+file.split('/').map(encodeURIComponent).join('/'),import.meta.url)));res.writeHead(200,{'Content-Type':types[extname(file).slice(1).toLowerCase()],'X-Content-Type-Options':'nosniff'});res.end(data);}catch{res.writeHead(500);res.end('Unable to load page');}}).listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('AN CU server listening'));
