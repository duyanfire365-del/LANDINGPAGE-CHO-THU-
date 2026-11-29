import sharp from 'sharp';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {create} from 'fontkit';
import {stockIllustrations,stockForIllustration} from './stock-illustrations.mjs';
import {illustrationLibrary} from './illustration-library.mjs';
import {watermarkImage,zaloQR} from './image-branding.mjs';
const font=create(await readFile(new URL('./fonts/DejaVuSans.ttf',import.meta.url)));
function label(text,x,y,size,color){const run=font.layout(text);let a=0;return `<g transform="translate(${x},${y}) scale(${size/font.unitsPerEm},${-size/font.unitsPerEm})" fill="${color}">${run.glyphs.map((g,i)=>{const p=run.positions[i],s=`<path d="${g.path.toSVG()}" transform="translate(${a+p.xOffset},${p.yOffset})"/>`;a+=p.xAdvance;return s}).join('')}</g>`}
const palettes=[['#476a75','#eef3ef','#c98b5f'],['#7c685d','#faf1e4','#89976e'],['#53678a','#eff1f7','#d7ab69'],['#54796f','#eef5ed','#b58771'],['#766583','#f5eff6','#88aaa5'],['#80694b','#f7f0e5','#6b8e9a']];
function sceneDrawing(item,color,accent){
 const v=item.variant,scene=item.scene,profile=item.visualProfile||{},scale=profile.scale||'medium',count=scale==='small'?3:scale==='large'?8:5;let s='';
 const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
 const table=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="64" ry="20" fill="${accent}"/><path d="M${x-45} ${y}v65m90-65v65" stroke="${color}" stroke-width="9"/>`;
 if(scene==='project'){
  s=`<path d="m100 470 490-260 520 260-520 170Z" fill="#b8cfa8"/><path d="m220 470 370-190 400 190-400 125Z" fill="none" stroke="white" stroke-width="28"/>`;
  for(let i=0;i<6;i++){const x=260+(i%3)*235,y=360+Math.floor(i/3)*160,high=95+(i%3)*30;s+=rect(x,y-high,105,high,color,3)+rect(x+10,y-high+14,85,high-30,'#bad6dc',2);}
 }else if(['spa','nail','hair','lashes'].includes(scene)){
  s=rect(160,200,880,405,'#efe8e0')+rect(190,220,820,28,color);
  for(let i=0;i<count;i++){const x=205+i*(800/count),w=650/count;s+=scene==='hair'?rect(x,270,w,145,'#b9d6dc',16)+rect(x+10,465,w-20,85,color,15):scene==='spa'||scene==='lashes'?rect(x,350,w,185,accent,24)+rect(x+8,340,w-16,55,'#fff9ef',14):rect(x,420,w,45,accent,6)+rect(x+10,480,w-20,75,color,12);}
 }else if(scene==='open_yard'){
  s=`<path d="m140 390 510-200 430 210-480 245Z" fill="#b5b9b0" stroke="${color}" stroke-width="8"/><path d="m270 400 230-90 180 92-230 125Z" fill="${color}"/><path d="m595 440 215-90 160 85-220 125Z" fill="#5b9781"/><path d="m300 400 200-78 145 78-195 107Zm315 40 195-78 130 73-190 105Z" fill="none" stroke="#fff8e6" stroke-width="5"/><path d="m420 355 145 84m146-40 130 85" stroke="#fff8e6" stroke-width="5"/><path d="M215 380v-140m730 160V250M215 240l320-80 410 90-340 100Z" fill="${accent}" fill-opacity=".45" stroke="${color}" stroke-width="8"/>`;
 }else if(scene==='land'){
  s=`<path d="m180 490 430-240 430 240-430 150Z" fill="#a6c38c" stroke="#fcf0ca" stroke-width="16"/><path d="M610 250v390m-215-260 430 180m0-180-430 180" stroke="#dfe7c9" stroke-width="8"/>`;
 }else if(['apartment','hotel','room'].includes(scene)){
  s=rect(230,210,740,390,'#e9e4d9')+rect(300,260,300,220,'#c4dce2',8)+rect(650,440,250,105,accent,18)+rect(675,405,200,70,color,16)+table(510,530);
  if(scene!=='apartment')s=rect(230,210,740,390,'#eee6d9')+rect(290,255,260,205,'#c4dce2',7)+rect(600,365,290,200,color,12)+rect(610,370,270,60,'#fff7eb',10)+rect(610,445,270,110,accent,5)+rect(270,500,180,85,'#c4aa89',5);
 }else if(['workspace','meeting'].includes(scene)){
  s=rect(180,205,840,360,'#e4e9e6')+`<path d="m180 565 840 0 95 80H85Z" fill="#c6c7ba"/>`;
  for(let i=0;i<4;i++)s+=rect(225+i*185,240,140,195,'#c1dce3',6)+`<path d="M${295+i*185} 240v195" stroke="white" stroke-width="7"/>`;
  if(scene==='meeting'){s+=table(490,500)+table(620,500)+table(750,500);for(let i=0;i<5;i++)s+=rect(360+i*100,550,50,60,color,12)}
  else for(let i=0;i<Math.min(count,5);i++)s+=table(260+i*170,495)+rect(237+i*170,429,46,35,color,4)+rect(230+i*170,552,60,50,color,12);
 }else if(['warehouse','loading'].includes(scene)){
  s=`<path d="M170 340 570 190 1030 340V610H170Z" fill="#cdd8d3"/><path d="m140 345 430-175 490 175" fill="none" stroke="${color}" stroke-width="24"/>`;
  for(let i=0;i<3;i++)s+=rect(220+i*250,370,190,240,color)+rect(237+i*250,388,156,215,'#94aaa8');
  if(scene==='loading')s+=rect(660,485,270,110,'#eceddd',12)+rect(925,520,95,75,accent,10)+`<circle cx="720" cy="607" r="24" fill="#35484e"/><circle cx="969" cy="607" r="24" fill="#35484e"/>`;
  else for(let i=0;i<4;i++)s+=rect(215+i*105,540-(i%2)*40,90,65,accent,4);
 }else if(['house','townhouse'].includes(scene)){
  const floors=Math.max(1,Math.min(12,Number(profile.floors)||(scene==='townhouse'?3:2))),height=410,rowH=height/floors,width=profile.frontage?Math.max(260,Math.min(760,profile.frontage*70)):490,left=600-width/2;
  s=rect(left,200,width,height,'#eee4d2')+rect(left-20,185,width+40,20,color,4);
  for(let row=0;row<floors;row++)for(let col=0;col<3;col++)s+=rect(left+20+col*(width-30)/3,210+row*rowH,(width-80)/3,rowH-12,color,3);
  if(profile.corner)s+=`<path d="M${left+width} 200l95 45v365l-95 0Z" fill="${accent}"/><path d="M${left+width+20} 255v310m35-300v300" stroke="${color}" stroke-width="15"/>`;

 }else{
  s=rect(230,225,740,380,'#f5ebda')+rect(220,208,760,32,color,6);
  for(let i=0;i<3;i++)s+=rect(260+i*230,310,205,295,'#bdd5d8',3);
  s+=`<path d="M210 300h780l-35-55H245Z" fill="${accent}"/>`;
  if(scene==='cafe'){for(let i=0;i<count;i++)s+=table(280+(i%4)*210,460+Math.floor(i/4)*100);s+=`<path d="M755 433h75v62h-75zm75 10q45-5 35 30h-35" fill="${color}"/>`;}
  else if(scene==='restaurant'){for(let i=0;i<count;i++)s+=table(280+(i%4)*210,460+Math.floor(i/4)*100);}
  else if(scene==='showroom'){for(let i=0;i<3;i++)s+=rect(310+i*220,450,130,70,accent,16)+rect(325+i*220,425,100,40,color,10);}
  else for(let i=0;i<3;i++)s+=rect(305+i*230,380,105,160,color,5)+rect(315+i*230,395,85,120,'#f3d5a0');
 }
 if(['cafe','restaurant'].includes(scene))for(let i=0;i<count;i++){const x=255+(i%4)*210,y=430+Math.floor(i/4)*100;s+=`<circle cx="${x}" cy="${y}" r="13" fill="#b77d58"/>`+rect(x-13,y+13,26,38,i%2?accent:color,9);}
 // Decorative foliage, not a representation of a real property's frontage.
 s+=rect(110,535,50,80,accent,8)+`<ellipse cx="135" cy="503" rx="40" ry="62" fill="${color}"/>`;
 return `<g transform="translate(${(v%9-4)*5},${v%5-2})">${s}</g>`;
}
export async function buildIllustrationLibrary(){
 const stockDir=new URL('../public/stock/',import.meta.url);await mkdir(stockDir,{recursive:true});
 for(const asset of stockIllustrations){if(asset.localSource){const raw=await readFile(new URL(asset.localSource,import.meta.url));if(asset.sheetQuarter!=null){const meta=await sharp(raw).metadata(),w=Math.floor(meta.width/2),h=Math.floor(meta.height/2),q=asset.sheetQuarter;await writeFile(new URL(asset.id+'.jpg',stockDir),await sharp(raw).extract({left:(q%2)*w,top:Math.floor(q/2)*h,width:w,height:h}).toColourspace('srgb').jpeg({quality:94,chromaSubsampling:'4:4:4'}).toBuffer());}else await writeFile(new URL(asset.id+'.jpg',stockDir),raw);continue;}const response=await fetch('https://images.unsplash.com/photo-'+asset.photo+'?auto=format&fit=crop&w=1800&q=88',{signal:AbortSignal.timeout(45000)});if(!response.ok)throw Error('Stock download failed: '+asset.id);const bytes=Buffer.from(await response.arrayBuffer());await writeFile(new URL(asset.id+'.jpg',stockDir),await sharp(bytes).rotate().resize(1800,1200,{fit:'cover'}).toColourspace('srgb').jpeg({quality:90}).toBuffer());}
 await writeFile(new URL('credits.json',stockDir),JSON.stringify({license:'Per-asset license; generated illustration or Unsplash License',licenseUrl:'https://unsplash.com/license',usage:'Reference interiors, not photos of the listed properties',assets:stockIllustrations.map(a=>({...a,license:a.license||'Unsplash License'}))},null,2));
 const dir=new URL('../public/illustrations/',import.meta.url);await mkdir(dir,{recursive:true});
 for(const [index,item] of illustrationLibrary.entries()){
  await writeFile(new URL(item.id+'.jpg',dir),await renderLibraryIllustration(item,index));
 }
 await writeFile(new URL('catalog.json',dir),JSON.stringify({version:1,license:'Original procedural artwork for Nguonchothue.vn',disclosure:'Ảnh minh họa, không phải ảnh thực tế',items:illustrationLibrary},null,2));
 console.log('Built '+illustrationLibrary.length+' reusable free illustrations.');
}
export async function renderLibraryIllustration(item,index=0,qrBytes=zaloQR(),code=''){
  if(item.procedural)return renderDiagram(item,qrBytes,code);
  const stock=stockForIllustration(item);
  if(stock){
   const raw=await readFile(new URL('../public/stock/'+stock.id+'.jpg',import.meta.url));
   const photo=await sharp(raw).resize(1200,800,{fit:'cover',position:'attention'}).toBuffer();
   const disclosure=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect x="18" y="758" width="500" height="28" rx="3" fill="#fff7ed" fill-opacity=".9"/>${label('Ảnh minh họa — không phải ảnh thực tế',28,778,19,'#48372c')}</svg>`);
   const base=await sharp(photo).composite([{input:disclosure}]).png().toBuffer();
   return watermarkImage(base,{qrImage:qrBytes,code,format:'jpeg'});
  }
  const [color,bg,accent]=palettes[(index+item.variant)%palettes.length];
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${bg}"/><stop offset="1" stop-color="#dce7e7"/></linearGradient></defs><rect width="1200" height="800" fill="url(#sky)"/><circle cx="980" cy="230" r="115" fill="#fff5d3" opacity=".65"/><path d="M0 610H1200V800H0Z" fill="#c7c9c2"/><path d="M0 655H1200" stroke="white" stroke-width="4" opacity=".6"/>${sceneDrawing(item,color,accent)}<rect x="0" y="0" width="1200" height="135" fill="${bg}" opacity=".94"/>${label('NGUỒN CHO THUÊ',45,48,21,color)}${label(item.type,45,99,34,'#293e41')}<rect y="687" width="1200" height="113" fill="${bg}"/>${label('0906 215 365  ·  Nguonchothue.vn',40,730,23,color)}${label('ẢNH MINH HỌA · KHÔNG PHẢI ẢNH THỰC TẾ',40,772,22,'#405257')}</svg>`;
  const base=await sharp(Buffer.from(svg)).png().toBuffer();const branded=await watermarkImage(base,{qr:false,format:'png'}),qr=await sharp(qrBytes).resize(140,140,{kernel:'nearest'}).png().toBuffer();
  return sharp(branded).composite([{input:qr,left:1040,top:635}]).flatten({background:'#fff'}).toColourspace('srgb').jpeg({quality:86}).toBuffer();
}

// Local graphics fill photo-rotation gaps without creating a paid AI request.
// Eight compositions × sixteen palettes; style identity is tracked by the allocator.
async function renderDiagram(item,qrBytes,code){
 const tones=[['#24566b','#edf6f8','#d7a34c'],['#9b3732','#fff2e9','#d1a03c'],['#345b47','#edf4e8','#bf834e'],['#514c83','#f1eefb','#ce9c70'],['#8b572c','#fff4dc','#5b8e8b'],['#345a94','#eaf0fb','#cf8973'],['#855475','#f8edf5','#a1ac68'],['#465159','#eef0ed','#c49f44'],['#673d2c','#fff5ea','#b79148'],['#254d52','#edfafa','#cd8d69'],['#794f63','#fff0f4','#a2b772'],['#464b78','#f4f3ff','#c6a658'],['#775e22','#fff9df','#658f8d'],['#2f655a','#f0fff6','#bb805c'],['#80503d','#fff5f0','#789bc4'],['#3d4862','#edf1f9','#d8a86c']];
 const n=Number(item.variant)||0,[color,bg,accent]=tones[(Math.floor(n/8)+n)%tones.length],layout=n%8;
 const drawing=sceneDrawing(item,color,accent);
 const panels=[
  `<circle cx="600" cy="375" r="310" fill="white"/>${drawing}`,
  `<rect x="450" y="175" width="690" height="470" rx="40" fill="white"/><g transform="translate(280,75) scale(.72)">${drawing}</g>${label('KHÔNG GIAN',65,300,35,color)}${label('CHO Ý TƯỞNG',65,355,35,color)}<path d="M65 390h270" stroke="${accent}" stroke-width="12"/>`,
  `<path d="M0 200H1200M0 300H1200M0 400H1200M0 500H1200M200 135V680M400 135V680M600 135V680M800 135V680M1000 135V680" stroke="${color}" opacity=".12" stroke-width="2"/><g transform="translate(50,0) scale(.9)">${drawing}</g>`,
  `<circle cx="340" cy="400" r="235" fill="white"/><g transform="translate(-30,140) scale(.6)">${drawing}</g>${label('KẾT NỐI',760,325,42,color)}${label('KHÔNG GIAN',760,385,34,color)}<rect x="760" y="425" width="230" height="12" rx="6" fill="${accent}"/>`
 ];
 panels.push(
  `<path d="M0 135h1200v190L0 620Z" fill="${accent}" opacity=".18"/><g transform="translate(250,100) scale(.72)">${drawing}</g><circle cx="150" cy="320" r="75" fill="${color}" opacity=".18"/>`,
  `<rect x="80" y="200" width="1040" height="400" rx="20" fill="white" stroke="${color}" stroke-width="3"/><g transform="translate(50,90) scale(.75)">${drawing}</g><path d="M1000 250v300M950 250h100M950 550h100" stroke="${accent}" stroke-width="8"/>`,
  `<rect x="60" y="180" width="400" height="440" rx="60" fill="${accent}" opacity=".2"/><g transform="translate(-20,120) scale(.68)">${drawing}</g>${label('Ý TƯỞNG',745,310,40,color)}${label('VỀ KHÔNG GIAN',745,370,28,color)}<circle cx="880" cy="480" r="55" fill="${accent}"/>`,
  `<path d="m600 140 550 260-550 270L50 400Z" fill="white"/><g transform="translate(160,90) scale(.74)">${drawing}</g><path d="M70 610h1060" stroke="${accent}" stroke-width="10"/>`
 );
 const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><defs><clipPath id="diagram-body"><rect y="135" width="1200" height="550"/></clipPath></defs><rect width="1200" height="800" fill="${bg}"/><rect width="1200" height="135" fill="${color}"/>${label(item.type,280,85,38,'#ffffff')}<g clip-path="url(#diagram-body)">${panels[layout]}</g><rect y="685" width="1200" height="115" fill="${color}"/>${label('ĐỒ HỌA MINH HỌA · KHÔNG PHẢI ẢNH THỰC TẾ',38,725,22,'#ffffff')}${label('Nguonchothue.vn · 0906 215 365',38,770,25,'#ffffff')}</svg>`);
 return watermarkImage(await sharp(svg).png().toBuffer(),{qrImage:qrBytes,code,format:'jpeg',layout:'banner',center:false,phone:false,website:false});
}
