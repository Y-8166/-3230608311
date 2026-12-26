import assert from 'node:assert/strict'

// The six fields follow transfer/focus.mjs. Numeric words stay inside a single record.
const fields=['展示列','部位','属性','词项','数值','单位']
const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0
export function traits(rows){
  assert(Array.isArray(rows)&&rows.length,'缺少形态采录')
  const subjects=new Map(),words=new Map(),terms=new Map(),axes=new Map(),seen=new Set(),excluded=[]
  for(const r of rows){
    for(const k of ['特征ID','条目ID','展示名','证据状态'])
      assert(typeof r[k]==='string'&&r[k].trim(),'缺少 '+k)
    assert(!seen.has(r.特征ID),'重复特征ID '+r.特征ID)
    seen.add(r.特征ID)
    if(r.证据状态!=='正文明记'){
      excluded.push({id:r.特征ID,status:r.证据状态})
      continue
    }
    for(const k of ['来源ID','原文定位词','展示词',...fields.slice(0,3)])
      assert(typeof r[k]==='string'&&r[k].trim(),'缺少 '+k)
    assert(fields.every(k=>typeof r[k]==='string')&&
      (r.词项.trim()||r.数值.trim())&&Boolean(r.数值.trim())===Boolean(r.单位.trim()),'形态字段不完整')
    const id=r.条目ID,axis=r.展示列,key=JSON.stringify(fields.map(k=>r[k]))
    assert(!words.has(r.展示词)||words.get(r.展示词)===key,'同一展示词对应多种特征，请补充区分信息')
    words.set(r.展示词,key)
    const s=subjects.get(id)??{id,name:r.展示名,records:[],keys:new Set()}
    assert(s.name===r.展示名,'同一条目的展示名冲突')
    assert(!s.keys.has(key),'同一条目重复采录同征')
    const record={id:r.特征ID,subject:id,axis,part:r.部位,label:r.展示词,
      quote:r.原文定位词,source:r.来源ID,key}
    s.keys.add(key)
    s.records.push(record)
    subjects.set(id,s)
    const t=terms.get(key)??{key,label:r.展示词,records:[]}
    assert(t.label===r.展示词,'同征展示词不一致，请先统一')
    t.records.push(record)
    terms.set(key,t)
    const a=axes.get(axis)??{axis,count:0,ids:new Set()}
    a.count++
    a.ids.add(id)
    axes.set(axis,a)
  }
  assert(subjects.size,'没有正文明记的记录')
  const entries=[...subjects.values()].map(({id,name,records,keys})=>{
    const peers=new Set()
    let shared=0
    for(const k of keys){
      const list=terms.get(k).records
      if(list.length>1)shared++
      for(const a of list)if(a.subject!==id)peers.add(a.subject)
    }
    return {id,name,records:records.sort(byId),shared,peers:[...peers].sort()}
  }).sort((a,b)=>b.peers.length-a.peers.length||b.shared-a.shared||byId(a,b))
  const groups=[...terms.values()].filter(t=>t.records.length>1)
  groups.forEach(t=>t.records.sort(byId))
  groups.sort((a,b)=>byId(a.records[0],b.records[0]))
  const focus=entries[0].shared?entries[0].id:null
  const coverage=[...axes.values()].map(a=>({axis:a.axis,records:a.count,subjects:a.ids.size,ids:[...a.ids].sort()}))
    .sort((a,b)=>byId({id:a.axis},{id:b.axis}))
  return {subjects:subjects.size,records:seen.size-excluded.length,distinct:terms.size,
    coverage,groups,entries,focus,excluded:excluded.sort(byId)}
}

// Place labels in the two margins of an undistorted illustration. Points must be
// supplied by the illustrator in page coordinates. Never infer them from text.
export function callouts(data,{subject,box,art,points,gap=12}){
  const entry=data.entries.find(e=>e.id===subject)
  assert(entry&&Array.isArray(points)&&points.length,'请选择条目及其插画锚点')
  for(const b of [box,art])assert(b&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.w>0&&b.h>0)
  assert(Number.isFinite(gap)&&gap>0&&box.x<=art.x&&box.y<=art.y&&
    art.x+art.w<=box.x+box.w&&art.y+art.h<=box.y+box.h,'插画超出画幅或间距无效')
  assert.equal(new Set(points.map(p=>p.id)).size,points.length,'重复锚点')
  const out=[]
  for(const p of points){
    const r=entry.records.find(r=>r.id===p.id)
    assert(r&&['left','right'].includes(p.side),'锚点归属或侧别错误')
    assert([p.x,p.y,p.w,p.h].every(Number.isFinite)&&p.w>0&&p.h>0&&
      p.x>=art.x&&p.x<=art.x+art.w&&p.y>=art.y&&p.y<=art.y+art.h,'锚点越界或标签尺寸无效')
    const left=p.side==='left',edge=left?art.x-gap:art.x+art.w+gap
    const x=left?edge-p.w:edge,y=p.y-p.h/2
    assert(x>=box.x&&x+p.w<=box.x+box.w,'标签越界，请调整图文间距')
    for(const a of out){
      if(a.side===p.side)assert(Math.abs(a.line[1]-p.y)>=Math.max(9,gap/2),'同侧锚点过密，请另选位置')
      else assert(Math.abs(a.line[1]-p.y)>=Math.max(9,gap)||Math.abs(a.line[0]-p.x)>=Math.max(9,gap)&&
        (left?p.x<a.line[0]:p.x>a.line[0]),'两侧引线相交或过近')
    }
    const group=data.groups.find(g=>g.key===r.key)
    out.push({id:r.id,side:p.side,x,y,w:p.w,h:p.h,line:[p.x,p.y,edge,p.y],label:r.label,
      quote:r.quote,source:r.source,peers:group?.records.filter(a=>a.subject!==subject).map(a=>a.subject)??[]})
  }
  // Parallel horizontal segments over the art. In the gutter all leaders
  // fan out between the same two verticals in anchor order, so cannot cross.
  for(const side of ['left','right']){
    const stack=out.filter(a=>a.side===side).sort((a,b)=>a.line[1]-b.line[1])
    let top=box.y
    for(const a of stack){
      a.y=Math.max(top,a.y)
      top=a.y+a.h+gap
    }
    let bottom=box.y+box.h
    for(const a of stack.reverse()){
      a.y=Math.min(a.y,bottom-a.h)
      assert(a.y>=box.y,'同侧标签超出可用高度')
      bottom=a.y-gap
      a.line=[a.line[0],a.line[1],side==='left'?art.x:art.x+art.w,a.line[1],a.line[2],a.y+a.h/2]
    }
  }
  return out
}
