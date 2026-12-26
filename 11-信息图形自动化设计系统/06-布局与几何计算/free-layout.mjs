import assert from 'node:assert/strict'
import {validate} from './layout.mjs'

export const modes=['diagonal','offset','surround','snake','editorial']
const positive=n=>Number.isFinite(n)&&n>0
const okBox=b=>[b.x,b.y].every(Number.isFinite)&&positive(b.w)&&positive(b.h)
const center=(k,n)=>n===1 ? .5 : k/(n-1)
const round=v=>Math.round(v*1000)/1000
const apart=(a,b)=>Math.max(a.x-b.x-b.w,b.x-a.x-a.w,a.y-b.y-b.h,b.y-a.y-a.h)

// Find horizontal, upright item envelopes. The path indicates reading order only.
// Neither a path length nor the size of a label encodes an input quantity.
export function verifyPlacement(blocks,{box,items,gap=16,protect=[]}){
  assert(okBox(box)&&Number.isFinite(gap)&&gap>=0)
  assert.equal(blocks.length,items.length)
  validate(blocks,box)
  for(const [i,b] of blocks.entries()){
    const item=items[i]
    assert(okBox(b)&&item.key===b.key&&item.w===b.w&&item.h===b.h,'模块或比例已变')
    for(const a of [...protect,...blocks.slice(0,i)])assert(apart(a,b)>=gap-.001,'留白不足或进入保护区')
  }
}

function guide(mode,n,columns,amount,phase){
  const lines=Math.ceil(n/columns)
  return Array.from({length:n},(_,i)=>{
    if(mode==='surround'){
      const a=(i+phase)*Math.PI*2/n
      return [.5+.5*Math.sin(a),.5-.5*Math.cos(a)]
    }
    if(mode==='editorial'){
      const col=Math.floor(i/lines),j=i%lines
      return [center(col,Math.ceil(n/lines)),center(j,lines)]
    }
    const row=Math.floor(i/columns),j=i%columns
    const len=Math.min(columns,n-row*columns)
    const u=center(j,len),v=center(row,lines)
    if(mode==='diagonal'&&lines===1)return [u,amount>0?1-u:u]
    if(mode==='diagonal')return [u,(1-Math.abs(amount))*v+Math.abs(amount)*(amount>0?1-u:u)]
    if(mode==='offset')return [u*(1-amount)+amount*(row%2),v]
    return [row%2?1-u:u,v*(1-amount)+amount*(.5+.5*Math.sin((u+row)*Math.PI))]
  })
}

export function place(spec){
  const {mode,items,box,protect=[],gap=16,columns}=spec
  assert(modes.includes(mode),'不支持的构图类型')
  assert(okBox(box)&&Number.isFinite(gap)&&gap>=0&&Array.isArray(protect)&&protect.every(okBox))
  assert(Array.isArray(items)&&items.length>=3&&items.length<=60,'每组支持 3 至 60 个模块')
  assert(items.every(a=>typeof a.key==='string'&&a.key.trim()===a.key&&a.key&&positive(a.w)&&positive(a.h)))
  assert.equal(new Set(items.map(x=>x.key)).size,items.length,'重复模块')
  const n=items.length
  assert(columns===undefined||mode!=='surround'&&Number.isInteger(columns)&&columns>=1&&columns<=n,'栏数无效')
  const xs=box.w-Math.max(...items.map(d=>d.w)),ys=box.h-Math.max(...items.map(d=>d.h))
  assert(xs>=0&&ys>=0,'模块超过可用画幅')
  const search=mode==='surround'?[n]:columns?[columns]:Array.from({length:Math.min(12,n)},(_,i)=>i+1)
  const offsets={diagonal:[.2,.16,.12,.08,-.2,-.16,-.12,-.08],offset:[.22,.18,.14,.1,.06],snake:[.14,.1,.06,.03],editorial:[0],surround:[0]}
  let best,attempts=0
  for(const cols of search){
    if((mode==='diagonal'||mode==='offset'||mode==='snake')&&cols===1)continue
    if((mode==='offset'||mode==='snake')&&cols===n)continue
    for(const amount of offsets[mode])for(let j=0;j<(mode==='surround'?24:1);j++){
      attempts++
      const phase=j/24
      const uv=guide(mode,n,cols,amount,phase)
      const blocks=items.map(({key,w,h},i)=>({
        key,w,h,x:Math.max(box.x,round(box.x+(box.w-w)/2+xs*(uv[i][0]-.5))),
        y:Math.max(box.y,round(box.y+(box.h-h)/2+ys*(uv[i][1]-.5)))
      }))
      let clearance=Infinity
      for(const [i,b] of blocks.entries()){
        for(const a of [...protect,...blocks.slice(0,i)])clearance=Math.min(clearance,apart(a,b))
      }
      if(clearance<gap-.001)continue
      // Prefer an even step along the path. When comparable retain a stronger bend.
      const lengths=uv.slice(1).map(([x,y],k)=>Math.hypot((x-uv[k][0])*xs,(y-uv[k][1])*ys))
      const mean=lengths.reduce((s,v)=>s+v,0)/lengths.length
      const variation=lengths.reduce((s,d)=>s+Math.abs(d-mean),0)/(lengths.length*Math.max(1,mean))
      const cost=round(variation-.65*Math.abs(amount)-Math.min(clearance,3*gap)/Math.max(1,box.w,box.h))
      if(!best||cost<best.cost)best={mode,columns:mode==='surround'?null:cols,amount,phase,cost,clearance:round(clearance),blocks}
    }
  }
  if(!best)return {mode,attempts,blocks:[],reason:'没有满足间距和保护区的候选，请扩大空间、拆分模块或改换构图'}
  verifyPlacement(best.blocks,spec)
  return {...best,attempts}
}
