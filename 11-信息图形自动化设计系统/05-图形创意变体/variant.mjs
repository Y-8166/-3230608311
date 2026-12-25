// Three constrained, editable SVG structures. Units and order are never inferred from appearance.
import assert from 'node:assert/strict'
const paper='#f9f6ee', black='#263339', night='#101b24', gold='#e2b777', pale='#f8ebcf', jade='#81bcb1', red='#f08c68'
const series=[gold,jade,red,'#a4bdd9','#e3b4cf','#b2c695']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const n=x=>+x.toFixed(3)
const xy=a=>a.map(n).join(',')
const list=(count,f)=>Array.from({length:count},(_,i)=>f(i)).join('')
const pad=i=>String(i).padStart(2,'0')
const path=(d,color,w=1,fill='none',opacity=1)=>`<path d="${d}" stroke="${color}" stroke-width="${w}" fill="${fill}" opacity="${opacity}"/>`
const circle=(x,y,r,stroke,fill='none',w=1)=>`<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
const txt=(x,y,s,size,color,anchor='middle',serif=false)=>`<text x="${n(x)}" y="${n(y)}" font-size="${size}" text-anchor="${anchor}" fill="${color}"${serif?' font-family="STSong, SimSun, serif" font-weight="bold"':''}>${esc(s)}</text>`
const group=(id,content)=>'<g id="'+id+'">'+content+'</g>'
const diamond=(x,y,r,c)=>path('M'+x+' '+(y-r)+'l'+r+' '+r+' -'+r+' '+r+' -'+r+' -'+r+'Z','none',0,c)
const polar=(x,y,r,a)=>[x+r*Math.sin(a*Math.PI/180),y-r*Math.cos(a*Math.PI/180)]
const arc=(x,y,r,a,b)=>'M'+xy(polar(x,y,r,a))+' A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+xy(polar(x,y,r,b))
const rays=(x,y,a,b,r,R,c,w)=>path('M'+xy(polar(x,y,r,a))+'L'+xy(polar(x,y,R,b)),c,w)
function cloud(x,y,k,flip=false){
  return '<g transform="translate('+x+' '+y+') scale('+(flip?-k:k)+' '+k+')" opacity=".46">'+
    path('M0 0H93C144 0 128 -45 104 -33C88 -25 105 -10 115 -22M18 7H106C157 7 145 -52 115 -46C96 -62 70 -53 69 -34C53 -39 40 -27 39 -15H5M37 14H190M58 20H143M0 -8H64C93 -8 93 -31 79 -27',gold,1.4)+'</g>'
}
function frame(spec,theme,body){
  const {title,subtitle,folio,caption,height:h}=spec
  const fg=theme?pale:black,accent=theme?gold:'#455c62',line=theme?'#6c5941':'#bdbbb2'
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="'+h+'" viewBox="0 0 1280 '+h+'" role="img" aria-labelledby="title description" font-family="Microsoft YaHei, sans-serif" stroke-linejoin="round" stroke-linecap="round">'+
    '<title id="title">'+esc(title)+'</title><desc id="description">'+esc(subtitle+'。'+caption)+'</desc>'+
    '<rect width="1280" height="'+h+'" fill="'+(theme?night:paper)+'"/>'+
    group('heading',txt(58,56,'西游妖魔二十录   /   '+folio,18,accent,'start')+
      txt(1222,56,theme?'主题变体    /    '+spec.level:'基础图    /    L0',17,accent,'end')+
      path('M58 78H1222',line)+txt(58,146,title,48,fg,'start',true)+txt(1222,142,subtitle,21,fg,'end'))+
    body+group('source',path('M58 '+(h-70)+'H1222',line)+txt(58,h-30,caption,18,fg,'start')+
      txt(1222,h-30,'研究试样   ·   待复核',16,accent,'end'))+'</svg>\n'
}
function dial(units,theme,spec){
  assert.equal(units.length,20)
  const groups=[...new Set(units.map(u=>u.group))]
  assert.equal(groups.length,6)
  const counts=groups.map(g=>units.filter(u=>u.group===g).length)
  assert.deepEqual(units.map(u=>u.group),groups.flatMap((g,i)=>Array(counts[i]).fill(g)),'同类星位须连续')
  const cx=640,cy=536,r=305
  let art='',data=''
  if(theme){
    art+=cloud(48,193,.64)+cloud(1232,193,.64,true)
    for(const size of [115,126,216,225,272,339,347])art+=circle(cx,cy,size,'#68573f')
    art+=list(180,i=>rays(cx,cy,i*2,i*2,325,i%9?330:338,i%9?'#766047':gold,i%9?1:2))
    art+=list(20,i=>{
      const a=i*18
      const poly=[polar(cx,cy,132,a-8),polar(cx,cy,i%5===0?211:191,a),polar(cx,cy,132,a+8),polar(cx,cy,142,a)]
      return path('M'+poly.map(xy).join('L')+'Z','#866c45',1,i%5?'#1b2c35':'#483f34')+
        rays(cx,cy,a,a,146,187,gold,1)+rays(cx,cy,a,a,277,321,'#876c49',1)+
        path(arc(cx,cy,203,a+6,a+12),gold,1)
    })
    let pos=0
    groups.forEach((g,i)=>{
      const a=pos*18,b=(pos+counts[i])*18
      art+=path(arc(cx,cy,257,a+1,b-1),series[i],6)+path(arc(cx,cy,244,a+1,b-1),series[i],1)
      pos+=counts[i]
    })
    const top=counts.indexOf(Math.max(...counts))
    assert.equal(counts.filter(v=>v===counts[top]).length,1,'并列峰值需重做盘心')
    data+=txt(cx,cy-44,groups[top]+'占样本',19,pale)+txt(cx,cy+23,counts[top]*5+'%',62,gold)+
      txt(cx,cy+63,counts[top]+' / 20 位',20,pale)
    data+=diamond(cx,179,5,gold)
  }
  units.forEach(({no,name,group:g},i)=>{
    assert(no===pad(i+1)&&name.length<=6&&g.length<=3)
    const color=theme?series[groups.indexOf(g)]:black
    const right=i<10,side=right?1:-1
    const [x,y]=theme?polar(cx,cy,r,9+i*18):[right?110:704,235+(i%10)*64]
    const rowY=theme?237+(right?i:19-i)*66:y
    const start=theme?(right?1010:270):x+48
    const anchor=theme&&!right?'end':'start'
    const gx=theme?cx+side*573:x+428
    const [ax,ay]=polar(cx,cy,350,9+i*18)
    if(theme)data+=path('M'+xy(polar(cx,cy,327,9+i*18))+' L'+xy([ax,ay])+' L'+(cx+side*355)+' '+rowY+' H'+(cx+side*360),'#927751',1)
    else art+=path('M'+(x-35)+' '+(y+31)+'h505','#d8d5ca')
    data+=group('unit-'+no,circle(x,y,19,color,theme?night:paper,2)+txt(x,y+6,no,17,color)+
      txt(start,rowY+8,name,23,theme?pale:black,anchor,true)+txt(gx,rowY+7,g,19,color,theme?'middle':'end'))
  })
  data+=list(6,i=>txt(145+198*i,949,groups[i]+'  '+counts[i]+' 位',22,theme?series[i]:black))
  return frame(spec,theme,group('ornament',art)+group('marks',data))
}

function leaf(x,y,a,k){
  return '<g transform="translate('+x+' '+y+') rotate('+a+') scale('+k+')">'+
    path('M-17 6Q-13 -10 19 -5Q8 12 -17 6Z',gold,1,'#92683f')+path('M-24 10L14 -4',gold)+'</g>'
}
function palm(){
  const x=598,y=525
  let s=path('M571 545Q527 562 492 582L502 594Q530 569 583 551Z',gold,2,'#be8746')
  s+=path('M568 546Q520 475 565 444Q598 413 628 427Q698 395 757 431Q751 488 702 522Q665 548 607 537Q592 559 568 546Z',gold,2,'#214747')
  const vein=t=>[558+156*t+43*t*t,553-186*t+64*t*t]
  s+=list(15,i=>{
    const [u,v]=vein(.17+.051*i),x=556+10*i,y=458-27*Math.sin(i*Math.PI/16)
    return path('M'+xy([u,v])+'Q'+xy([u-10,v-25])+' '+xy([x,y]),jade,1.15,'none',.82)
  })
  s+=list(15,i=>{
    const [u,v]=vein(.18+.05*i),x=588+10*i,y=530-62*(i/14)**3
    return path('M'+xy([u,v])+'Q'+xy([u+13,v+8])+' '+xy([x,y]),jade,1.2)
  })
  return '<g transform="rotate(-8 '+x+' '+y+')">'+s+path('M558 553Q636 460 757 431',gold,3)+
    path('M502 592Q475 607 461 574T398 564Q445 532 474 566T502 592',red,2,'#903e30')+'</g>'
}
function wind(steps,theme,spec){
  assert(steps.length===6&&steps[0].chapter===null)
  const fg=theme?pale:black,accent=theme?gold:'#435556'
  const pts=theme?[[188,321],[612,321],[1036,321],[1036,680],[612,680],[188,680]]:
    steps.map((_,i)=>[228,222+i*104])
  let art='',data=''
  if(theme){
    art+=list(8,i=>path('M40 '+(516+i*6)+'C174 '+(410+i*3)+' 207 '+(596+i*5)+' 358 '+(478+i*7)+'S563 '+(409+i*7)+' 649 '+(463+i*5)+' Q817 '+(554+i*5)+' 876 '+(470+i*4),jade,1,'none',.36))
    art+=path('M62 491C247 369 301 586 403 473C490 374 322 363 337 427C348 466 402 424 370 408',jade,2)+
      path('M697 523C760 570 862 572 865 504C866 458 802 465 810 502C816 523 845 506 831 493',jade,2)+
      leaf(150,455,20,.9)+leaf(284,541,-18,.65)+leaf(778,440,5,.66)+leaf(81,576,-22,.5)+palm()
  }
  pts.forEach(([x,y],i)=>{
    const {no,name,action,chapter}=steps[i]
    assert(no===pad(i)&&name.length<=4&&action.length<=9)
    if(i){
      const [px,py]=pts[i-1]
      let d,lx,ly,tx,ty,rotation
      if(!theme){
        d='M'+px+' '+(py+35)+'V'+(y-46)
        lx=773;ly=y-6;tx=x;ty=y-46;rotation=90
      }else if(i===3){
        d='M1108 321 C1270 321 1270 680 1125 680'
        lx=1040;ly=483;tx=1125;ty=680;rotation=180
        art+=list(5,j=>path('M1108 '+(335+j*6)+' C'+(1244-j*7)+' 325 '+(1244-j*7)+' 665 1125 '+(664-j*5),gold,1,'none',.4))
      }else{
        const dir=i<3?1:-1
        lx=(px+x)/2;ly=i<3?214:764;tx=x-89*dir;ty=y;rotation=dir>0?0:180
        const start=px+dir*72
        d='M'+start+' '+py+' C'+(start+dir*82)+' '+(py-85*dir)+' '+(tx-dir*82)+' '+(ty+85*dir)+' '+(tx-23*dir)+' '+ty+' H'+tx
        art+=list(5,j=>path('M'+start+' '+(py+dir*(j*4+6))+' C'+(start+dir*82)+' '+(py-dir*(79-j*7))+' '+(tx-dir*82)+' '+(ty+dir*(91+j*4))+' '+tx+' '+(ty+dir*(j*4+6)),gold,1,'none',.44))
      }
      data+=group('edge-'+no,path(d,accent,3)+
        '<path transform="translate('+tx+' '+ty+') rotate('+rotation+')" d="M-4 -8L14 0L-4 8Z" fill="'+accent+'"/>'+
        txt(lx,ly,no+'   /   第'+chapter+'回',18,accent)+txt(lx,ly+31,action,22,fg))
    }
    if(theme)art+=path(arc(x,y,68,20,330),i?gold:red,1)
    data+=group('holder-'+no,circle(x,y,theme?61:30,i?accent:theme?red:black,theme?'#172d35':paper,2)+
      txt(x,theme?y-12:y+6,i?no:'起',theme?18:17,theme?gold:black)+
      txt(theme?x:x+76,theme?y+21:y+8,name,theme?23:24,fg,theme?'middle':'start',true))
  })
  return frame(spec,theme,group('ornament',art)+group('marks',data))
}
function pagoda(cells,theme,spec){
  assert.equal(cells.length,100)
  const ink=theme?pale:black,stroke=theme?gold:'#435556'
  let art='',data=''
  if(theme){
    art+=circle(640,369,187,'none','#40352a')+circle(640,369,195,'#876b44')
    art+=cloud(65,230,.83)+cloud(1215,230,.83,true)
    art+='<g transform="translate(0 -12)">'+path('M640 180V242M625 224H655M620 237H660M632 203H648',gold,3)+diamond(640,191,7,gold)
    art+=path('M640 241Q555 293 275 267Q370 321 640 305Q910 321 1005 267Q725 293 640 241Z',gold,2,'#253338')
    art+=path('M275 267Q394 316 640 294Q886 316 1005 267',gold,1.6)+'</g>'
    art+=path('M48 1081L205 1027L261 1029L346 928L559 1081M760 1081L937 932L994 992L1062 991L1232 1081','none',0,'#1c363c')
    art+=path('M55 1081L148 1016L230 1050L355 977L486 1081M820 1081L978 978L1133 1052L1184 1010L1232 1081','none',0,'#2d4949')
  }
  data+=txt(149,322,'回次',18,stroke)+txt(1131,322,'件数',18,stroke)+list(10,j=>txt(352+j*64,322,pad(j+1),17,ink))
  const fill=theme?gold:'#49616a'
  for(let i=0;i<10;i++){
    const y=364+71*i,edge=280-i*8
    if(theme){
      art+=path('M310 '+(y-29)+'H970V'+(y+29)+'H310Z','#6c5841',1,night)
      art+=path('M'+edge+' '+(y+17)+'Q302 '+(y+34)+' 382 '+(y+31)+'H898Q978 '+(y+34)+' '+(1280-edge)+' '+(y+17)+'L'+(1256-edge)+' '+(y+38)+'H'+(edge+24)+'Z',gold,1.3,'#3b3b33')
      for(const x of [edge+23,1257-edge])art+=diamond(x,y+43,4,gold)
    }
    const total=cells.slice(i*10,i*10+10).flatMap(d=>d.events).length
    data+=group('row-'+i,txt(149,y+7,pad(10*i+1)+'–'+pad(i*10+10),20,ink)+txt(1131,y+8,total,24,ink))
    for(let j=0;j<10;j++){
      const a=cells[i*10+j],x=352+64*j,k=a.events.length
      assert(a.chapter===i*10+j+1&&k>=0&&k<=2,'仅支持每回零至两件')
      const rect=(x,y,w,h,fg,line)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fg+'" stroke="'+line+'"/>'
      data+=group('chapter-'+a.chapter,rect(x-23,y-23,46,46,k?fill:theme?'#1d313b':'#ecebe4',k?fill:theme?'#53636a':'#c3c7c3')+
        (k===2?path('M'+(x-23)+' '+(y+23)+'l46 -46',theme?night:paper,3):'')+
        (k===2?txt(x-10,y-5,'1',15,theme?night:paper)+txt(x+10,y+16,'1',15,theme?night:paper):
          txt(x,y+7,k||'·',20,k?theme?night:paper:theme?'#899aa0':'#737777')))
    }
  }
  if(theme)art+=path('M282 1059H998M263 1067H1017M246 1075H1034',gold,2)
  data+=txt(640,1123,'每格一回，左起顺读　　·  未选录　　1  一件　　斜分一格  两件',20,ink)
  return frame(spec,theme,group('ornament',art)+group('marks',data))
}
export function draw(input,spec,theme=true){
  const profiles={dial:[1060,'L2'],wind:[920,'L2'],pagoda:[1220,'L3']}
  assert(typeof spec.type==='string'&&Object.hasOwn(profiles,spec.type))
  assert.deepEqual([spec.height,spec.level],profiles[spec.type])
  const label=(s,max)=>assert(typeof s==='string'&&s.trim()&&s.length<=max&&!/[\p{Cc}\p{Cf}\p{Cs}\ufffe\uffff]/u.test(s),'标签非法或超出模板容量')
  label(spec.title,13);label(spec.subtitle,25);label(spec.caption,49);label(spec.folio,30)
  if(spec.type==='dial')for(const u of input){label(u.name,6);label(u.group,3)}
  if(spec.type==='wind')for(const u of input){label(u.name,4);label(u.action,9)}
  return ({dial,wind,pagoda})[spec.type](input,theme,spec)
}
