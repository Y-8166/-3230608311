import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
function table(name,header){
  const [first,...lines]=readFileSync(new URL('../'+name+'.csv',import.meta.url),'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/)
  assert.equal(first,header,'源表列名或顺序变化')
  return lines.map(line=>{
    assert(!line.includes('"'),'请重新核对 CSV 格式')
    const a=line.split(',')
    assert.equal(a.length,header.split(',').length)
    return a
  })
}
export function records(){
  const rows=table('山海经异兽与神话条目_核验示例','记载ID,名称,篇章,地点,形态,行为声音或故事,原文征兆或作用,设计标签,备注,核验状态,原文链接')
  const keys=['祥瑞征兆','社会事件征兆','灾异征兆']
  const result=rows.map(([id,name,chapter,,,,note,tags,,status,url],i)=>{
    assert.equal(id,'SHJ-'+String(i+1).padStart(3,'0'))
    assert(tags&&status&&url)
    const hits=tags.split('；').filter(tag=>keys.includes(tag))
    assert(hits.length<=1,'多重征兆不能按互斥组计数')
    if(hits.length)assert(/^(出现则|见则)/.test(note),'回查原表的出现条件')
    return {id,name,chapter,note,category:hits[0]??'其余记载'}
  })
  assert.equal(result.length,21)
  assert.deepEqual(result.filter(a=>a.category!=='其余记载').map(a=>a.id),['SHJ-001','SHJ-008','SHJ-009','SHJ-010','SHJ-011'])
  assert.deepEqual(keys.map(k=>result.filter(a=>a.category===k).length),[1,1,3])
  return result
}
export function traits(){
  const rows=table('山海异形谱-形态采录','特征ID,条目ID,展示名,山系,山水定位,展示列,部位,属性,词项,数值,单位,原文定位词,展示词,证据状态,来源ID,来源URL')
  const columns=['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表']
  const map=new Map()
  for(const [key,id,name,,,col,,,,,,ref,label,evidence,,url] of rows){
    assert(key.startsWith(id+'-')&&columns.includes(col)&&label&&ref&&evidence&&url)
    if(!map.has(id))map.set(id,{id,name,cells:columns.map(()=>null)})
    const entry=map.get(id)
    assert.equal(entry.name,name)
    const i=columns.indexOf(col)
    ;(entry.cells[i]??=[]).push({key,label})
  }
  const result=[...map.values()]
  assert.equal(result.length,12)
  assert.equal(rows.length,33)
  assert.deepEqual(columns.map((_,i)=>result.flatMap(e=>e.cells[i]??[]).length),[12,6,6,2,6,1])
  return result
}

export function totals(){
  const rows=traits()
  return ['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表'].map((name,j)=>({
    id:'column-'+(j+1),name,value:rows.flatMap(row=>row.cells[j]??[]).length
  }))
}
