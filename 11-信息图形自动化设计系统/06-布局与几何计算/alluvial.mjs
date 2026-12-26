import assert from 'node:assert/strict'

// One record has one group, one member and one sink. Keep members of the
// same group contiguous. The user supplies the meaningful order of the sinks.
const permutations = function* (list){
  if(list.length<2){yield list;return}
  for(const [i,item] of list.entries()){
    for(const rest of permutations(list.filter((_,j)=>j!==i)))yield [item,...rest]
  }
}
function factorial(n){
  let f=1
  for(let k=2;k<=n;k++)f*=k
  return f
}
const valid=s=>typeof s==='string'&&!!s.trim()&&s===s.trim()
export function channels(rows,sinks,{left=72,width=1656,unit=26,gap=10,minima=[220,118,188]}={}){
  assert(Array.isArray(rows)&&rows.length&&rows.length<=240,'请拆分过大的分流图')
  assert(Array.isArray(sinks)&&sinks.length&&sinks.every(valid)&&new Set(sinks).size===sinks.length,'终点顺序无效')
  assert(minima.length===3&&[width,unit,gap,...minima].every(n=>Number.isFinite(n)&&n>0)&&Number.isFinite(left))
  const ids=new Set(),groups=new Map(),members=new Map()
  for(const {id,group,member,sink} of rows){
    assert([id,group,member,sink].every(valid)&&!ids.has(id)&&sinks.includes(sink),'重复编号、缺失字段或未知终点')
    ids.add(id)
    if(!groups.has(group))groups.set(group,[])
    if(!members.has(member)){
      groups.get(group).push(member)
      members.set(member,{group,rows:[]})
    }
    assert.equal(members.get(member).group,group,'同一条目归入多个组')
    members.get(member).rows.push({id,index:sinks.indexOf(sink)})
  }
  const families=[...groups.values()]
  const trials=families.reduce((v,a)=>v*factorial(a.length),factorial(families.length))
  assert(trials<=120000,'排列超过预算，请先拆分分组')
  const original=families.flat()
  const cost=new Map()
  for(const [a,x] of members){
    const dist=new Map()
    cost.set(a,dist)
    for(const [b,y] of members){
      let n=0
      for(const u of x.rows)for(const v of y.rows)if(u.index>v.index)n++
      dist.set(b,n)
    }
  }
  function score(order){
    let n=0
    for(let i=0;i<order.length;i++){
      const c=cost.get(order[i])
      for(let j=i+1;j<order.length;j++)n+=c.get(order[j])
    }
    return n
  }
  const before=score(original)
  let order=original,crossings=before
  function visit(f,i,seq){
    if(i===f.length){
      const count=score(seq)
      if(count<crossings){order=seq;crossings=count}
      return
    }
    for(const perm of permutations(f[i]))visit(f,i+1,seq.concat(perm))
  }
  for(const perm of permutations(families))visit(perm,0,[])
  function pack(keys,counts,min){
    const sizes=counts.map(n=>Math.max(n*unit,min))
    const spare=width-sizes.reduce((a,b)=>a+b,0)-gap*(keys.length-1)
    assert(spare>=0,'标签或带宽超出画布，请扩大画幅或拆分')
    let cursor=left
    return keys.map((key,i)=>{
      const w=sizes[i]+spare/keys.length,x=cursor+w/2
      cursor+=w+gap
      return {key,x,w,count:counts[i],start:x-counts[i]*unit/2}
    })
  }
  const familyOrder=[...new Set(order.map(k=>members.get(k).group))]
  const sources=pack(familyOrder,familyOrder.map(k=>rows.filter(r=>r.group===k).length),minima[0])
  const stations=pack(order,order.map(k=>members.get(k).rows.length),minima[1])
  const targets=pack(sinks,sinks.map(k=>rows.filter(r=>r.sink===k).length),minima[2])
  const used=new Map([...sources,...stations,...targets].map(b=>[b,0]))
  function next(b){
    const previous=used.get(b)
    used.set(b,previous+1)
    return b.start+previous*unit
  }
  const paths=[]
  for(const m of stations){
    const item=members.get(m.key),g=sources.find(x=>x.key===item.group)
    for(const {id,index} of item.rows.sort((a,b)=>a.index-b.index)){
      const t=targets[index]
      paths.push({id,group:g.key,member:m.key,sink:t.key,from:next(g),via:next(m),to:next(t)})
    }
  }
  return {sources,stations,targets,paths,unit,search:{trials,before,crossings}}
}

// Reserve a complete, one-record-per-member axis for direct labels. Preserve
// all IDs and the group membership in both views. Never drop a member silently.
export function splitLabels(rows,sinks,axis,options){
  assert(Array.isArray(rows)&&rows.length&&rows.length<=240&&Array.isArray(sinks)&&
    sinks.length>1&&sinks.includes(axis)&&new Set(sinks).size===sinks.length,'分离轴或数据范围无效')
  const marks=new Map(),ids=new Set(),bands=[]
  for(const r of rows){
    assert([r.id,r.group,r.member,r.sink].every(valid)&&!ids.has(r.id),'编号重复或字段缺失')
    ids.add(r.id)
    if(r.sink!==axis){bands.push(r);continue}
    assert(!marks.has(r.member),'同一条目在直标轴有多条记录')
    marks.set(r.member,r)
  }
  const members=new Set(bands.map(r=>r.member))
  assert(members.size===marks.size&&bands.every(r=>marks.get(r.member)?.group===r.group),
    '每个条目须有一条直标和至少一条流带，且所属组一致')
  const flow=channels(bands,sinks.filter(k=>k!==axis),options)
  const labels=flow.stations.map(m=>({...marks.get(m.key),x:m.x}))
  return {...flow,axis,labels}
}
