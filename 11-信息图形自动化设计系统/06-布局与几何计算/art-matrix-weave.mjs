import assert from 'node:assert/strict'
import {text,path,xml,ink,green,rust} from '../05-图形创意变体/transfer/art.mjs'

// S01 山系织谱：经线＝6 个部位类别、纬线＝12 个条目；一枚织印＝一条特征记录。
// 底纹是定位结构，不是关系线；朱色只标出鹿蜀这一参照条目，不编码吉凶或强弱。
const W=1632,H=700,cream='#fbf4e5',thread='#8aab95',gold='#c6a66e',pale='#f3e5c1'
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
const label=(x,y,v,z,c=ink,align='start',serif=false)=>text(x,y,v,z,c,align,serif)
const mid=(x,y,v,z,c=ink,serif=false)=>label(x,y,v,z,c,'middle',serif)
const line=(x,y,w,c=thread,t=1)=>path('M'+x+' '+y+'h'+w,'none',c,t)
const diamond=(x,y,r,c)=>path('M'+x+' '+(y-r)+'l'+r+' '+r+'-'+r+' '+r+'-'+r+' -'+r+'Z',c)

function stamp(x,y,word,accent){
  // All stamps have exactly the same size. Double-feature cells contain two separate stamps.
  const w=96,h=32,left=x-w/2,top=y-h/2,cut=5,c=accent?rust:pale
  return path('M'+(left+cut)+' '+top+'H'+(left+w-cut)+'l'+cut+' '+cut+'v'+(h-2*cut)+
    'l-'+cut+' '+cut+'H'+(left+cut)+'l-'+cut+' -'+cut+'v-'+(h-2*cut)+'Z',c)+
    line(left+5,top+3,w-10,accent?'#db9270':'#d5bc83',1)+
    mid(x,y+8,word,24,accent?cream:ink)
}

export function weaveMatrix(rows,w=W,h=H){
  assert(Number.isFinite(w)&&Number.isFinite(h)&&Math.min(w/W,h/H)>=.8,'织谱模块需要足够的版面')
  const axes=['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表']
  const ids=[...new Set(rows.map(r=>r.条目ID))]
  const mountains=[...new Set(rows.map(r=>r.山系))]
  const subjects=ids.map(id=>{
    const records=rows.filter(r=>r.条目ID===id),first=records[0]
    assert(records.every(r=>r.展示名===first.展示名&&r.山系===first.山系&&axes.includes(r.展示列)))
    return {id,name:first.展示名,mountain:first.山系,records}
  })
  assert(rows.length===33&&new Set(rows.map(r=>r.特征ID)).size===33&&ids.length===12&&mountains.length===3)
  const groups=mountains.map(m=>({mountain:m,subjects:subjects.filter(s=>s.mountain===m)}))
  assert.deepEqual(groups.map(g=>g.subjects.length),[5,4,3])
  const allCells=subjects.flatMap(s=>axes.map(axis=>s.records.filter(r=>r.展示列===axis)))
  assert.equal(allCells.filter(c=>c.length===0).length,42)
  assert.equal(allCells.filter(c=>c.length===1).length,27)
  assert.equal(allCells.filter(c=>c.length===2).length,3)
  assert(allCells.every(c=>c.length<=2))

  const gx=292,step=(W-gx)/6,strip=step-12
  const top=132,rowH=41,gap=14,bottom=top+12*rowH+2*gap
  const center=j=>gx+(j+.5)*step
  let out=line(0,0,W,ink,2)+rect(0,26,8,34,rust)+label(23,56,'山系织谱',46,ink,'start',true)+
    label(235,52,'十二条目 · 六类形态 · 三山系',25,green)+
    label(W,29,'一枚织印＝一条特征；朱色＝鹿蜀参照。',23,ink,'end')+
    label(W,60,'—＝未采录（不等于没有）；“无口”为原文明记。',23,green,'end')
  out+=label(0,109,'山系',24,green)+label(92,109,'采录条目',24,green)
  for(const [j,axis] of axes.entries()){
    const x=center(j)
    out+=mid(x,108,axis,27,ink,true)+line(x-strip/2,119,strip,gold,2)+
      diamond(x,119,4,rust)
  }

  let y=top
  for(const {mountain,subjects:list} of groups){
    const gh=list.length*rowH
    // A mountain's three blocks form distinct woven bands; group order and within-group order
    // follow first appearance in the source table.
    out+=rect(0,y,65,gh,ink)+rect(4,y+4,57,gh-8,'#20564f')
    const name=[...mountain]
    const titleY=y+gh/2-((name.length-1)*22)/2+1
    name.forEach((c,i)=>out+=mid(32,titleY+i*22,c,21,cream,true))
    out+=line(72,y,205,gold,2)+line(72,y+gh,205,gold,2)
    for(let j=0;j<axes.length;j++){
      const x=center(j),a=x-strip/2,b=x+strip/2
      // Pair of warp threads and the angled cloth ends distinguish the grid from a table.
      out+=path('M'+(a+7)+' '+y+'H'+(b-7)+'l7 7V'+(y+gh-7)+'l-7 7H'+(a+7)+'l-7-7V'+(y+7)+'Z',ink)+
        path('M'+(a+5)+' '+(y+8)+'V'+(y+gh-8)+'M'+(b-5)+' '+(y+8)+'V'+(y+gh-8),'none',thread,1.2)
    }
    for(const [i,s] of list.entries()){
      const cy=y+(i+.5)*rowH,accent=s.id==='S01-05'
      if(accent)out+=rect(72,cy-rowH/2+2,205,rowH-4,'#f0dfbf')
      out+=label(79,cy+9,s.name,26,accent?rust:ink)
      if(i>0)out+=line(77,cy-rowH/2,200,'#cdbf9e',.8)
      for(const [j,axis] of axes.entries()){
        const x=center(j),values=s.records.filter(r=>r.展示列===axis)
        out+=line(x-strip/2+9,cy,strip-18,'#416e60',1)+
          diamond(x-strip/2+8,cy,3,gold)+diamond(x+strip/2-8,cy,3,gold)+
          '<g data-features="'+values.map(r=>xml(r.特征ID)).join(' ')+'" data-entry="'+xml(s.id)+'" data-axis="'+xml(axis)+'">'
        if(values.length){
          values.forEach((v,n)=>out+=stamp(x+(n-(values.length-1)/2)*102,cy,v.展示词,accent))
        }else{
          out+=rect(x-23,cy-13,46,26,ink)+mid(x,cy+8,'—',23,'#c4cbbb')
        }
        out+='</g>'
      }
    }
    y+=gh+gap
  }
  out+=line(0,bottom+7,W,gold,1)+label(0,690,'经纬纹线仅作行列定位；山系内沿源表顺序。',20,green)+
    label(W,690,'12 个条目　/　33 条特征记录',20,green,'end')
  const scale=Math.min(w/W,h/H)
  return ('<g transform="translate('+((w-W*scale)/2)+' '+((h-H*scale)/2)+') scale('+scale+')" font-family="Noto Sans CJK SC,Microsoft YaHei,SimSun,sans-serif">'+out+'</g>')
    .replaceAll('font-family="STSong,SimSun,serif"','font-family="Noto Serif CJK SC,STSong,SimSun,serif"')
}
