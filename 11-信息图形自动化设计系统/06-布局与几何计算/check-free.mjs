import assert from 'node:assert/strict'
import {place,verifyPlacement,modes} from './free-layout.mjs'
import {evidence,references,suggest} from './case-guide.mjs'

const archive=evidence()
assert(archive.length>=293&&new Set(archive.map(r=>r.id)).size>=45)
const spec={box:{x:30,y:45,w:1000,h:1200},gap:15,
  items:Array.from({length:10},(_,i)=>({key:'m'+i,w:132+i,h:115+i}))}
const result=suggest({...spec,task:'compare'},archive)
assert.equal(result.candidates.length,5)
assert.equal(result.candidates[0].mode,'editorial')
for(const a of result.candidates){
  verifyPlacement(a.blocks,spec)
  assert.deepEqual(a.blocks,place({...spec,mode:a.mode}).blocks)
  assert(a.refs.length&&a.refs.every(r=>r.risk&&r.reading&&r.signal))
  assert.equal(a.refs.length,new Set(a.refs.map(r=>r.id)).size)
}
for(const task of ['follow','identify','feature']){
  const r=suggest({...spec,task,terms:['编号','位置']},archive)
  assert.equal(r.candidates.length+r.rejected.length,modes.length)
}
const diagonal=place({...spec,mode:'diagonal',items:spec.items.slice(0,4),columns:4})
assert(diagonal.blocks[0].y>diagonal.blocks.at(-1).y)
const snake=place({...spec,mode:'snake',columns:5})
assert(snake.blocks[0].x<snake.blocks[4].x&&snake.blocks[5].x>snake.blocks[9].x)
const protect=[{x:400,y:475,w:220,h:240}]
const ring=place({...spec,mode:'surround',protect})
verifyPlacement(ring.blocks,{...spec,protect})
assert.throws(()=>verifyPlacement(ring.blocks,{...spec,protect:[ring.blocks[1]]}))
const tooFull=suggest({...spec,task:'identify',protect:[spec.box]},archive)
assert.equal(tooFull.candidates.length,0)
assert(tooFull.rejected.every(a=>!a.blocks.length&&a.reason))
assert.throws(()=>place({...spec,mode:'offset',items:[...spec.items,spec.items[0]]}))
assert.throws(()=>place({...spec,mode:'snake',gap:-3}))
assert.throws(()=>suggest({...spec,task:'unknown'},archive))
assert.throws(()=>verifyPlacement(ring.blocks.map((a,i)=>i?a:{...a,w:1}),spec))
assert.equal(references([{module:'',cue:'',risk:'矩阵',reading:''}],'editorial').length,0)
console.log('PASS: five layout families, protected regions, case evidence, controlled rejection')
