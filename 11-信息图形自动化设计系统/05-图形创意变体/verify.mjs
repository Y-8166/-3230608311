import assert from 'node:assert/strict'

// For the canonical editable SVG subset emitted here, not an arbitrary SVG parser.
const part=(svg,id)=>{
  const prefix='<g id="'+id+'">'
  assert.equal(svg.split(prefix).length,2,'图形重复或缺失 '+id)
  return svg.split(prefix)[1].split('</g>')[0]
}
const texts=s=>[...s.matchAll(/<text [^>]*>([^<]+)<\/text>/g)].map(m=>m[1]
  .replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'))
const pad=i=>String(i).padStart(2,'0')
function checkStars(svg,rows,theme){
  assert.equal(svg.split('id="unit-').length-1,20)
  const codes=new Set()
  rows.forEach(({no,name,group},i)=>{
    const a=part(svg,'unit-'+no)
    assert.deepEqual(texts(a),[no,name,group])
    const m=/<circle cx="([^"]+)" cy="([^"]+)" r="19"/.exec(a)
    assert(m,'星位半径异常')
    const x=+m[1],y=+m[2]
    if(theme){
      const deg=(Math.atan2(x-640,536-y)*180/Math.PI+360)%360
      assert(Math.abs(Math.hypot(x-640,y-536)-305)<.01)
      assert(Math.abs(deg-(9+18*i))<.01,'星位顺序错误')
      codes.add(Math.floor(deg/18))
    }else assert(x===(i<10?110:704)&&y===235+64*(i%10))
  })
  if(theme)assert.equal(codes.size,20)
  const bins=Object.groupBy(rows,u=>u.group)
  const visible=texts(svg)
  for(const [label,members] of Object.entries(bins))assert(visible.includes(label+'  '+members.length+' 位'))
  const peak=Math.max(...Object.values(bins).map(a=>a.length))
  if(theme)assert(visible.includes(peak*5+'%')&&visible.includes(peak+' / 20 位'))
}
function checkEdges(svg,steps,theme){
  assert.equal(svg.split('id="holder-').length-1,6)
  assert.equal(svg.split('id="edge-').length-1,5)
  const points=steps.map(({no,name},i)=>{
    const body=part(svg,'holder-'+no)
    assert.deepEqual(texts(body),[i?no:'起',name])
    const [,x,y,r]=/<circle cx="(\d+)" cy="(\d+)" r="(\d+)"/.exec(body)
    assert.equal(+r,theme?61:30)
    return [+x,+y]
  })
  for(let i=1;i<=5;i++){
    const {chapter,action}=steps[i]
    const edge=part(svg,'edge-'+pad(i))
    assert.deepEqual(texts(edge),[pad(i)+'   /   第'+chapter+'回',action])
    assert(edge.includes('stroke-width="3"'))
    const [,sx,sy]=/d="M(\d+) (\d+)/.exec(edge)
    const [,tx,ty,angle]=/translate\((\d+) (\d+)\) rotate\((\d+)\)" d="M-4 -8L14 0L-4 8Z"/.exec(edge)
    const [x0,y0]=points[i-1],[x1,y1]=points[i]
    assert.equal(Math.hypot(sx-x0,sy-y0),theme?72:35)
    assert(Math.abs(+tx+Math.cos(+angle*Math.PI/180)*(theme?89:46)-x1)<.01,'箭头没有指向接收人')
    assert(Math.abs(+ty+Math.sin(+angle*Math.PI/180)*(theme?89:46)-y1)<.01,'箭头纵坐标错误')
    if(theme&&i===3)assert(edge.includes(' '+tx+' '+ty+'"'))
    else assert(edge.includes(theme?' H'+tx+'"':'V'+ty+'"'))
  }
}
function checkGrid(svg,cells){
  assert.equal(svg.split('id="chapter-').length-1,100)
  const bins=Array(10).fill(0)
  let lit=0
  cells.forEach(({chapter,events},i)=>{
    const body=part(svg,'chapter-'+chapter)
    const [,x,y]=/<rect x="(\d+)" y="(\d+)" width="46" height="46"/.exec(body)
    const row=Math.floor(i/10)
    assert.equal(+x,329+64*(i%10))
    assert.equal(+y,341+71*row)
    const labels=texts(body)
    const count=labels.filter(t=>t==='1').length
    assert.deepEqual(labels,[['·'],['1'],['1','1']][events.length])
    assert.equal(body.includes('l46 -46'),count===2)
    bins[row]+=count
    if(count)lit++
  })
  assert.equal(lit,cells.filter(d=>d.events.length>0).length)
  assert.equal(bins.reduce((a,b)=>a+b,0),cells.flatMap(d=>d.events).length)
  bins.forEach((value,i)=>assert.deepEqual(texts(part(svg,'row-'+i)),[pad(i*10+1)+'–'+pad(i*10+10),String(value)]))
}
export function verify(svg,rows,type,theme){
  assert(svg.startsWith('<svg ')&&svg.trimEnd().endsWith('</svg>'))
  assert(!/<script|<image|href=|\bNaN\b|Infinity/.test(svg))
  const ids=[...svg.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  assert(ids.includes('ornament')&&ids.includes('marks'))
  const check=({dial:checkStars,wind:checkEdges,pagoda:checkGrid})[type]
  check(svg,rows,theme)
  const bare=svg.replace(/<g id="ornament">[\s\S]*?<g id="marks">/,'<g id="marks">')
  assert(!bare.includes('id="ornament"'))
  check(bare,rows,theme)
}
