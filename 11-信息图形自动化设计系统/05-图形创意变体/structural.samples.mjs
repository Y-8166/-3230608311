import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fan,tower,stars} from '../../99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/08-设计实施/主题图形变体验证/source.mjs'
import {traits} from '../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/03-数据集与统计派生/主题图形变体验证/source.mjs'
const csv=new URL('../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/03-数据集与统计派生/山海异形谱-形态采录.csv',import.meta.url)
function sites(){
  const raw=readFileSync(csv,'utf8').trim().split(/\r?\n/).slice(1)
  const records=new Map()
  for(const row of raw){
    const [,id,name,range,site]=row.split(',')
    const item={id,name,range,site,peak:site.split('·')[0]}
    if(records.has(id))assert.deepEqual(records.get(id),item)
    records.set(id,item)
  }
  const data=[...records.values()]
  assert.deepEqual(data.map(r=>r.id),traits().map(r=>r.id))
  assert.equal(new Set(data.map(r=>r.peak)).size,9)
  assert.equal(new Set(data.map(r=>r.range)).size,3)
  return data
}
export const samples=[fan(),tower(),stars(),sites()]
export const folders=[
  "../../99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/08-设计实施/主题图形变体验证/05-真扇交接比选/",
  "../../99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/08-设计实施/主题图形变体验证/06-章回定位比选/",
  "../../99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/08-设计实施/主题图形变体验证/07-角色归属比选/",
  "../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/03-数据集与统计派生/主题图形变体验证/05-山水定位比选/"
].map(p=>new URL(p,import.meta.url))
