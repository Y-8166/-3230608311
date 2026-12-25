const dark='#14282c',cream='#fff2cf',gold='#d9ad67',coral='#ff9166',teal='#165149',red='#9e3e26'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const t=(x,y,s,z,c,align='middle',bold=false)=>'<text x="'+x+'" y="'+y+'" font-size="'+z+'" fill="'+c+'" text-anchor="'+align+'"'+(bold?' font-weight="bold" font-family="STSong,SimSun,serif"':'')+'>'+esc(s)+'</text>'
const path=(d,c='none',stroke='none',w=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
// A zero-opacity fill keeps the interior clickable and the selection stroke visible in both SVG and HTML.
const paint=c=>c==='transparent'?'fill="#000000" fill-opacity="0" pointer-events="visiblePainted"':'fill="'+c+'"'
const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" '+paint(c)+' rx="'+r+'"/>'
const group=(key,body)=>'<g data-pick="'+key+'">'+body+'</g>'
const rule=(x,y,w,c)=>path('M'+x+' '+y+'h'+w,'none',c,1)
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const pad=i=>String(i).padStart(2,'0')
function scenery(){
  const peaks=['M0 382L48 337L68 353L111 273L152 314L275 145L386 348L538 218L585 292L651 189L741 285L760 259V960H0Z',
    'M0 531L47 430L69 442L129 386L202 487L388 357L531 412L618 315L676 417L731 348L760 413V960H0Z',
    'M0 701L38 584L134 683L325 577L597 685L689 565L723 590L760 511V960H0Z']
  return rect(0,0,760,960,dark)+circle(382,173,148,'#c65a39')+
    repeat(17,i=>rule(247,122+6*i,266,'#d97147'))+
    peaks.map((d,i)=>path(d,['#213c40','#28494a','#1d3538'][i],'#50635a')).join('')+
    repeat(10,i=>path('M0 '+(768+i*17)+'q91 -90 192 0t192 0t192 0t192 0','none','#43574c'))+
    [0,1].map(i=>'<g transform="'+(i?'translate(760 85) scale(-1 1)':'translate(0 0)')+'">'+
      path('M18 197H121Q168 198 154 177C146 159 116 169 126 182Q134 189 142 180M43 183H107C102 154 151 129 176 169Q191 189 231 185M74 210H182Q209 212 217 201','none',gold,2)+'</g>').join('')
}
function tower(plan){
  let scene=scenery()
  scene+=path('M380 36V142M375 66H385M365 102H395','none',cream,4)+
    repeat(5,i=>circle(380,68+i*13,4+i*1.8,gold))+
    path('M56 193Q228 194 380 114Q532 194 704 193L655 218H105Z','#203233',gold,3)+
    repeat(29,i=>path('M380 124Q'+(187+i*13.8)+' 197 '+(101+i*20)+' 204','none','#b48d51',1.3))+
    path('M86 196Q227 198 380 120Q533 198 674 196','none',gold,3)+
    rect(97,204,566,673,'#0c1b20')+rect(68,876,624,13,gold)+rect(50,895,660,7,gold)
  let body=''
  for(let i=0;i<10;i++){
    const y=235+67*i
    scene+=path('M70 '+(y+21)+'q25 10 55 10h510q30 0 55 -10l-31 21H101Z','#283d39',gold,1.6)
    for(const x of [88,672])scene+=path('M'+x+' '+(y+35)+'v19','none',gold,2)+circle(x,y+57,4,gold)
    body+=group('b'+i,rect(102,y-21,556,48,i===plan.peak?'#6a3827':'#263f40',2)+repeat(10,j=>{
      const n=i*10+j+1,ids=plan.cells[n-1],x=132+j*55
      return '<g data-chapter="'+n+'">'+rect(x-25,y-20,50,45,ids.length?'#9d3924':'#16292d',3)+
        t(x,y+4,n,20,ids.length?cream:'#c4c5b5')+
        ids.map((id,l)=>'<g data-evidence="'+id+'">'+circle(x+(ids.length===1?0:l?7:-7),y+15,4.6,'#ffcf73')+'</g>').join('')+'</g>'
    }))
  }
  body+=t(380,941,'从塔顶往下读    /    一窗一回    ·    一点一件    ·    无点表示没有选例',19,cream)
  return '<g id="architecture">'+scene+'</g><g id="windows">'+body+'</g>'
}
function counts(rows,p){
  let s=t(40,66,'十回选例',40,cream,'start',true)+t(40,110,'按事件计件，同回的多件选例分别计入。',21,'#e1d4b8','start')
  const max=Math.max(...p.bins.map(a=>a.length)),step=360/max
  s+=t(40,177,'回段',18,gold,'start')+t(655,177,'件数',18,gold,'end')
  for(let j=0;j<=max;j++)s+=t(205+j*step,177,j,18,gold)+path('M'+(205+j*step)+' 191V871','none','#425151')
  p.bins.forEach((keys,i)=>{
    const y=235+67*i
    s+=group('b'+i,rect(22,y-28,657,58,'transparent')+t(40,y+8,(1+10*i)+'–'+(10+i*10)+' 回',23,cream,'start')+
      rect(205,y-11,keys.length*step,22,i===p.peak?coral:gold,2)+t(651,y+9,keys.length,26,cream,'end'))
  })
  return s+rule(40,900,615,gold)+t(40,940,'样本共 '+rows.length+' 件，涉及 '+p.cells.filter(a=>a.length).length+' 回。所有事件均待复核。',21,cream,'start')
}
function fox(p){
  let s=circle(380,405,310,'#f1e4c7')+circle(380,405,293,'#fcf4e3')+
    t(380,61,'青丘山    /    九尾狐',30,teal,'middle',true)
  const tails=repeat(9,i=>{
    const angle=(i-4)*17
    const color=['#195953','#307568','#13453f'][i%3]
    return '<g data-trace="'+p.tail+'" data-tail="'+(i+1)+'" transform="translate(380 501) rotate('+angle+')">'+
      path('M0 0C-9 -97 -68 -146 -48 -241C-38 -293 10 -315 0 -364C60 -318 61 -244 43 -187C20 -109 9 -62 0 0Z',color,'#fff1cf',3)+
      path('M0 -364Q57 -306 49 -244Q26 -274 14 -261Q-17 -250 -50 -217Q-45 -271 -19 -300Q5 -330 0 -364Z','#bd512e')+
      path('M-38 -239Q-11 -265 22 -270L11 -290L46 -260Q36 -302 7 -342Q4 -294 -38 -239Z','#e9b052')+
      repeat(5,j=>path('M-3 -53Q'+(-84+19*j)+' -182 '+(-28+j*15)+' '+(-223-j*7),'none','#9cb59a',1.6))+
      '<g transform="translate(0 -387) rotate('+(-angle)+')">'+t(0,7,pad(i+1),23,red)+'</g></g>'
  })
  s+='<g id="tail-count">'+tails+'</g>'
  const animal=path('M235 657C256 582 226 534 226 491L192 480L139 442Q164 444 193 424L186 359L242 403L299 363L291 440C328 487 416 443 489 485C560 529 587 630 506 668Q470 686 406 682H246L201 677Q204 658 235 657Z','#c24f28','#622f24',3)+
    path('M208 674Q216 663 248 662C299 516 207 497 204 467L304 460Q363 504 430 491Q330 533 332 634L332 681Z','#ffefc9')+
    path('M324 673C361 644 350 589 403 549C474 501 554 583 514 637Q488 666 459 670L410 672L403 683H314Q314 675 324 673Z','#9e3622')+
    path('M142 442L194 424L214 439L240 432L272 424L251 459L294 439L259 481L238 462L206 469Z','#ffeac2')+
    path('M191 438Q212 433 224 421Q216 442 191 438Z','#152f30')+circle(210,433,2.8,'#eb9e3e')+circle(144,442,7,cream)+circle(144,442,5,'#152f30')+
    path('M194 377L228 414L203 409ZM258 411L292 379L280 425Z','#622c27')+
    path('M240 485Q291 557 250 659M259 664Q291 599 282 571M397 675Q437 642 455 639Q424 613 446 585','none','#632d21',3)+
    repeat(8,i=>path('M'+(300+i*8)+' '+(498+i*3)+'q24 14 64 -1','none','#eaa759',1.7))+
    path('M155 449Q176 452 192 449M186 454l-20 5M193 458l-16 9','none','#854431',1.5)+path('M225 467Q252 512 252 535L278 515L286 538L305 489','#fff2d3')
  s+=rule(165,687,428,'#995329')+animal
  return s+rule(53,736,654,'#c4a777')+
    t(53,790,'狐形',31,teal,'start',true)+t(53,831,'其狀如狐',22,teal,'start')+
    t(392,790,'九尾',31,red,'start',true)+t(392,831,'9 条尾巴，计 1 条特征',22,teal,'start')+
    rule(53,874,654,'#c4a777')+t(53,924,'插画据两条记录绘制。色彩、姿态和构图为设计选择。',20,teal,'start')
}
function matrix(rows,p){
  let s=t(28,66,'十二条目形态采录',38,teal,'start',true)+t(28,112,'一格内的数字为采录条数，横线表示未采录。',20,teal,'start')
  const labels=['形体','头面','眼耳口','肢翼','尾部','纹色']
  s+=t(29,183,'条目',19,teal,'start')+labels.map((a,j)=>t(238+j*69,183,a,18,teal)).join('')+t(654,183,'计',19,teal)
  rows.forEach(({id,name,features},i)=>{
    const y=227+i*53,same=id===p.fox||id===p.other
    s+=group(id,rect(14,y-24,664,48,same?'#e9d6ae':'transparent',4)+t(29,y+7,name,20,teal,'start')+
      p.cells[i].map((keys,j)=>{
        const x=238+j*69
        return '<g data-keys="'+keys.join(' ')+'">'+(keys.length?rect(x-22,y-17,44,34,same&&j===4?red:teal,5):'')+t(x,y+7,keys.length||'—',20,keys.length?cream:'#807562')+'</g>'
      }).join('')+t(654,y+8,features.length,21,teal))
  })
  return s+rule(29,865,632,teal)+t(29,899,'总计',21,teal,'start')+
    p.columns.map((_,j)=>t(238+j*69,899,p.cells.flatMap(row=>row[j]).length,20,teal)).join('')+
    t(654,899,p.cells.flat(2).length,21,red)+t(29,942,'朱色标出两条“九尾”记录。纹色列含体表特征。',19,teal,'start')
}
export function panels(rows,p){
  return p.kind==='tower'?[tower(p),counts(rows,p)]:[fox(p),matrix(rows,p)]
}
