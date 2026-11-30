import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {fixture} from './three-bot-fixture.mjs';
import {trustedDraft} from '../lib/trusted-intake.mjs';
import property from '../api/property.mjs';
const f=await fixture();global.fetch=async(raw,options={})=>{const u=new URL(raw);if(u.pathname==='/rest/v1/posts'&&u.searchParams.has('public_data->>slug'))return Response.json(f.tables.posts.filter(r=>r.status==='published'&&'eq.'+r.public_data.slug===u.searchParams.get('public_data->>slug')));return f.fetch(raw,options);};
const row=await trustedDraft({text:'Cho thuê văn phòng Hà Đông\nDiện tích 100m2\nGiá thuê 20 triệu/tháng'});row.id=randomUUID();row.status='published';row.public_data.transactionType='both';row.public_data.salePrice=3000;row.private_data.address='Số 999, ngõ 123';row.private_data.privateTransferPrice=876;f.tables.posts.push(row);
async function call(path,agent='facebookexternalhit/1.1'){let status,raw;await property({method:'GET',url:path,headers:{'user-agent':agent},socket:{}},{writeHead(s){status=s},end(v){raw=v}});return {status,raw};}
for(const agent of ['facebookexternalhit/1.1','Zalo/1.0','Mozilla/5.0'])for(const mode of ['rent','sale']){const r=await call('/tin?slug='+row.public_data.slug+'&transaction='+mode,agent);assert.equal(r.status,200);assert(r.raw.includes('property="og:image" content="https://nguonchothue.vn/'));assert(r.raw.includes('name="twitter:card" content="summary_large_image"'));assert(r.raw.includes('property="og:image:secure_url"'));assert(!r.raw.includes('<title>Chi tiết BĐS'));assert(!r.raw.includes('Số 999'));assert(!r.raw.includes('876'));assert(r.raw.includes(mode==='sale'?'3 tỷ':'20 triệu'));assert(r.raw.indexOf('property="og:image"')<r.raw.indexOf('</head>'));}
assert.equal((await call('/tin?slug=live-111111111111111')).status,404);row.status='pending';assert.equal((await call('/tin?slug='+row.public_data.slug)).status,404);
const config=JSON.parse(await readFile('vercel.json'));assert(config.rewrites.some(r=>r.source==='/tin.html'));await assert.rejects(readFile('public/tin.html'),e=>e.code==='ENOENT');
console.log('PASS initial HTML has per-property cover/title/summary, rent/sale projections, public-only metadata, unavailable posts hidden, dynamic route cannot be shadowed by static shell.');
