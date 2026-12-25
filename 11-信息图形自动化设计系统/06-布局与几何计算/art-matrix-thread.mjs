import assert from 'node:assert/strict'
import {focusPlan} from '../05-图形创意变体/transfer/focus.mjs'

// An independent matrix-led composition; bands are categories, rust connections are exact six-key matches.
const axes=['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表']
const keys=['展示列','部位','属性','词项','数值','单位']
const colors={ink:'#123e3c',green:'#286758',rust:'#a64029',gold:'#e7c88a',pale:'#fbf4e5',guide:'#d7c9ac',quiet:'#968f7c',sage:'#deebdd',linked:'#efdfba'}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=n=>Number(n.toFixed(3))
const tx=(x,y,s,f=24,c=colors.ink,anchor='start',bold=false)=>
  '<text x="'+fmt(x)+'" y="'+fmt(y)+'" font-size="'+f+'" fill="'+c+'" text-anchor="'+anchor+'"'+(bold?' font-weight="bold"':'')+'>'+esc(s)+'</text>'
const rect=(x,y,w,h,fill,rx=0,stroke='none',sw=1)=>
  '<rect x="'+fmt(x)+'" y="'+fmt(y)+'" width="'+fmt(w)+'" height="'+fmt(h)+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>'
const path=(d,stroke=colors.guide,sw=1)=>
  '<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linecap="round" stroke-linejoin="round"/>'
const circle=(x,y,r,c)=>
  '<circle cx="'+fmt(x)+'" cy="'+fmt(y)+'" r="'+r+'" fill="'+c+'"/>'
const signature=row=>JSON.stringify(keys.map(k=>row[k]))

export function threadMatrix(rows,w=1632,h=700){
  assert(Number.isFinite(w)&&Number.isFinite(h)&&w>=1530&&h>=700,'织线矩阵至少需要1530×700局部坐标')
  const subjects=[...new Set(rows.map(r=>r.条目ID))]
  assert.equal(subjects.length,12)
  assert.equal(rows.length,33)
  assert.equal(new Set(rows.map(r=>r.特征ID)).size,33)
  assert(rows.every(r=>axes.includes(r.展示列)&&typeof r.展示词==='string'&&r.展示词.trim()&&keys.every(k=>typeof r[k]==='string')))
  const grouped=new Map()
  rows.forEach(r=>{
    const key=signature(r)
    if(!grouped.has(key))grouped.set(key,[])
    grouped.get(key).push(r)
  })
  const groups=[...grouped.entries()].filter(([,rs])=>rs.length>1)
  const links=new Map(),rails=new Map(axes.map(a=>[a,0]))
  for(const [key,rs] of groups){
    const expected=focusPlan(rows,rs[0].条目ID).groups.find(g=>g.source===rs[0].特征ID)
    assert.deepEqual(expected.ids,rs.map(r=>r.特征ID),'同征需与源核验规则一致')
    assert.equal(new Set(rs.map(r=>r.条目ID)).size,rs.length)
    const axis=rs[0].展示列,side=rails.get(axis)===0?'right':'left'
    assert(rails.get(axis)<2,'同列同征超过两组时需另行重新布线')
    rails.set(axis,rails.get(axis)+1)
    rs.forEach(r=>links.set(r.特征ID,{key,side}))
  }
  const big=h>=1000, nameWidth=big?264:244, colWidth=(w-nameWidth)/6
  const bandTop=big?146:120, gridTop=bandTop+(big?70:52), gridEnd=h-(big?90:43)
  const rowHeight=(gridEnd-gridTop)/subjects.length
  const chipW=Math.min(colWidth-48,big?150:140)
  const font=big?30:19,chipH=big?42:19
  assert(rowHeight>=2*chipH)
  const gridLeft=nameWidth
  const rowY=i=>gridTop+(i+.5)*rowHeight
  const colX=j=>gridLeft+(j+.5)*colWidth
  const columnLeft=j=>gridLeft+j*colWidth
  const rowLabelFont=big?30:23
  const wireWidth=big?4:2.6, dotRadius=big?4.8:3.4
  let s='<g font-family="Noto Sans CJK SC,Microsoft YaHei,SimSun,sans-serif">'
  s+=path('M0 1H'+fmt(w),colors.ink,2)
  s+=rect(0,26,big?10:8,big?40:32,colors.rust)
  s+=tx(25,big?66:54,'同征织线图',big?48:38,colors.ink,'start',true)
  s+=tx(w,big?62:51,'12 条目 × 6 类  ·  30 有采录格 / 42 未采录格  ·  33 条特征',big?29:25,colors.green,'end',true)
  // Explicit key for visible chips, unrecorded cells, and connections. Thin guide rules merely separate rows/columns.
  const legendY=big?111:95,legendSize=big?25:21
  s+=rect(2,legendY-20,48,29,colors.sage,6)
  s+=tx(61,legendY+2,'原词记载',legendSize,colors.ink)
  s+=rect(230,legendY-20,48,29,colors.linked,6)+circle(278,legendY-5,dotRadius,colors.rust)
  s+=tx(292,legendY+2,'同征端点',legendSize,colors.ink)
  s+=tx(459,legendY+2,'—',legendSize,colors.quiet,'middle')+tx(481,legendY+2,'本次未采录',legendSize,colors.ink)
  s+=path('M662 '+fmt(legendY-8)+'H712',colors.rust,wireWidth)+circle(662,legendY-8,dotRadius,colors.rust)+circle(712,legendY-8,dotRadius,colors.rust)
  s+=tx(724,legendY+2,'朱线：六键全同',legendSize,colors.ink)
  s+=tx(w,legendY+2,'纵向织带 / 仅区分特征类别',legendSize,colors.green,'end')
  // Tall category ribbons with distinct headers; occupied marks and thread endpoints build the pattern (not illustration).
  s+=rect(0,bandTop,nameWidth-12,gridTop-bandTop,colors.ink,5)
  s+=tx(22,bandTop+(gridTop-bandTop)*.67,'条目 / 采录名',big?25:23,colors.pale,'start',true)
  for(let j=0;j<axes.length;j++){
    const x=columnLeft(j)+6,bg=j%2?'#f3ead7':'#f9f1df'
    s+=rect(x,bandTop,colWidth-12,gridEnd-bandTop,bg,8)
    s+=rect(x,bandTop,colWidth-12,gridTop-bandTop,'#d5e2d3',7)
    s+=tx(colX(j),bandTop+(gridTop-bandTop)*.65,axes[j],big?29:23,colors.ink,'middle',true)
    s+=path('M'+fmt(x+12)+' '+fmt(gridTop-2)+'H'+fmt(x+colWidth-24),colors.guide,1)
  }
  // Compact row index is a reading aid, not a quantity or score.
  for(let i=0;i<subjects.length;i++){
    const row=rows.find(r=>r.条目ID===subjects[i]),y=rowY(i),top=y-rowHeight/2
    if(i%2===0)s+=rect(0,top+2,nameWidth-12,rowHeight-4,'#f0e2c8',3)
    s+=tx(17,y+rowLabelFont*.32,String(i+1).padStart(2,'0'),big?22:18,colors.green)
    s+=tx(big?57:49,y+rowLabelFont*.32,row.展示名,rowLabelFont,colors.ink,'start',true)
    s+=path('M0 '+fmt(top+rowHeight)+'H'+fmt(w),colors.guide,1)
  }
  const positions=new Map(),cells=[]
  for(let i=0;i<subjects.length;i++){
    for(let j=0;j<axes.length;j++){
      const list=rows.filter(r=>r.条目ID===subjects[i]&&r.展示列===axes[j])
      assert(list.length<=2)
      const cx=colX(j),cy=rowY(i)
      list.forEach((r,n)=>{
        const y=cy+(n-(list.length-1)/2)*(big?46:20.5)
        positions.set(r.特征ID,{x:cx,y,j})
      })
      cells.push({entry:subjects[i],axis:axes[j],list,cx,cy})
    }
  }
  assert.equal(cells.filter(c=>c.list.length>0).length,30)
  // Each adjacent pair in an exact group gets one explicitly traceable path. Shared node branches meet the same mark.
  // Two groups in a column use opposite sides so their connector rails don't cross.
  s+='<g aria-label="精确同征连接">'
  for(const [key,rs] of groups){
    const sorted=[...rs].sort((a,b)=>positions.get(a.特征ID).y-positions.get(b.特征ID).y)
    const {side}=links.get(sorted[0].特征ID)
    const {j,x}=positions.get(sorted[0].特征ID)
    const dir=side==='right'?1:-1,rail=side==='right'?columnLeft(j)+colWidth-12:columnLeft(j)+12
    const end=x+dir*chipW/2
    for(let k=0;k<sorted.length-1;k++){
      const a=sorted[k],b=sorted[k+1],ya=positions.get(a.特征ID).y,yb=positions.get(b.特征ID).y
      const d='M'+fmt(end)+' '+fmt(ya)+'H'+fmt(rail)+'V'+fmt(yb)+'H'+fmt(end)
      s+='<path data-from-feature="'+esc(a.特征ID)+'" data-to-feature="'+esc(b.特征ID)+'" data-same-key="'+esc(key)+'" d="'+d+'" fill="none" stroke="'+colors.rust+'" stroke-width="'+wireWidth+'" stroke-linecap="round" stroke-linejoin="round"/>'
    }
  }
  s+='</g>'
  // A cell is the unique home of its feature IDs. Connected chips use gold; all original display terms remain legible.
  for(const {entry,axis,list,cx,cy} of cells){
    s+='<g data-entry="'+esc(entry)+'" data-axis="'+esc(axis)+'" data-features="'+list.map(r=>esc(r.特征ID)).join(' ')+'">'
    if(!list.length)s+=tx(cx,cy+font*.31,'—',font,colors.quiet,'middle')
    for(const r of list){
      const {x,y}=positions.get(r.特征ID),link=links.get(r.特征ID)
      const absent=r.展示词==='无口'
      s+=rect(x-chipW/2,y-chipH/2,chipW,chipH,link?colors.linked:colors.sage,big?9:5,absent?colors.ink:'none',absent?1.8:1)
      s+=tx(x,y+font*.31,r.展示词,font,colors.ink,'middle',absent)
      if(link)s+=circle(x+(link.side==='right'?1:-1)*chipW/2,y,dotRadius,colors.rust)
    }
    s+='</g>'
  }
  const footerY=h-(big?53:10),footerSize=big?24:19
  s+=path('M0 '+fmt(gridEnd+(big?17:9))+'H'+fmt(w),colors.ink,2)
  if(big){
    s+=tx(0,footerY,'六键：展示列、部位、属性、词项、数值、单位。线仅连接本表六键全同的记录。',footerSize,colors.green)
    s+=tx(w,footerY,groups.length+' 组同征',footerSize,colors.rust,'end',true)
    s+=tx(0,h-16,'无连线不代表无共征；线长、线粗不表示强弱；横线表示本次未采录，䍺“无口”为明确采录。',footerSize,colors.green)
  }else{
    s+=tx(0,footerY,'展示列／部位／属性／词项／数值／单位全同才连线；无连线不代表无共征。线长粗不表强弱；䍺无口为明记。',footerSize,colors.green)
    s+=tx(w,footerY,groups.length+' 组同征',footerSize,colors.rust,'end',true)
  }
  return s+'</g>'
}
