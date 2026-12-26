import assert from 'node:assert/strict'
import {focusPlan} from '../05-图形创意变体/transfer/focus.mjs'
import {axes} from './atlas-plan.mjs'
import {channels} from './alluvial.mjs'
import {emblem} from './atlas-emblems.mjs'
import {xml,many} from '../05-图形创意变体/transfer/art.mjs'

const ink='#0b3339',paper='#fff2d7',gold='#eac181',rust='#b73822'
const colors={'南次二经':'#73c9a7','南次三经':'#83b0e2','首列山系':'#ff9253'}
const song='STZhongsong,STSong,SimSun,serif',sans='Microsoft YaHei,SimSun,sans-serif'
const n=v=>+v.toFixed(3)
const tx=(x,y,label,size,c=ink,anchor='middle',face=song)=>`<text x="${n(x)}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${anchor}" font-family="${face}">${xml(label)}</text>`
const shape=(d,c='none',s='none',w=1)=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`
const dot=(x,y,r,c,s='none',w=1)=>`<circle cx="${n(x)}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`
const move=(x,y,part,scale=1)=>`<g transform="translate(${n(x)} ${y}) scale(${scale})">${part}</g>`
const line=(x,y,w,c,z=1)=>shape('M'+n(x)+' '+y+'h'+n(w),'none',c,z)
const num=q=>String(q).padStart(2,'0')

function landscape(){
  const sun=dot(1334,342,274,'#e45e32')+dot(1334,342,287,'none','#d77945',1.6)+
    many(22,i=>{
      const d=8*i,b=Math.sqrt(274**2-d*d)
      return line(1334-b,342+d,b*2,'#f59858',1+i*.15)
    })
  function peak(x,y,w,h,body,lit,edge){
    const p=shape('M-104 104L-83 80L-70 78L-34 27L-19 20L0 0L14 19L22 20L43 52L53 56L105 104Z',body)+
      shape('M0 0L14 19L22 20L43 52L53 56L96 101L61 83L53 74L40 70L26 51L17 48L10 31L2 23L-9 29Z',lit)+
      shape('M-70 78L-34 27L-19 20L-40 59L-52 64L-64 85Z',lit)+
      many(9,i=>shape('M'+(-8-i*4)+' '+(33+i*4)+'l-12 21-6 2-14 24','none',edge,.44))
    return `<g transform="translate(${x} ${y}) scale(${w/200} ${h/100})">${p}</g>`
  }
  const ridge=[
    [-95,390,880],[254,332,735],[474,380,510],[834,357,880],[1096,280,670],[1398,365,805],[1730,259,806]
  ].map(([x,y,w])=>peak(x,y,w,640-y,'#d4b581','#efd395','#eed9aa')).join('')+
  [[-26,333,776],[340,407,707],[685,351,742],[904,396,657],[1214,369,780],[1563,301,740],[1830,406,630]]
    .map(([x,y,w])=>peak(x,y,w,653-y,'#488480','#7ea58c','#93b49a')).join('')+
  [[15,460,730],[311,359,767],[534,449,621],[821,380,686],[1133,430,835],[1446,353,819],[1752,418,655]]
    .map(([x,y,w])=>peak(x,y,w,658-y,'#154c50','#31695f','#5b9078')).join('')
  const birds=[[990,120,1.1],[1060,155,.62],[1120,98,.42],[910,185,.5]].map(([x,y,k])=>
    move(x,y,shape('M-50-12Q-13-14 0 1Q11-15 48-24Q14-9 2 12Q-21-8-50-12Z',ink),k)).join('')
  const clouds=many(5,i=>move(0,i*8,shape('M-10 417Q195 459 390 428T780 462T1280 432T1880 450','none','#e3be7d',i?1:2)))
  return sun+birds+ridge+clouds+shape('M0 510Q132 487 266 508T604 493T950 505T1310 499T1800 473V2400H0Z',ink)+
    many(5,i=>move(0,-i*5,shape('M0 510Q132 487 266 508T604 493T950 505T1310 499T1800 473','none',i?'#94b999':gold,i?1:3)))
}
function heading(){
  return shape('M0 0H1800V2400H0Z',paper)+landscape()+
    tx(76,88,'南 山 经    /    形 态 采 录     ·     三 脉 分 流',34,rust,'start')+
    tx(64,232,'山海异形谱',146,ink,'start')+
    tx(76,302,'十二条目都记了形体，只有鹿蜀记了虎纹。',31,ink,'start',sans)+
    tx(1334,227,'三十三条',53,paper)+tx(1334,281,'形 态 记 录',31,paper)
}
// The same easing function at both edges keeps the horizontal slice width constant.
export function ribbon(a,b,y,z,u){
  const m=(y+z)/2
  return 'M'+n(a)+' '+y+'C'+n(a)+' '+m+' '+n(b)+' '+m+' '+n(b)+' '+z+'h'+u+
    'C'+n(b+u)+' '+m+' '+n(a+u)+' '+m+' '+n(a+u)+' '+y+'Z'
}
export function rivers(rows){
  assert.equal(rows.length,33)
  const sorted=[...rows].sort((a,b)=>a.特征ID<b.特征ID?-1:a.特征ID>b.特征ID?1:0)
  focusPlan(sorted,'S01-05')
  assert(sorted.every(a=>a.来源ID==='S01'&&a.证据状态==='正文明记'))
  assert.deepEqual(sorted.filter(a=>a.展示列===axes[5]).map(a=>a.展示词),['虎纹'])
  assert.equal(new Set(sorted.filter(a=>a.展示列===axes[0]).map(a=>a.条目ID)).size,12)
  const lookup=new Map(sorted.map(a=>[a.特征ID,a]))
  const layout=channels(sorted.map(a=>({id:a.特征ID,member:a.条目ID,group:a.山系,sink:a.展示列})),axes)
  const {sources,stations,targets,paths,unit}=layout
  assert.equal(stations.length,12)
  assert.deepEqual(sources.map(a=>a.key).sort(),Object.keys(colors).sort())
  let s=heading()
  for(const a of sources){
    const total=stations.filter(m=>paths.some(p=>p.member===m.key&&p.group===a.key)).length
    s+=tx(a.x,587,a.key,54,colors[a.key])+tx(a.x,644,total+' 个条目   /   '+a.count+' 条特征',30,paper,'middle',sans)
  }
  for(const p of paths){
    const a=lookup.get(p.id)
    s+='<g data-route="'+xml(p.id)+'"><title>'+xml([p.group,a.展示名,a.展示词,p.sink].join(' · '))+'</title>'+
      shape(ribbon(p.from,p.via,683,923,unit),colors[p.group],ink,1.7)+
      shape(ribbon(p.via,p.to,1280,1820,unit),colors[p.group],ink,1.7)+'</g>'
  }
  for(const m of stations){
    const own=paths.filter(p=>p.member===m.key),record=lookup.get(own[0].id),c=colors[record.山系]
    const expected=['九尾狐（通称）','猼訑','长右','䍺','鹿蜀','旋龟','虎蛟','彘','赤鱬','瞿如','颙（顒）','鴸']
    assert(/^S01-(0[1-9]|1[0-2])$/.test(m.key)&&record.展示名===expected[+m.key.slice(-2)-1],'图标与名称不符')
    const name=record.展示名.split('（')[0],x=m.x
    assert(own.length<=4&&own.every(v=>lookup.get(v.id).展示名===record.展示名))
    s+='<g data-member="'+m.key+'">'+dot(x,961,57,paper,c,4)+move(x,961,emblem(m.key),.94)+
      tx(x,1068,name,37,paper)+tx(x,1110,num(m.count)+' 条',25,c,'middle',sans)
    own.forEach((v,i)=>{
      const item=lookup.get(v.id)
      assert(Array.from(item.展示词).length<=3)
      const y=1154+32*i
      s+='<g data-term="'+xml(v.id)+'">'+tx(x,y,item.展示词,23,paper,'middle',sans)+'</g>'
    })
    s+='</g>'
  }
  for(const t of targets){
    s+=tx(t.x,1885,t.key,39,paper)+tx(t.x,1979,t.count,83,gold,'middle','Georgia,serif')
  }
  s+=line(72,2016,1656,'#54817d',1.8)
  for(const [i,src] of sources.entries()){
    const y=2075+54*i
    s+=dot(83,y-9,8,colors[src.key])+tx(107,y,src.key,26,colors[src.key],'start')
    for(const t of targets){
      const count=paths.filter(p=>p.group===src.key&&p.sink===t.key).length
      s+='<g data-bin="'+xml(src.key+'|'+t.key)+'">'+tx(t.x,y,count,31,paper,'middle',sans)+'</g>'
    }
  }
  s+=line(72,2224,1656,gold,2)+
    tx(72,2288,'每条色带对应一条采录。颜色区分山系，交叉处各自延续。',31,paper,'start',sans)+
    tx(72,2349,'据《南山经》S01 样本。九尾计一条，0 表示此组未采录。图中位置不表示地理方位。',25,gold,'start',sans)+
    tx(1728,2349,'山海异形谱    /    三脉分流',26,gold,'end')
  return {layout,svg:'<svg xmlns="http://www.w3.org/2000/svg" width="900mm" height="1200mm" viewBox="0 0 1800 2400"><title>山海异形谱 · 三脉分流</title><desc>三十三条记录自上向下按山系、条目、部位分组。色带表示归属，末端的数字为记录数。</desc>'+s+'</svg>\n'}
}

