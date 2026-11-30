import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {readFile} from 'node:fs/promises';
import {illustrationCandidates,stockForIllustration} from '../lib/stock-illustrations.mjs';
import {illustrationProfile} from '../lib/illustration-profile.mjs';
import {allocateIllustrations} from '../lib/illustration-allocation.mjs';
import {pickIllustration} from '../lib/illustration-library.mjs';
import photos from '../lib/yard-multiuse-photo-catalog.json' with {type:'json'};
import gaps from '../lib/gap-photo-catalog.json' with {type:'json'};
const yard={slug:'live-1800000000000',code:'MB - 0142',type:'Mặt bằng kinh doanh',illustrationScene:'open_yard',title:'Cho thuê sân bãi kinh doanh',description:'Có 5 sân thể thao, mái che. Phù hợp nhà hàng, quán bia.',image:'/banner.png',illustrationKind:'banner',media:[]};
const building={...yard,slug:'live-1800000000001',code:'MB - 0143',illustrationScene:'cafe',size:150,floors:2,frontage:10,title:'Cho thuê mặt bằng 150m² 2 tầng lô góc',description:'Kho hàng, logistic, sản xuất nhẹ. Lô góc.'};
assert.equal(illustrationProfile({...building,description:'Phù hợp khách muốn kinh doanh quán ăn.'}).noFood,false);
const sports=illustrationCandidates(yard);assert(sports.length);assert(sports.every(a=>a.sector==='yard'&&a.yardUse==='sports'));assert(illustrationCandidates({...yard,description:'Sân bãi bê tông trống làm kho bãi'}).every(a=>a.yardUse==='hardstand'));
const pool=illustrationCandidates(building);assert(pool.length);assert(pool.every(a=>a.setting==='interior'||a.depictedFloors===2&&a.corner===true));
for(const p of [yard,building]){const a=allocateIllustrations([{id:p.slug,status:'published',public_data:p}])[0].public_data;assert.equal(a.illustrationProcedural,false);assert(stockForIllustration(pickIllustration(a)));assert(a.image.includes('spacing50-v9'));}
assert(!illustrationProfile({...building,description:'kh hàng ăn\nKhông nhận mô hình kinh doanh hàng ăn.'}).sectors.includes('restaurant'));
const simulation=allocateIllustrations(Array.from({length:160},(_,i)=>({id:String(i),status:'published',created_at:String(99999-i),public_data:{...yard,slug:'live-'+(1800000000000+i)}}))),last=new Map();for(const [i,r] of simulation.entries()){const p=r.public_data,key=p.illustrationOriginalId;assert(i-(last.get(key)??-Infinity)>50);last.set(key,i);if(p.illustrationAssetId)assert(sports.some(a=>a.id===p.illustrationAssetId));}
const original={...building,media:[{id:'photo',kind:'image',visibility:'public'}],image:'/real.jpg',isIllustration:false};assert.deepEqual(allocateIllustrations([{id:'real',status:'published',public_data:original}])[0].public_data,original);
assert.equal(new Set(await Promise.all([...photos,...gaps].map(async a=>createHash('sha256').update(await readFile(new URL(a.localSource,new URL('../lib/',import.meta.url)))).digest('hex')))).size,photos.length+gaps.length);
console.log('PASS screenshot yard/multiuse photo assignment, geometry and sector match, no-food shorthand, 50-post family spacing, real photos preserved, distinct local reserves.');
