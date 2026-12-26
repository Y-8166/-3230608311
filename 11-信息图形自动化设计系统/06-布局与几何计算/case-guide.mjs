import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseTable} from '../05-图形创意变体/transfer/logic.mjs'
import {place,modes} from './free-layout.mjs'

const root=new URL('../../04-统计图形分析/专题研究/SCMP-复杂图表与插画关联/',import.meta.url)
const table=name=>parseTable(readFileSync(new URL(name+'.csv',root),'utf8'))
const key=(id,name)=>JSON.stringify([id,name])
export function evidence(){
  const first=table('主图辅助图与插画关联索引')
  const second=table('第三批32图_225模块索引')
  const details=table('第三批32图_225条视觉关联证据索引')
  const index=new Map(details.map(r=>[key(r.case_id,r.模块),r]))
  assert.equal(index.size,details.length,'视觉证据键重复')
  const rows=first.map(r=>({id:r.case_id,title:r.案例,module:r.基础原型或模块,
    cue:r.编码,reading:r.跨图连接,risk:r.边界,source:'模块索引'}))
  for(const r of second){
    const a=index.get(key(r.case_id,r.模块))
    assert(a,'找不到模块视觉证据 '+r.case_id+' '+r.模块)
    rows.push({id:r.case_id,title:r.中文题名,module:r.模块,cue:a.实际位置+' '+a.可见视觉线索,
      reading:a.阅读机制,risk:a.判断边界||r.边界风险,source:'视觉关联证据'})
  }
  return rows
}

// Layout signals are searched in the module title and its own visual evidence.
// Exclusions and warnings are shown to the designer, never counted as positive matches.
const signals={
  diagonal:/斜轴|斜带|对角|倾斜排列|斜向排列/,
  offset:/错落|跨色界|跨区|跨栏|不对称|偏左|偏右|主次错位/,
  surround:/环绕|外环|围绕|环形|环状|径向|放射|扇形|螺旋/,
  snake:/蛇形|折返|折行|S形|折带|连续路径|弯曲|曲折/,
  editorial:/目录|索引|图鉴|分栏|矩阵|行序|纵列|多列|双列|对齐/
}
const preferences={
  identify:['surround','offset','editorial','diagonal','snake'],
  compare:['editorial','offset','surround','diagonal','snake'],
  follow:['snake','diagonal','editorial','offset','surround'],
  feature:['offset','diagonal','surround','editorial','snake']
}
export function references(rows,mode,terms=[]){
  assert(modes.includes(mode)&&Array.isArray(terms)&&terms.every(t=>typeof t==='string'&&t.trim()))
  const termsSet=[...new Set(terms.map(t=>t.trim()))]
  const ranked=[]
  for(const r of rows){
    const signal=r.module.match(signals[mode])||r.cue.match(signals[mode])
    if(!signal)continue
    const hits=termsSet.filter(t=>(r.module+' '+r.reading+' '+r.cue).includes(t))
    ranked.push({...r,signal:signal[0],hits,priority:hits.length*3+Number(signals[mode].test(r.module))})
  }
  ranked.sort((a,b)=>b.priority-a.priority)
  const seen=new Set()
  return ranked.filter(r=>!seen.has(r.id)&&seen.add(r.id)).slice(0,3)
}
export function suggest({task,terms=[],...spec},rows=evidence()){
  assert(Object.hasOwn(preferences,task),'未知阅读任务')
  assert(spec.columns===undefined&&spec.mode===undefined,'比选时由程序搜索栏数，定向排版请用 place')
  const tested=preferences[task].map((mode,rank)=>{
    const refs=references(rows,mode,terms)
    const result=place({...spec,mode})
    // A direct topic match can promote a neighbouring method, never rescue a collision.
    const relevance=Math.min(2,refs[0]?.hits.length||0)
    const priority=rank*2-(refs.length?1:0)-relevance*1.5
    return {...result,refs,priority}
  })
  return {candidates:tested.filter(p=>p.blocks.length).sort((a,b)=>a.priority-b.priority),
    rejected:tested.filter(p=>!p.blocks.length)}
}
