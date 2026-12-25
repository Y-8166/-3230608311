import assert from 'node:assert/strict'
import {path,oval,many,xml} from '../05-图形创意变体/transfer/art.mjs'
import {plan,axes} from './atlas-plan.mjs'
import {landscape} from './atlas-landscape.mjs'
import {emblem} from './atlas-emblems.mjs'
const paper='#f6ebcf',deep='#092d36',jade='#1c6262',red='#aa3722',gold='#f1c780',ink='#143c3c'
const serif='STZhongsong,STSong,SimSun,serif'
const sans='Microsoft YaHei,SimSun,sans-serif'
const tx=(x,y,t,z,c=ink,align='start',font=sans,space=0)=>'<text x="'+x+'" y="'+y+'" font-family="'+font+'" fill="'+c+'" text-anchor="'+align+'" font-size="'+z+'" letter-spacing="'+space+'">'+xml(t)+'</text>'
const mid=(x,y,t,z,c=ink,font=serif)=>tx(x,y,t,z,c,'middle',font)
const at=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>'
const line=(d,c=ink,w=1.5)=>path(d,'none',c,w)
const dot=(x,y,r,c)=>oval(x,y,r,r,c)
const ring=(x,y,r,c,w)=>oval(x,y,r,r,'none',c,w)
const box=(x,y,w,h,c,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+c+'"/>'
const diamonds=(x,y,r,c)=>at(x,y,path('M0-'+r+'L'+r+' 0L0 '+r+'L-'+r+' 0Z',c))
const col=i=>232+129*i
const colors=[jade,'#a64b22','#3e5272']
function masthead(){
  return tx(85,100,'南 山 经    ·    异 兽 形 态 采 录',30,gold,'start',serif,4)+
    tx(72,255,'山海异形谱',150,paper,'start',serif,6)+
    box(891,121,68,126,'#bf4528',8)+line('M899 129H951V239H899Z',paper,1.8)+
    mid(925,177,'南',41,paper,'KaiTi,SimSun')+mid(925,225,'山',41,paper,'KaiTi,SimSun')+
    tx(1712,99,'三组山系   /   十二条目   /   三十三条特征',28,gold,'end',serif)+
    tx(1712,186,'同为白首，形有何异？',48,paper,'end',serif)+
    tx(1712,231,'鹿蜀形似马，瞿如形似鵁。',29,paper,'end')+
    tx(1712,278,'沿弧线找到两者，再读形态。',29,paper,'end')
}
function callouts(p){
  // Coordinate anchors follow the unmodified horse at a single scale.
  const items=[
    [0,459,230,140,740,310,740],
    [1,345,152,120,360,310,360],
    [2,860,182,1600,715,1554,715],
    [3,602,205,896,933,935,816]
  ]
  const own=p.entries.find(a=>a.id===p.focus).cells.flat()
  const order=['马形','白首','赤尾','虎纹']
  return '<g id="pointers">'+items.map(([index,u,v,x,y,a,b])=>{
    const word=order[index],item=own.find(i=>i.word===word)
    assert(item)
    const cx=u*1.95-284,cy=v*1.95+235
    const d='M'+cx+' '+cy+'L'+a+' '+b+'L'+(x+36)+' '+y
    return '<g data-source="'+item.id+'">'+line(d,deep,6)+line(d,gold,2.3)+dot(cx,cy,12,deep)+ring(cx,cy,13,paper,2.5)+dot(cx,cy,5,gold)+
      box(x-22,y-44,122,66,deep,32)+mid(x+39,y,word,36,paper)+'</g>'
  }).join('')+'</g>'
}
function connectors(p){
  const palette={'人面':'#286d6f','白首':red,'九尾':'#915b16','四耳':'#286d6f','羊形':'#99492a'}
  const starts=1392
  const runs=p.links.map(e=>{
    const [first,last]=[e.cols[0],e.cols.at(-1)]
    const tall=last-first>1
    const y=tall?1236:1327
    const nodes=e.cols.map(i=>{
      const x=col(i)
      const offset=i===first?(tall?0:15):i===last?(tall?-4:-15):22
      return x+offset+(e.label==='羊形'?-10:0)
    })
    const center=(nodes[0]+nodes.at(-1))/2-(e.label==='羊形'?5:0)
    const connections=nodes.map((x,j)=>{
      const bend=Math.min(54,Math.abs(center-x)*.65)
      const dir=Math.sign(center-x)
      const d='M'+x+' '+starts+'V'+(y+bend)+'Q'+x+' '+y+' '+(x+dir*bend)+' '+y+'H'+center
      return '<g data-target="'+p.entries[e.cols[j]].id+'">'+line(d,palette[e.label],4)+dot(x,starts,7,palette[e.label])+'</g>'
    }).join('')
    return '<g data-link="'+e.label+'">'+connections+box(center-39,y-24,78,48,palette[e.label],24)+
      mid(center,y+10,e.label,29,'#fff6db')+'</g>'
  })
  return '<g id="shared">'+tx(81,1219,'同征五组',54,ink,'start',serif)+
    tx(82,1280,'沿弧线找相同特征，',26,jade)+tx(82,1321,'沿列向下查原词。',26,jade)+
    tx(1716,1163,'鹿蜀',62,red,'end',serif)+tx(1716,1213,'首列山系   ·   杻阳山',27,ink,'end')+
    runs.join('')+'</g>'
}
function chart(p){
  let out=''
  const y0=1620,step=74
  p.entries.forEach((e,i)=>{
    const x=col(i),chosen=e.id===p.focus
    out+='<g data-entry="'+e.id+'">'
    if(chosen)out+=box(x-60,1397,120,646,'#eed3a6',60)
    const code=e.id.slice(-2)
    out+=at(x,1461,emblem(e.id))+mid(x,1549,e.name.split('（')[0],33,chosen?red:ink)+
      mid(x,1581,code,21,chosen?red:jade,'Georgia,serif')
    e.cells.forEach((cells,j)=>{
      const cy=y0+step*j+14
      out+='<g data-axis="'+axes[j]+'" data-features="'+cells.map(a=>a.id).join(' ')+'">'
      if(!cells.length)out+=line('M'+(x-10)+' '+cy+'h20','#988f75',2.3)
      cells.forEach(({word,id},k)=>{
        const edge=p.links.find(a=>a.ids.includes(id))
        const yy=cy+9+(cells.length===2?(k?18:-18):0)
        if(edge)out+=diamonds(x-Array.from(word).length*13-9,yy-9,4.5,red)
        out+=mid(x,yy,word,cells.length>1?24:26,edge||chosen?red:ink,sans)
      })
      out+='</g>'
    })
    out+='</g>'
  })
  out+=mid(107,1478,'条目',26,jade)+mid(107,1533,'部位',26,jade)+line('M80 1496h54',jade)
  axes.forEach((a,j)=>{
    const y=y0+step*j+14
    const count=p.entries.reduce((v,e)=>v+e.cells[j].length,0)
    out+=line('M76 '+(y-37)+'H1724','#aeaa8b',1)+mid(119,y+9,['形体','头面','眼耳口','肢翼','尾部','纹色'][j],26,ink,serif)+
      mid(1710,y+10,count,30,red,'Georgia,serif')
  })
  out+=mid(1710,1566,'条',23,jade)+line('M76 2041H1724',ink,2)
  p.ranges.forEach(({columns,label,counts},i)=>{
    const a=col(columns[0])-55,b=col(columns.at(-1))+55,c=(a+b)/2
    const n=counts.reduce((v,k)=>v+k,0)
    out+=line('M'+a+' 2054v10H'+b+'v-10',colors[i],2.2)+diamonds(c,2064,7,colors[i])+
      mid(c,2111,label+'  ·  '+n+' 条',31,colors[i])+
      '<g data-range="'+label+'">'+many(n,j=>at(c+(j-(n-1)/2)*29,2150,
        path('M-19 17L-5-4L0-15L7-5L18 17Z',colors[i],paper,1)+
        path('M0-11L3-3L13 14L7 10L3 14Z',paper)+
        line('M-11 12L-5 3M-7 13L-3 7',paper,1.2)))+'</g>'
  })
  return '<g id="traits">'+out+'</g>'
}
export function render(rows){
  const p=plan(rows)
  assert.deepEqual(p.links.map(h=>h.label).sort(),['九尾','人面','四耳','白首','羊形'].sort())
  const border=many(4,i=>'<g transform="translate('+(i%2?1800:0)+' '+(i>1?2400:0)+') scale('+(i%2?-1:1)+' '+(i>1?-1:1)+')">'+
    line('M31 152V31H152M44 100V44H100M57 71V57H71',i>1?jade:gold,3)+'</g>')
  const foot=line('M78 2202H1722',deep,2)+tx(82,2261,'一峰代表一条特征。九尾计一条，横线表示本表未采录。',27,ink)+
    diamonds(1004,2251,6,red)+tx(1024,2261,'同征词',27,red)+tx(1719,2261,'图标仅作索引，编号取条目末两位。',25,ink,'end')+
    tx(82,2320,'据《南山经》形态采录表 S01。形体指基本形体，纹色含体表。仅比较当前样本。',25,jade)+
    tx(1719,2320,'山海异形谱     /     同征篇',26,jade,'end',serif)
  return {plan:p,svg:'<svg xmlns="http://www.w3.org/2000/svg" width="900mm" height="1200mm" viewBox="0 0 1800 2400" stroke-linecap="round" stroke-linejoin="round"><title>山海异形谱 · 同征篇</title><desc>从鹿蜀的白首找到瞿如，再对照十二条目的六类形态。</desc>'+
    box(0,0,1800,2400,paper)+landscape()+masthead()+callouts(p)+connectors(p)+chart(p)+foot+border+'</svg>\n'}
}
