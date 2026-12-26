import assert from 'node:assert/strict'
import {place,verifyPlacement,modes} from './free-layout.mjs'
import {traits,callouts} from './traits.mjs'
import {relationView,overlay} from './trait-view.mjs'
import {sources} from '../05-图形创意变体/transfer/sources.mjs'
import {evidence,references,suggest,traitReferences} from './case-guide.mjs'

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

const withTerms=suggest({...spec,task:'compare',terms:['斜轴','电影','环形']},archive)
assert.deepEqual(withTerms.candidates.map(r=>r.mode),result.candidates.map(r=>r.mode))
const rows=sources()[2].rows,data=traits(rows)
assert.deepEqual(traits(rows.slice().reverse()),data)
assert.deepEqual([data.records,data.subjects,data.distinct,data.groups.length],[33,12,27,5])
assert.deepEqual(data.groups.map(g=>g.records.length).sort(),[2,2,2,2,3])
assert.equal(data.focus,'S01-02')
assert.equal(data.entries[0].peers.length,3)
assert.deepEqual(data.coverage.filter(c=>c.records===6).map(c=>c.subjects).sort(),[4,5,6])
const view=relationView(data)
assert.equal((view.match(/data-record=/g)||[]).length,33)
assert.equal((view.match(/data-link=/g)||[]).length,11)
for(const a of rows)assert(view.includes('data-record="'+a.特征ID+'"'))
const row=rows[0]
assert.throws(()=>traits([...rows,row]),/重复特征ID/)
assert.throws(()=>traits([...rows,{...row,特征ID:'new'}]),/重复采录/)
assert.throws(()=>traits([{...row,数值:'4',单位:''}]),/形态字段/)
assert.throws(()=>traits([row,{...row,特征ID:'other',词项:'不同'}]),/展示词/)
const partial=traits([{...row,展示名:'<&"'},{...rows[1],证据状态:'待核'}])
assert.equal(partial.excluded.length,1)
assert.equal(partial.focus,null)
assert(relationView(partial).includes('&lt;&amp;&quot;'))
const input={subject:'S01-05',box:{x:0,y:0,w:1480,h:480},art:{x:140,y:0,w:1200,h:480},
  points:[[459,230],[331,150],[860,182],[602,205]].map(([x,y],i)=>({
    id:'S01-05-F0'+(i+1),side:i<2?'left':'right',x:x+140,y,w:102,h:34}))}
const labels=callouts(data,input)
assert.equal(labels.length,4)
assert(labels[3].y>=labels[2].y+labels[2].h+12)
assert.equal(labels[1].label,'白首')
assert.deepEqual(labels[1].peers,['S01-10'])
assert.equal((overlay(input,labels).match(/data-record=/g)||[]).length,4)
assert.throws(()=>callouts(data,{...input,subject:'S01-02'}),/归属/)
const [a,b]=input.points
assert.throws(()=>callouts(data,{...input,points:[a,{...b,y:a.y}]}),/过密/)
assert.throws(()=>callouts(data,{...input,points:[a,{...b,y:a.y,side:'right'}]}),/相交/)
assert.throws(()=>callouts(data,{...input,points:[{...a,x:0}]}),/越界/)
assert.throws(()=>callouts(data,{...input,points:[{...a,h:500}]}),/高度/)
const bare=traitReferences(data,[],archive),mapped=traitReferences(data,labels,archive)
assert.deepEqual(bare.matches.map(r=>r.module),['底部图鉴卡'])
assert.equal(mapped.matches.length,3)
assert(mapped.blocked.some(r=>r.module==='双斜轴交叉电影评分'))
assert.equal(traitReferences(data,labels,[]).matches.length,0)
console.log('PASS: exact traits, coverage, shared links, field constraints, illustration labels')

import {splitLabels} from './alluvial.mjs'
import {tracePage,traceIndex} from './trait-trace.mjs'
const traces=traceIndex(data),page=tracePage(data,view)
assert.equal(traces.length,data.records)
assert.equal(traces.filter(t=>t.peers.length).length,11)
assert.equal(traces.filter(t=>t.peers.length===2).length,3)
assert.equal((page.match(/<button type="button" data-record=/g)||[]).length,33)
assert(!tracePage(partial,relationView(partial)).includes('<&"'))
assert(traces.every(r=>r.peers.every(p=>traces.find(t=>t.id===p.id).peers.some(k=>k.id===r.id))))
const sample=rows.map(r=>({id:r.特征ID,group:r.山系,member:r.条目ID,sink:r.展示列}))
const axes=['基本形体','纹色与体表','尾部','头面','眼耳口','肢翼']
const split=splitLabels(sample,axes,axes[0])
assert.deepEqual([split.labels.length,split.paths.length],[12,21])
assert.deepEqual([...split.labels,...split.paths].map(p=>p.id).sort(),sample.map(r=>r.id).sort())
assert(split.labels.every((r,i)=>r.member===split.stations[i].key&&r.x===split.stations[i].x))
assert.throws(()=>splitLabels(sample,axes,'头面'),/直标/)
assert.throws(()=>splitLabels(sample.slice(1),axes,axes[0]),/须有/)
assert.throws(()=>splitLabels(sample.filter(r=>r.id!=='S01-01-F02'),axes,axes[0]),/须有/)
assert.throws(()=>splitLabels([...sample,sample[0]],axes,axes[0]),/重复/)
assert.throws(()=>splitLabels(sample,axes,'未知轴'),/无效/)
console.log('PASS: label and band partition, reciprocal evidence, standalone HTML')
