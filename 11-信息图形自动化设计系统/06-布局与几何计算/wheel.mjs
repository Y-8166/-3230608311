import assert from 'node:assert/strict'
import {xml,many} from '../05-图形创意变体/transfer/art.mjs'
import {lushu} from '../05-图形创意变体/transfer/portrait.mjs'
import {emblem} from './atlas-emblems.mjs'
import {axes,plan} from './atlas-plan.mjs'
import {polar,orbit} from './orbit.mjs'

const night='#0a3038',deep='#08272e',paper='#fff0ce',brass='#ecc481',sea='#57918d',verm='#ae4026'
const palette=['#90d8c1','#ffb26d','#a4c7f0'],dark=['#116858','#a33e23','#325e8a']
const labels=['形体','头面','眼耳口','肢翼','尾部','纹色']
const r=n=>+n.toFixed(2)
const serif='STZhongsong,STSong,SimSun,serif'
const sans='Microsoft YaHei,SimSun,sans-serif'
const text=(x,y,msg,size,color=paper,align='middle',face=sans)=>`<text x="${r(x)}" y="${r(y)}" fill="${color}" text-anchor="${align}" font-family="${face}" font-size="${size}">${xml(msg)}</text>`
const g=(x,y,body,scale=1)=>`<g transform="translate(${r(x)} ${r(y)}) scale(${scale})">${body}</g>`
const path=(d,c,w=1,fill='none')=>`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`
const circle=(x,y,rad,fill,stroke='none',w=1)=>`<circle cx="${r(x)}" cy="${r(y)}" r="${r(rad)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
const ring=(rad,c,w=1)=>circle(0,0,rad,'none',c,w)
const point=(rad,deg)=>polar(0,0,rad,deg).map(r).join(' ')
const arc=(rad,a,b,rev=0)=>`A${rad} ${rad} 0 ${Math.abs(a-b)>180?1:0} ${rev} ${point(rad,b)}`
const sweep=(rad,a,b)=>'M'+point(rad,a)+arc(rad,a,b,1)
const diamond=(x,y,size,c)=>g(x,y,path('M0-1L1 0L0 1L-1 0Z','none',0,c),size)
const tick=(a,lo,hi,c,w=1)=>path('M'+point(lo,a)+'L'+point(hi,a),c,w)
const num=i=>String(i).padStart(2,'0')
const words=s=>s.replace('9尾','九尾').replace('4目','四目').replace('4耳','四耳').replace('3足','三足')
const split=e=>e.cells.flat().map(v=>words(v.word))
export function layoutFor(entries){
  const spec={box:{x:102,y:275,w:1596,h:1596},core:277,tracks:axes.length,gap:12,minPitch:39,minChord:90,
    items:entries.map(e=>{
      const terms=split(e)
      assert(terms.length<=4&&terms.every(t=>Array.from(t).length<=3)&&Array.from(e.name.split('（')[0]).length<=3,'词项过长，请改用同征篇')
      return {key:e.id,w:170,h:terms.length>2?246:210}
    })}
  return {spec,layout:orbit(spec)}
}
function header(){
  return path('M0 0H1800V2400H0Z','none',0,night)+
    text(70,80,'南   山   经      /      形   态   采   录',28,brass,'start',serif)+
    text(61,208,'山海异形谱',128,paper,'start',serif)+
    path('M744 106h58v103h-58Z','#ed8a58',2,'#b04429')+
    text(773,149,'六',34,paper,'middle',serif)+text(773,190,'征',34,paper,'middle',serif)+
    text(1724,91,'十二条目，哪一类特征记得最多？',43,paper,'end',serif)+
    text(1723,151,'从内向外读六圈，每颗圆珠计一条特征。',28,brass,'end')+
    text(1723,198,'一格可有两条，短线表示本表未采录。',28,brass,'end')
}
function scene(){
  const sky=circle(0,0,262,'#f5dca4')+circle(0,-55,155,'#e77038')+ring(268,brass,2)+
    many(14,i=>{
      const y=i*10-46,b=r(Math.sqrt(155**2-(y+55)**2))
      return path('M-'+b+' '+y+'H'+b,'#ffb766',2)
    })
  const landscape=path('M-272 60L-218 5L-187 22L-130-28L-85 26L-40 5L76 87L161 19L207 47L271-4V290H-272Z','none',0,'#b89b63')+
    path('M-272 35L-188 101L-105 39L35 116L152 58L188 66L275 21V290H-272Z','none',0,'#53847b')+
    path('M-270 82Q-86 180 70 118T290 88V280H-270Z','none',0,'#124651')+
    many(7,i=>g(0,i*6,path('M-256 95Q-86 182 61 127T261 116',i%3?'#82b4a1':brass,1.4)))
  return '<defs><clipPath id="medal"><circle r="262"/></clipPath></defs>'+sky+
    '<g clip-path="url(#medal)">'+landscape+'</g>'+
    '<g id="lushu">'+g(-354,-140,lushu(false),.58)+'</g>'+
    text(0,203,'鹿   蜀',41,paper,'middle',serif)+ring(275,brass,1)
}
function bands(p,l){
  let s=many(7,i=>ring(277+i*l.pitch,'#426468',1.1))
  p.entries.forEach((e,i)=>{
    const a=l.phase+i*30,k=p.ranges.findIndex(q=>q.label===e.range)
    s+=tick(a-15,280,l.ring+6,sea,1.6)
    s+='<g data-sector="'+e.id+'">'
    e.cells.forEach((cells,j)=>{
      const inner=277+j*l.pitch+3,outer=inner+l.pitch-6,mid=(inner+outer)/2
      const d=sweep(outer,a-14,a+14)+'L'+point(inner,a+14)+arc(inner,a+14,a-14)+'Z'
      s+='<g data-track="'+j+'" data-ids="'+cells.map(v=>v.id).join(' ')+'">'
      s+=path(d,'none',0,cells.length?dark[k]:i%2?'#113c42':'#123941')
      if(cells.length)cells.forEach(({id},t)=>{
        const [x,y]=polar(0,0,mid,a+(t-(cells.length-1)/2)*180/Math.PI*33/mid)
        s+='<g data-mark="'+id+'">'+circle(x,y,12,paper,deep,1.5)+'</g>'
      })
      else s+=path(sweep(mid,a-1.6,a+1.6),'#8aa8a3',2.7)
      s+='</g>'
    })
    s+='</g>'
  })
  return s
}
function label(e,c,b){
  const name=e.name.split('（')[0],terms=split(e)
  let s=circle(0,-49,56,paper,c,2)+circle(0,-49,61,'none',c,1.6)+g(0,-49,emblem(e.id),.95)
  s+=text(0,51,name,40,paper,'middle',serif)
  const pair=terms.length===2?[terms]:[terms.slice(0,2),terms.slice(2)]
  s+=pair.map((line,k)=>text(0,88+k*37,line.join(' · '),26,c)).join('')
  return '<g data-label="'+e.id+'"><title>'+xml(e.name+' / '+e.range)+'</title>'+g(b.x+b.w/2,b.y+b.h/2-(terms.length>2?12:-6),s)+'</g>'
}
function disc(p,l){
  let s=circle(0,0,849,deep)+ring(850,brass,2)+ring(822,'#43706c')+
    many(240,i=>tick(i*1.5,828,i%5?833:841,i%5?sea:brass,i%5?1:2))
  s+=many(12,i=>{
    const a=l.phase+30*i-15
    return tick(a,551,800,'#285257',1.4)+diamond(...polar(0,0,812,a),6,brass)
  })
  p.ranges.forEach(({columns},i)=>{
    const a=l.phase+30*columns[0]-14.2,b=l.phase+30*columns.at(-1)+14.2
    s+=path(sweep(806,a,b),palette[i],5)+path(sweep(l.ring+10,a,b),palette[i],5)
  })
  const guide=many(6,j=>{
    const [x,y]=polar(0,0,277+(j+.5)*l.pitch,l.phase+15)
    return circle(x,y,15,deep,brass,1)+text(x,y+7,j+1,21,paper,'middle','Georgia,serif')
  })
  return s+bands(p,l)+guide+scene()
}
function margin(p,l){
  // The leaders point to the outside of one group arc each. No area encodes a count.
  const placements=[[1,80,1772,219],[2,80,342,320],[0,1720,342,40]]
  return placements.map(([i,x,y,a])=>{
    const group=p.ranges[i],side=x>900?-1:1,align=side<0?'end':'start'
    const start=l.phase+30*group.columns[0]-14.2,end=l.phase+30*group.columns.at(-1)+14.2
    assert(a>start&&a<end,'边注不在本山系弧内，请复核列序')
    const [u,v]=polar(l.cx,l.cy,862,a)

    return path('M'+x+' '+(y+22)+'h'+side*186+'L'+r(u)+' '+r(v),palette[i],2)+
      diamond(u,v,6,palette[i])+text(x,y,group.label,36,palette[i],align,serif)+
      text(x,y+63,group.columns.length+' 个条目',26,paper,align)
  }).join('')+
    text(1720,1772,'纹色一条',36,brass,'end',serif)+path('M1534 1794H1720',brass,2)+
    text(1720,1835,'鹿蜀的虎纹',26,paper,'end')
}
function summary(p){
  const total=p.entries.reduce((sum,e)=>sum+e.cells.flat().length,0)
  let s=path('M0 1940H1800V2400H0Z','none',0,paper)+
    text(72,2017,'三系六征',53,night,'start',serif)+
    text(1726,2012,'从左至右对应内圈至外圈    /    数字为采录条数',26,night,'end')
  const start=320,step=200
  const cols=labels.map((name,j)=>text(start+step*j+88,2077,(j+1)+'  '+name,28,night)).join('')
  s+=cols+text(1650,2077,'合计',28,night)
  p.ranges.forEach(({label,counts},i)=>{
    const y=2125+i*49,total=counts.reduce((a,b)=>a+b,0)
    s+='<g data-summary="'+xml(label)+'">'+diamond(85,y,11,dark[i])+text(115,y+10,label,30,dark[i],'start',serif)
    s+=counts.map((n,j)=>{
      const x=start+j*step
      return '<g data-value="'+n+'">'+path('M'+x+' '+y+'h116','#dfd0ad',13)+
        (n?path('M'+x+' '+y+'h'+r(n*116/5),dark[i],13):'')+text(x+149,y+9,n,28,night)+'</g>'
    }).join('')+text(1650,y+10,total,33,night,'middle',serif)+'</g>'
  })
  s+=path('M72 2254H1728',night,1.5)+text(115,2301,'合计',31,night,'start',serif)+
    many(6,j=>text(start+j*step+149,2300,p.ranges.reduce((n,a)=>n+a.counts[j],0),32,night))+
    text(1650,2300,total,38,verm,'middle',serif)+
    text(73,2356,'据《南山经》S01 样本。九尾计一条，无口有明文。图标仅作索引，纹色含体表。',25,night,'start')+
    text(1724,2356,'山海异形谱    /    六征环谱',25,night,'end',serif)
  return '<g id="summary" stroke-linecap="butt">'+s+'</g>'
}
export function wheel(rows){
  const p=plan([...rows].sort((a,b)=>a.特征ID<b.特征ID?-1:a.特征ID>b.特征ID?1:0))
  const {spec,layout:l}=layoutFor(p.entries)
  const surface=p.entries.flatMap(e=>e.cells[5].map(t=>[e.id,t.word]))
  assert.deepEqual(surface,[['S01-05','虎纹']],'请更新纹色边注')
  assert(rows.every(r=>r.来源ID==='S01'&&r.证据状态==='正文明记'),'须重新核对来源与状态')
  assert(p.ranges.length===3&&p.ranges.every(q=>Math.max(...q.counts)<=5),'交叉表需重新定标')
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="900mm" height="1200mm" viewBox="0 0 1800 2400" stroke-linecap="round" stroke-linejoin="round"><title>山海异形谱 · 六征环谱</title><desc>十二个等角扇区代表十二个条目，六圈由内到外为基本形体、头面、眼耳口、肢翼、尾部、纹色与体表。按珠数计录，不读面积。底表按山系汇总同一批特征。</desc>'+
    header()+margin(p,l)+g(l.cx,l.cy,disc(p,l))+p.entries.map((e,i)=>label(e,palette[p.ranges.findIndex(q=>q.label===e.range)],l.blocks[i])).join('')+summary(p)+'</svg>\n'
  return {svg,spec,layout:l,entries:p.entries}
}
