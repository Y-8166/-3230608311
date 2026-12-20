const fs=require('fs'),path=require('path'),assert=require('node:assert');
process.chdir(__dirname);
function lib(n){try{return require(n)}catch{return require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules',n))}}
const sharp=lib('sharp'),read=f=>fs.readFileSync(f,'utf8'),write=(f,s)=>fs.writeFileSync(f,s);
function list(s){let depth=0,at=0,t=[];for(let m of s.matchAll(/<[^>]+>/g)){if(m[0].startsWith('</'))depth--;else{if(depth==1)at=m.index;if(!m[0].endsWith('/>'))depth++}if(depth===1&&at){t.push(s.slice(at,m.index+m[0].length));at=0}}return t}
const seq=(arr,i,j)=>arr.slice(i,j+1).join(''),src='../三卷改稿预览/',orig=['卷壹-妖魔星盘','卷贰-百回妖踪','卷叁-百回浮屠'].map(n=>read(src+n+'.svg'));
const sheets=new Map,cache=new Map();
function pack(s){return s.replace(/data:image\/[a-z]+;base64,([A-Za-z0-9+/=]+)/g,(_,payload)=>{if(!cache.has(payload)){let n='@@im'+sheets.size+'@@';cache.set(payload,n);sheets.set(n,Buffer.from(payload,'base64'))}return cache.get(payload)})}
const [A,B,C]=orig.map(pack).map(list);
const {db,...data}=JSON.parse(read('数据.json'));
const {roles,events,acts,fan}=data;
assert.equal(roles.length,20);assert.equal(events.length,26);assert.equal(events.flatMap(x=>x.people).length,27);assert.equal(new Set(events.map(e=>e.ch)).size,22);assert.equal(new Set(acts.map(e=>e.id)).size,41);assert.equal(fan.length,5);
const inner=s=>s.slice(6,-7), defs=[inner(A[1]),inner(A[5])];
for(let el of [...list(B[0]),...list(C[0])]){
 let id=el.match(/ id="([^"]+)"/)?.[1];if(!id||defs.some(x=>x.includes('id="'+id+'"'))||['study-04','study-05','study-09','Ctitle'].includes(id))continue;
 defs.push(el)
}
const dial=A[6].replace('id="celestial-dial"','id="celestial-dial"').replace('width="823" height="823"','width="823" height="823"');
const dots=list(A[7]);assert.equal(dots.length,20);
let portraits='',sectors='';
dots.forEach((piece,i)=>{
 let row=list(piece),face=row.find(x=>x.startsWith('<g transform="translate')),m=face.match(/translate\(([\d.]+) ([\d.]+)\)/),x=Number(m[1]),y=Number(m[2]);
 let id='face'+(i+1);
 portraits+='<symbol id="'+id+'" viewBox="'+(x-68)+' '+(y-68)+' 136 136">'+face+'</symbol>';
 let body=row.slice(1,row.indexOf(face)+1).join('');
 sectors+='<g class="orbitPerson" data-pick="'+(i+1)+'" role="button" aria-label="星盘 '+(i+1)+' 号 '+roles[i].name+'，'+roles[i].cat+'" tabindex="0"><title>'+roles[i].name+' · '+roles[i].cat+'</title>'+body+'<circle class="chosen" cx="'+x+'" cy="'+y+'" r="79"/><circle cx="'+x+'" cy="'+y+'" r="88" fill="transparent"/></g>';
});
let wind=seq(B,2,3)+B[10]+seq(B,11,78)+seq(B,86,172);
const pos=[[657,452],[1060,551],[807,725],[348,826],[114,960],[563,1097]];
const tracks=['M657 452C802 447 1039 314 1060 551','M1060 551Q1088 669 807 725','M807 725C675 742 448 793 348 826','M348 826Q81 873 114 960','M114 960Q140 1071 563 1097'];
wind+=tracks.map((d,i)=>'<path data-wind="'+(i+1)+'" d="'+d+'" pathLength="1" class="spark"/>').join('');
wind+=pos.map(([x,y],i)=>'<g class="windpick" data-step="'+(i||1)+'" data-stop="'+i+'" tabindex="0" role="button" aria-label="'+(i?('第 '+i+' 次交接，'+fan[i-1][4]):'起点 铁扇公主')+'"><circle cx="'+x+'" cy="'+y+'" r="65" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="76" fill="transparent" stroke="none"/></g>').join('');
const maps=[27,35,44,54,64,78,88,99,111,119];
let tower=C[2]+seq(C,13,20);
maps.forEach((k,i)=>{
 let evs=events.filter(x=>Math.floor((x.ch-1)/10)===i),j=0;
 const floor=C[k].replace(/<g transform="translate\(([-\d.]+) 0\)"><circle cx="0" cy="0" r="24"/g,(_,x)=>{
 let ev=evs[j++];return '<g transform="translate('+x+' 0)" class="lantern" data-event="'+ev.key+'" tabindex="0" role="button" aria-label="第'+ev.ch+'回 '+ev.title+'"><title>'+ev.ch+' 回 · '+ev.title+'</title><rect fill="transparent" x="-13" y="-23" width="26" height="47"/><circle cx="0" cy="0" r="24"'
 });
 assert.equal(j,evs.length);
 let y=304+93*i;
 tower+='<g class="floor" data-index="'+i+'"><g data-layer="'+i+'" role="button" tabindex="0" aria-label="选第 '+(10*i+1)+' 至 '+(10*i+10)+' 回"><rect x="42" y="'+(y-44)+'" width="360" height="90" fill="transparent"/><path d="M294 '+y+'H376" stroke="#d8aa62"/><circle cx="376" cy="'+y+'" r="22" fill="#07151f" stroke="#d8aa62"/><text x="376" y="'+(y+9)+'" fill="#f3cd86" font-size="26" text-anchor="middle">'+evs.length+'</text></g>'+floor.replace('<g transform=','<g data-layer="'+i+'" transform=')+'</g>'
});
tower+=seq(C,127,134);
const topicFigures={1:A[9].replace('translate(69 1904)','translate(0 0)'),2:A[10].replace('translate(1049 1904)','translate(0 0)'),4:seq(B,98,131),5:seq(B,132,172),6:B[82],9:seq(C,272,284)+seq(C,288,291),10:C[268]+seq(C,285,287)};
const assets={dial:dial+sectors,wind,tower,topicFigures,pos,tracks};
async function build(){
 let shell=read('框架.html').replace('/*STYLE*/',()=>read('样式.css')+'\n'+read('动效.css')).replace('<!--SYMBOLS-->',()=>'<defs>'+defs.join('')+portraits+'</defs>').replace('/*DATA*/',()=> 'const DATA='+JSON.stringify({...data,db})+';\nconst ART='+JSON.stringify(assets)+';').replace('/*APP*/',()=>read('交互.js').replace('/*MOTION*/',()=>read('动效.js'))+'\n');
 for(let [key,bytes] of sheets){
  if(!shell.includes(key))continue;
  let img=await sharp(bytes).webp({quality:86,alphaQuality:96,effort:4}).toBuffer();
  console.log(key,bytes.length,img.length);
  shell=shell.replaceAll(key,'data:image/webp;base64,'+img.toString('base64'))
 }
 assert(!shell.includes('@@im'));write('西游妖魔二十录.html',shell);console.log('HTML',Buffer.byteLength(shell))
}
build().catch(e=>{console.error(e);process.exitCode=1});
