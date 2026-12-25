import assert from 'node:assert/strict'
import {phoenix,glyph,bamboo} from './motifs.mjs'
const ink='#162f2d', jade='#18594d', verm='#a53b24', gold='#936a36', light='#f8f2e3', gray='#586861'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function valid(s,max){
  assert(typeof s==='string'&&s.trim()&&s===s.trim()&&Array.from(s).length<=max&&!/[\p{Cc}\p{Cf}\p{Cs}\ufffe\uffff]/u.test(s),'标签为空、超长或含非法字符')
}
const unique=a=>assert.equal(new Set(a.map(s=>s.normalize('NFKC').replace(/\s+/g,' '))).size,a.length,'标识重复')
const n=x=>+x.toFixed(2)
const pad=i=>String(i).padStart(2,'0')
const txt=(x,y,s,z=22,c=ink,a='middle',serif=false)=>`<text x="${n(x)}" y="${n(y)}" fill="${c}" font-size="${z}" text-anchor="${a}"${serif?' font-family="STSong, SimSun, serif" font-weight="bold"':''}>${esc(s)}</text>`
const rule=(x,y,u,b,c='#bfb69e',w=1)=>`<path d="M${x} ${y}L${u} ${b}" fill="none" stroke="${c}" stroke-width="${w}"/>`
const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`
const g=(id,s)=>'<g id="'+id+'">'+s+'</g>'
const count=(k,f)=>Array.from({length:k},(_,i)=>f(i)).join('')
export {frame,txt,rule,g}
function frame(spec,h,theme,ornament,data){
  const {title,series,question,caption,credit}=spec
  for(const [s,max] of [[title,11],[series,26],[question,30],[caption,51],[credit,48]])valid(s,max)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 ${h}" width="1500" height="${h}" stroke-linejoin="round" stroke-linecap="round" role="img" aria-labelledby="title desc" font-family="Microsoft YaHei, SimSun, sans-serif"><title id="title">${esc(title)}</title><desc id="desc">${esc(question+' '+caption)}</desc>`+
    rect(0,0,1500,h,theme?light:'#fff')+
    g('heading',rule(58,42,1442,42,jade,3)+txt(59,82,series,21,jade,'start')+txt(1440,82,theme?'主题试样  /  '+({plumes:'等角羽轮',slips:'简册矩阵',reeds:'竹节刻度',dots:'位置点图',feather:'羽签计数',scroll:'卷轴计数',lanes:'持有人轨道',fan:'扇面交接',strips:'分段定位',lights:'百回灯谱',shelves:'分栏名册',tree:'分枝名签',ranges:'山系目录',peaks:'山水图录'})[spec.type]:'基础查阅  /  L0',18,gray,'end')+
    txt(56,159,title,57,ink,'start',true)+txt(1440,151,question,24,jade,'end')+rule(58,190,1442,190))+
    g('ornament',ornament)+g('marks',data)+g('source',rule(58,h-108,1442,h-108)+txt(58,h-66,caption,21,ink,'start')+txt(58,h-28,credit,18,gray,'start'))+'</svg>\n'
}
function plumes(rows,s,theme){
  const N=rows.length,groups=s.groups
  assert(N>=12&&N<=24&&Array.isArray(groups)&&groups.length>=2&&groups.length<=4)
  assert(['phoenix','none'].includes(s.motif))
  for(const x of groups)valid(x,7)
  unique(groups);valid(s.focus,5);valid(s.unit,2);valid(s.detail,12)
  const selected=rows.filter(r=>r.category!==groups.at(-1))
  assert(selected.length>=1&&selected.length<=5,'详情列容纳 1–5 项')
  let art='',data=''
  if(theme){
    art='<circle cx="465" cy="617" r="201" fill="none" stroke="#a28a5c"/>'+
      '<circle cx="465" cy="617" r="194" fill="none" stroke="#a28a5c"/>'+
      count(96,i=>'<path transform="rotate('+i*3.75+' 465 617)" d="M465 417v'+(i%4?5:10)+'" stroke="#a28a5c"/>')+
      (s.motif==='phoenix'?phoenix():'')
  }
  rows.forEach(({name,id,chapter,category,note},i)=>{
    valid(name,3);valid(chapter,7);valid(note,16);assert(groups.includes(category))
    const hit=category!==groups.at(-1),a=-140+280*i/(N-1)
    const point=(radius)=>[465+radius*Math.sin(a*Math.PI/180),617-radius*Math.cos(a*Math.PI/180)]
    let body=''
    if(theme){
      const color=hit?verm:jade
      body='<g transform="rotate('+n(a)+' 465 617)">'+
        '<path d="M465 227Q519 276 465 350Q411 276 465 227Z" fill="'+color+'"/>'+
        '<path d="M465 234V353M465 263L450 251M465 279L444 261M465 296L441 276M465 313L441 293M465 330L449 315M465 260L479 250M465 277L486 259M465 294L489 274M465 311L489 292M465 328L483 312" stroke="#f6e9ca" stroke-width="1.6" fill="none"/>'+
        (hit?'<path d="M465 276l13 17 -13 17 -13 -17Z" fill="#fff4cf" stroke="#953321" stroke-width="2"/>':'')+'</g>'
      const [x,y]=point(410),[u,t]=point(235)
      body+=txt(x,y+6,pad(i+1),17,color)+txt(u,t+6,name,16,ink)
    }else{
      const y=228+i*32
      body=txt(70,y,pad(i+1),18,gray,'start')+txt(165,y,name,20,ink,'start')+txt(393,y,chapter,18,gray,'start')+txt(642,y,category,18,hit?verm:gray,'start')+rule(58,y+9,830,y+9)
    }
    data+=g('item-'+pad(i+1),'<title>'+esc(id+' · '+name+' · '+chapter+' · '+category)+'</title>'+body)
  })
  const selectedCount=selected.length
  data+=txt(465,theme?883:1025,selectedCount+' / '+N,theme?48:33,verm)+txt(465,theme?919:1057,s.focus+'  ·  '+selectedCount+s.unit,20,ink)
  if(theme&&s.motif==='phoenix')art+=txt(465,1009,'中心凤皇为纹样，不另计数',17,gray)
  if(theme)data+=txt(465,965,'菱心羽为'+s.focus+'，素羽为'+groups.at(-1),19,gray)
  data+=rule(903,226,903,1051)+txt(957,258,s.detail,30,ink,'start',true)
  selected.forEach((row,i)=>{
    const y=314+i*142,no=pad(rows.indexOf(row)+1)
    data+=g('detail-'+no,rule(955,y-26,1440,y-26)+txt(958,y+12,no,23,verm,'start')+
      txt(1019,y+14,row.name,30,jade,'start',true)+txt(1439,y+10,row.chapter,20,gray,'end')+
      txt(958,y+59,row.note,24,ink,'start')+txt(958,y+94,row.category,18,verm,'start'))
  })
  data+=txt(957,1048,groups.at(-1)+'  '+(N-selectedCount)+s.unit,20,gray,'start')
  return frame(s,1190,theme,art,data)
}
function slips(rows,s,theme){
  const cols=s.columns
  assert(rows.length>0&&rows.length<=16&&cols.length>=3&&cols.length<=6)
  assert(['none','anatomy'].includes(s.motif))
  if(s.motif==='anatomy')assert.deepEqual(cols,['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表'])
  cols.forEach(c=>valid(c,6));unique(cols)
  const step=Math.floor(1152/cols.length),height=525+rows.length*67
  let art='',data='',keys=[]
  const totals=cols.map(()=>0)
  cols.forEach((col,i)=>{
    const x=260+i*step+step/2
    if(theme){
      art+=rect(x-step/2+5,207,step-10,height-338,i%2?'#eee5cf':'#f1e9d7',12)
      art+=rule(x-step/2+13,220,x-step/2+13,height-145,'#d2c3a1')
      if(s.motif==='anatomy')art+=glyph(i,x,256)
    }
    data+=txt(x,322,col,22,jade,'middle',true)
  })
  data+=txt(58,322,'条目',22,ink,'start')+txt(1444,322,'计',20,ink)
  rows.forEach(({name,cells},i)=>{
    valid(name,8)
    assert(Array.isArray(cells)&&cells.length===cols.length)
    const y=368+i*67
    data+=rule(58,y-31,1464,y-31)+txt(58,y+8,name,22,ink,'start',true)
    let total=0
    cells.forEach((cell,j)=>{
      const x=260+j*step+step/2
      assert(cell===null||Array.isArray(cell)&&[1,2].includes(cell.length),'空缺用 null，每格至多两条')
      const body=cell===null?txt(x,y+6,'—',18,'#7b796b'):cell.map(({key,label},k)=>{
        valid(key,40);valid(label,6);keys.push(key);totals[j]++;total++
        const cy=y+(cell.length===1?0:k?14:-14)
        return (theme?rect(x-69,cy-12,138,25,cell.length>1?'#8e402b':'#20594f',4):'')+
          txt(x,cy+7,label,19,theme?'#fff9eb':ink)
      }).join('')
      data+=g('cell-'+i+'-'+j,body)
    })
    data+=txt(1444,y+8,total,21,ink)
  })
  unique(keys)
  const y=height-153
  data+=rule(58,y-36,1464,y-36,jade,2)+txt(58,y,'采录条数',20,ink,'start')+
    totals.map((t,i)=>txt(260+i*step+step/2,y,t,24,jade)).join('')+txt(1444,y,keys.length,23,verm)
  return frame(s,height,theme,art,data)
}
export function atlas(rows,spec,theme){
  assert(['plumes','slips','reeds'].includes(spec.type))
  rows.forEach(row=>valid(row.id,36));unique(rows.map(r=>r.id))
  return ({plumes,slips,reeds})[spec.type](rows,spec,theme)
}

function reeds(rows,s,theme){
  const max=s.max,step=s.tick
  valid(s.unit,3)
  assert(['bamboo','none'].includes(s.motif))
  assert(rows.length>=2&&rows.length<=16&&Number.isInteger(max)&&max>0&&max<=9999)
  assert(Number.isInteger(step)&&step>0&&max%step===0&&max/step<=12,'刻度不适合上限')
  const peak=Math.max(...rows.map(r=>r.value)),h=570+rows.length*86
  const art=theme&&s.motif==='bamboo'?'<g transform="translate(293 88) scale(.77)">'+bamboo()+'</g>':''
  const scale=960/max
  let data=txt(58,265,'共 '+rows.length+' 项   /   单位 '+s.unit,24,jade,'start')+
    txt(58,308,'从同一零点读至右端，右侧标出原值。',19,gray,'start')
  for(let j=0;j<=max;j+=step){
    const x=326+j*scale
    data+=rule(x,390,x,h-170,j?'#cfc8b4':ink,j?1:2)+txt(x,372,j,19,gray)
  }
  unique(rows.map(d=>d.name))
  rows.forEach(({name,value},i)=>{
    valid(name,10)
    assert(Number.isInteger(value)&&value>=0&&value<=max,'非负整数不得超过上限')
    const y=436+i*86,w=n(value*scale)
    const color=theme?(value===peak?verm:jade):ink
    let bar=rect(326,y-17,w,34,color)
    if(theme&&value>0){
      const tint=value===peak?'#dc8254':'#5e987d'
      bar+=rect(326,y-14,w,7,tint)+rect(326,y+12,w,3,ink)
      bar+=rule(326,y-10,326+w,y-10,'#f3d39a')
      for(let j=step;j<value;j+=step){
        const x=n(326+j*scale)
        if(x+4>326+w)break // A partial bamboo joint would exaggerate the measured length.
        bar+=rect(x-4,y-21,8,42,color,2)+rule(x-1,y-20,x-1,y+20,'#f3d39a',2)+rule(x+3,y-19,x+3,y+19,ink,1)
      }
    }
    data+=g('bar-'+i,txt(58,y+9,name,25,ink,'start',true)+bar+txt(1428,y+9,value,27,color,'end'))
  })
  return frame(s,h,theme,art,data)
}
