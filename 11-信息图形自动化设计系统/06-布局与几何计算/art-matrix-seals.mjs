import assert from 'node:assert/strict'

// 六征环章：同一六瓣骨架反复使用，部位方位与符号尺寸完全固定。
// 每枚朱色菱形绑定一条特征记录，不编码器官数量、等级、强弱或瑞凶。
const AXES=['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表']
const DIR=['↑','↗','↘','↓','↙','↖']
const POS=[[0,-94],[82,-46],[82,46],[0,94],[-82,46],[-82,-46]]
const INK='#123e3c',GREEN='#1e6c61',RUST='#ba472d',GOLD='#bda573',
  CREAM='#fbf4e5',PAPER='#fff7e5',FAINT='#e7d4b0',MUTED='#827a64'
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;')
const t=(x,y,value,size=22,color=INK,align='middle',weight=400)=>'<text x="'+x+'" y="'+y+
  '" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+align+'" fill="'+color+'">'+esc(value)+'</text>'
const path=(d,fill='none',stroke='none',width=1)=>'<path d="'+d+'" fill="'+fill+
  '" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round"/>'
const oval=(x,y,rx,ry,fill='none',stroke='none',width=1)=>'<ellipse cx="'+x+'" cy="'+y+
  '" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
const at=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>'
const diamond=(x,y)=>path('M'+x+' '+(y-5)+'l5 5-5 5-5-5Z',RUST)
const roundSeal=(s)=>'<g font-family="Noto Serif CJK SC,STSong,SimSun,serif">'+s+'</g>'

// The title lives in the central open area; qualifiers – e.g. “（通称）” – are preserved.
function sealTitle(name,mountain) {
  const [,head,qualifier]=name.match(/^(.*?)(（.*）)?$/u)
  return roundSeal(t(0,qualifier?-6:2,head,head.length>2?23:28,INK,'middle',700))+
    (qualifier?t(0,17,qualifier,16,GREEN):'')+
    t(0,qualifier?39:29,mountain,15,GREEN)
}

function cell(rows,x,y,entry,axis) {
  assert(rows.length<=2,'环章每格最多两条采录；更多时停止并调整版面，不截断')
  // Fixed size and contrast: pale gold means recorded, warm white not recorded.
  // Both one- and two-record chambers have the same fill and stroke.
  const frame=path('M-35 -25H35L44 -16V16L35 25H-35L-44 16V-16Z',
    rows.length?'#efdfba':PAPER,GOLD,1.35)
  let marks=''
  if(!rows.length) marks=t(0,6,'—',21,MUTED)
  else rows.forEach((r,i)=>{
    const cy=rows.length===1?0:(i===0?-11:11)
    const chars=[...r.展示词].length
    assert(chars<=3,'环章词项超出当前可读边界：'+r.展示词)
    // Centre the whole mark+word group, preserving constant-sized count markers.
    const wordw=chars*19.5,start=-(wordw+17)/2
    marks+=diamond(start+4,cy)+t(start+13,cy+7,r.展示词,19.5,INK,'start',500)
  })
  return at(x,y,'<g data-features="'+esc(rows.map(r=>r.特征ID).join(' '))+
    '" data-entry="'+esc(entry)+'" data-axis="'+esc(axis)+'">'+frame+marks+'</g>')
}

function seal(subjectRows,highlightEntry='S01-05') {
  const {展示名:name,山系:mountain,条目ID:entry}=subjectRows[0]
  assert(subjectRows.every(r=>r.展示名===name&&r.山系===mountain&&r.条目ID===entry))
  // A thin double band gives the six chambers a unified chapter-seal silhouette.
  // Every band and spoke is invariant; no filled sector, radius or score encodes data.
  let s=path('M0 -126L110 -63V63L0 126L-110 63V-63Z','#f5e8cd',FAINT,1.7)+
    path('M0 -115L101 -57V57L0 115L-101 57V-57Z','none',GOLD,1.1)+
    oval(0,0,52,55,'none',entry===highlightEntry?RUST:GREEN,entry===highlightEntry?3:1.3)+
    oval(0,0,46,49,CREAM,FAINT,1)
  // Draw the repeated peripheral chambers above the ornamental band.
  AXES.forEach((axis,i)=>s+=cell(subjectRows.filter(r=>r.展示列===axis),...POS[i],entry,axis))
  return s+sealTitle(name,mountain)
}

function largeSealMatrix(rows,subjects,w,h) {
  // Data-hero edition: the same equal-sized seals reflow into four columns
  // and three rows. No portrait exists, so no entity borrows the portrait's focus ring.
  const scale=Math.min(w/1632,h/1448),dx=(w-1632*scale)/2,dy=(h-1448*scale)/2
  let s=path('M0 1H1632','none',INK,2)+path('M0 25H9V70H0Z',RUST)+
    t(27,64,'六征环章图',52,INK,'start',700)+
    t(1628,58,'十二条目  /  六类部位  /  三十三条采录',28,GREEN,'end')
  AXES.forEach((axis,i)=>{
    const x=6+i*272
    s+=t(x,113,DIR[i],31,RUST,'start',700)+t(x+40,112,axis,25,INK,'start')
  })
  s+=path('M0 129H1632','none',GOLD,1.35)+diamond(6,154)+
    t(22,162,'每枚一条特征记录，非器官数；浅金已录；— 未采录 ≠ 没有；“无口”为原文明记。',24,GREEN,'start')+
    t(0,190,'六部位依图例固定方位，章形、尺寸同构等权，不表示强度或评分；章心小字为山系。',22,GREEN,'start')
  subjects.forEach((id,i)=>{
    const x=204+(i%4)*408,y=395+Math.floor(i/4)*413
    s+=at(x,y,'<g transform="scale(1.49)">'+seal(rows.filter(r=>r.条目ID===id),null)+'</g>')
  })
  s+=path('M0 1430H1632','none',GOLD,1.35)
  return '<g transform="translate('+dx+' '+dy+') scale('+scale+')" font-family="Noto Sans CJK SC,Microsoft YaHei,SimSun,sans-serif">'+s+'</g>'
}

export function sealMatrix(rows,w=1632,h=700) {
  assert(Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0)
  assert(Array.isArray(rows)&&rows.length===33)
  assert(new Set(rows.map(r=>r.特征ID)).size===33)
  assert(rows.every(r=>r.条目ID&&r.特征ID&&r.展示词&&AXES.includes(r.展示列)))
  const subjects=[...new Set(rows.map(r=>r.条目ID))]
  assert.equal(subjects.length,12)
  if(h>=1200&&h/w>=.7) return largeSealMatrix(rows,subjects,w,h)
  // Same data, fixed 1632×700 artboard; fit proportionally, never crop.
  const scale=Math.min(w/1632,h/700),dx=(w-1632*scale)/2,dy=(h-700*scale)/2
  let s=path('M0 1H1632','none',INK,2)+path('M0 27H7V59H0Z',RUST)+
    t(25,55,'六征环章图',38,INK,'start',700)+
    t(1628,53,'十二条目  /  六类部位  /  三十三条采录',26,GREEN,'end')
  AXES.forEach((axis,i)=>{
    const x=6+i*272
    s+=t(x,97,DIR[i],28,RUST,'start',700)+t(x+40,96,axis,23,INK,'start')
  })
  s+=path('M0 113H1632','none',GOLD,1)+diamond(6,138)+
    t(22,146,'每枚一条特征记录，非器官数；浅金已录；— 未采录 ≠ 没有；“无口”为原文明记。',22,GREEN,'start')+
    oval(1175,138,8,9,'none',RUST,2)+t(1193,146,'朱圈对应鹿蜀插画 · 章心小字为山系',20,GREEN,'start')
  subjects.forEach((id,i)=>s+=at(136+(i%6)*272,283+Math.floor(i/6)*264,
    seal(rows.filter(r=>r.条目ID===id))))
  return '<g transform="translate('+dx+' '+dy+') scale('+scale+')" font-family="Noto Sans CJK SC,Microsoft YaHei,SimSun,sans-serif">'+s+'</g>'
}
