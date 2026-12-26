import assert from 'node:assert/strict'
import {validate} from './layout.mjs'

// Degrees clockwise from the top. Labels stay upright; their envelopes include the artwork.
export function polar(cx,cy,r,deg){
  const t=deg*Math.PI/180
  return [cx+r*Math.sin(t),cy-r*Math.cos(t)]
}
const valid=n=>Number.isFinite(n)&&n>0
const near=(b,x,y)=>Math.hypot(Math.max(b.x-x,0,x-b.x-b.w),Math.max(b.y-y,0,y-b.y-b.h))
const far=(b,x,y)=>Math.hypot(Math.abs(b.x+b.w/2-x)+b.w/2,Math.abs(b.y+b.h/2-y)+b.h/2)
export function checkOrbit(spec,result){
  const {box,items,gap,core,tracks,minPitch,minChord}=spec
  const {cx,cy,limit,pitch,blocks,ring,radius,phase}=result
  const step=360/items.length
  assert.equal(blocks.length,items.length)
  assert(cx===box.x+box.w/2&&cy===box.y+box.h/2&&limit===Math.min(box.w,box.h)/2)
  assert(valid(radius)&&Number.isFinite(phase)&&pitch>=minPitch&&ring===core+tracks*pitch)
  assert(2*core*Math.sin(Math.PI/items.length)>=minChord,'内圈放不下同格标记')
  validate(blocks,box)
  blocks.forEach((b,i)=>{
    const [x,y]=polar(cx,cy,radius,phase+i*step)
    assert(b.key===items[i].key&&b.w===items[i].w&&b.h===items[i].h)
    assert(Math.hypot(b.x+b.w/2-x,b.y+b.h/2-y)<1e-6,'标签偏离所属扇区')
    assert(near(b,cx,cy)>=ring+gap-1e-6&&far(b,cx,cy)<=limit+1e-6,'标签侵入环带或超出边界')
    for(const a of blocks.slice(0,i)){
      assert(Math.max(a.x-b.x-b.w,b.x-a.x-a.w,a.y-b.y-b.h,b.y-a.y-a.h)>=gap-1e-6,'相邻标签距离不足')
    }
  })
}
export function orbit(spec){
  const {box,items,gap,core,tracks,minPitch,minChord}=spec
  assert([box.w,box.h,core,minPitch,minChord].every(valid)&&[box.x,box.y,gap].every(Number.isFinite)&&gap>=0)
  assert(Number.isInteger(tracks)&&tracks>=1&&items.length>=3&&items.length<=60)
  assert(items.every(a=>typeof a.key==='string'&&a.key.trim()&&valid(a.w)&&valid(a.h)))
  assert.equal(new Set(items.map(a=>a.key)).size,items.length,'条目标识重复')
  const cx=box.x+box.w/2,cy=box.y+box.h/2,limit=Math.min(box.w,box.h)/2
  const step=360/items.length
  let best
  // Search one sector at 1/24-turn-of-a-sector intervals. For each angle, binary-search
  // the largest common station radius inside the circle, then reserve the maximum integer pitch.
  for(let n=0;n<24;n++){
    const phase=step*((12+n)%24)/24
    const place=r=>items.map(({key,w,h},i)=>{
      const [x,y]=polar(cx,cy,r,phase+i*step)
      return {key,x:x-w/2,y:y-h/2,w,h}
    })
    let lo=0,hi=limit
    for(let i=0;i<36;i++){
      const mid=(lo+hi)/2
      if(place(mid).every(b=>far(b,cx,cy)<=limit))lo=mid
      else hi=mid
    }
    const radius=Math.floor(lo*100)/100,blocks=place(radius)
    const pitch=Math.floor((Math.min(...blocks.map(b=>near(b,cx,cy)))-gap-core)/tracks)
    if(pitch<minPitch||best&&pitch<=best.pitch)continue
    if(blocks.some((a,i)=>blocks.slice(0,i).some(b=>
      Math.max(a.x-b.x-b.w,b.x-a.x-a.w,a.y-b.y-b.h,b.y-a.y-a.h)<gap)))continue
    best={cx,cy,phase,radius,pitch,ring:core+pitch*tracks,limit,blocks}
  }
  assert(best,'环形空间不足，请减少条目、改用矩阵或扩大画幅')
  checkOrbit(spec,best)
  return best
}
