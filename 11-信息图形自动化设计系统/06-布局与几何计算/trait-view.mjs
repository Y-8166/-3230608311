const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const ink='#142f32',muted='#526962',red='#a63821',paper='#faf7ed'
const txt=(x,y,s,size=16,fill=ink,weight=400,align='start')=>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${align}">${esc(s)}</text>`
const path=(d,c,w=1)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`
const dot=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`
const wrap=(view,title,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" font-family="Microsoft YaHei, PingFang SC, SimSun, sans-serif"><title>${esc(title)}</title>${body.join('')}</svg>\n`
const width=(values,size)=>values.reduce((w,v)=>Math.max(w,Array.from(v).length*size),0)

// Put connected subjects together, then order labels by their neighbours' mean row.
// Lines express membership only. The right half retains singletons and exact evidence IDs.
export function relationView(data){
  const ids=new Map(data.entries.map(e=>[e.id,e])),pos=new Map()
  for(const entry of data.entries){
    const queue=[entry.id]
    for(const id of queue){
      if(pos.has(id))continue
      pos.set(id,pos.size)
      for(const peer of ids.get(id).peers)if(!pos.has(peer))queue.push(peer)
    }
  }
  const avg=g=>g.records.reduce((s,r)=>s+pos.get(r.subject),0)/g.records.length
  const groups=data.groups.slice().sort((a,b)=>avg(a)-avg(b))
  // Move each subject toward its related terms, accepting only fewer crossings.
  const shared=new Map(groups.map((g,i)=>[g.key,i]))
  const incident=id=>ids.get(id).records.filter(r=>shared.has(r.key)).map(r=>shared.get(r.key))
  const order=[...pos.keys()]
  for(let i=1;i<order.length;i++){
    const row=incident(order[i])
    for(let j=i;j>0&&row.length;j--){
      const above=incident(order[j-1])
      const gain=above.reduce((sum,a)=>sum+row.reduce((n,b)=>n+Math.sign(a-b),0),0)
      if(gain<=0)break
      ;[order[j],order[j-1]]=[order[j-1],order[j]]
    }
  }
  order.forEach((id,i)=>pos.set(id,i))
  const hue=key=>[red,'#116965','#86560f','#534e93','#26658b'][shared.get(key)%5]
  const left=Math.max(142,width(groups.map(g=>g.label),22)+68)
  const x=left+248,grid=x+Math.max(172,width(data.entries.map(e=>e.name),22)+52)
  const cells=data.coverage.map(a=>({...a,values:data.entries.map(e=>
    e.records.filter(r=>r.axis===a.axis))}))
  let end=grid
  for(const c of cells){
    c.x=end
    end+=Math.max(116,width([c.axis],18)+30,...c.values.map(list=>
      list.reduce((sum,r)=>sum+Array.from(r.label).length*17+16,20)))
  }
  const w=Math.max(end+30,1110),h=268+Math.max(data.subjects,groups.length)*64
  const top=204,step=(h-268)/data.subjects,body=[
    `<rect width="${w}" height="${h}" fill="${paper}"/>`,
    txt(40,58,'哪些条目共享形态？',32,ink,700),
    txt(w-40,56,data.subjects+' 个条目    /    '+data.records+' 条采录    /    '+data.distinct+' 种特征    /    '+groups.length+' 种共有',18,muted,400,'end'),
    path('M40 84H'+(w-40),ink,2),txt(40,120,'共有特征',17,red,700),txt(x,120,'条目',17,ink,700),
    txt(40,148,'每线对应一条采录',15,muted),txt(x,148,'按共有特征排序',15,muted)]
  for(const c of cells)body.push(txt(c.x,120,c.axis,17,ink,700),txt(c.x,148,c.records+' 条 · '+c.subjects+' 项',15,muted))
  for(const [i,id] of order.entries()){
    const y=top+i*step
    body.push(path('M'+(x-22)+' '+(y-30)+'H'+(w-40),'#d6d9cf'))
    body.push(txt(x,y+7,ids.get(id).name,21,ink,700))
    if(ids.get(id).shared)body.push(dot(x-20,y,ink))
  }
  for(const c of cells)c.values.forEach((list,i)=>{
    const y=top+step*pos.get(data.entries[i].id)
    let cx=c.x
    if(!list.length)body.push(txt(cx,y+6,'—',16,muted))
    for(const r of list){
      body.push('<g data-record="'+esc(r.id)+'"><title>'+esc(r.id+' · '+r.source+' · '+r.quote)+'</title>',
        txt(cx,y+6,r.label,16,shared.has(r.key)?hue(r.key):ink,shared.has(r.key)?700:400),'</g>')
      cx+=Array.from(r.label).length*17+16
    }
  })
  let prev=top-56
  groups.forEach((g,i)=>{
    const y=Math.max(prev+56,Math.min(top+avg(g)*step,h-144-56*(groups.length-i-1)))
    prev=y
    body.push(txt(40,y+7,g.label,21,hue(g.key),700),dot(left,y,hue(g.key)))
    for(const r of g.records){
      const ey=top+step*pos.get(r.subject)
      body.push('<g data-link="'+esc(r.id)+'"><title>'+esc(g.label+' · '+ids.get(r.subject).name)+'</title>',
        path('M'+left+' '+y+'C'+(left+108)+' '+y+' '+(x-128)+' '+ey+' '+(x-20)+' '+ey,hue(g.key),2),'</g>')
    }
  })
  body.push(path('M40 '+(h-82)+'H'+(w-40),ink),
    txt(40,h-40,'彩色字标出共有特征。每列标注记录数和涉及条目数。横线表示未采录。',16,muted),
    txt(w-40,h-40,'仅计正文明记，排除 '+data.excluded.length+' 条',16,muted,400,'end'))
  return wrap('0 0 '+w+' '+h,'形态共现与采录明细',body)
}

export function overlay({box,art},labels){
  const body=[`<rect x="${art.x}" y="${art.y}" width="${art.w}" height="${art.h}" fill="none" stroke="${muted}" stroke-dasharray="4 6"/>`]
  for(const a of labels){
    const [x,y,bend,,end,cy]=a.line,size=Math.min(22,a.h*.65,a.w/(Array.from(a.label).length+1))
    body.push('<g data-record="'+esc(a.id)+'"><title>'+esc(a.id+' · '+a.quote)+'</title>',
      path('M'+x+' '+y+'H'+bend+'L'+end+' '+cy,paper,4),
      path('M'+x+' '+y+'H'+bend+'L'+end+' '+cy,red,1.5),dot(x,y,red),txt(a.x+a.w/2,cy+size*.33,a.label,size,ink,700,'middle'),'</g>')
  }
  return wrap([box.x,box.y,box.w,box.h].join(' '),'原画定位参考层',body)
}
