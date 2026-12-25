import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {tower,stars} from '../../../99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/08-设计实施/主题图形变体验证/source.mjs'
import {traits} from '../../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/03-数据集与统计派生/主题图形变体验证/source.mjs'

const eventsPath='99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/04-基础数据集构建/20角-事件明细表.csv'
const traitsPath='99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/03-数据集与统计派生/山海异形谱-形态采录.csv'
export const destinations=[
  "99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/08-设计实施/主题图形变体验证/08-百回浮屠联读/",
  "99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/03-数据集与统计派生/主题图形变体验证/06-九尾同形联读/"
]

function table(p,header){
  const [first,...rows]=readFileSync(new URL('../../../'+p,import.meta.url),'utf8')
    .replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/)
  assert.equal(first,header)
  return rows.map(line=>{
    assert(!line.includes('"'),'源表含引号，请先复核解析方式')
    const fields=line.split(',')
    assert.equal(fields.length,header.split(',').length)
    return fields
  })
}
export function readEvidence(){
  const people=stars(),chapters=tower()
  const events=table(eventsPath,'事件ID,证据回次,事件摘要,字段项ID,版本,状态')
    .map(([id,ch,label,field,url,status])=>{
      const person=people.find(p=>field.startsWith(p.id+'-'))
      assert(person&&chapters[+ch-1].events.includes(id))
      return {id,chapter:+ch,label,field,url,status,name:person.name}
    })
  const raw=table(traitsPath,'特征ID,条目ID,展示名,山系,山水定位,展示列,部位,属性,词项,数值,单位,原文定位词,展示词,证据状态,来源ID,来源URL')
  const entries=traits().map(({id,name,cells})=>{
    const items=raw.filter(a=>a[1]===id)
    assert.equal(items.length,cells.flatMap(a=>a??[]).length)
    return {id,name,site:items[0][4],features:items.map(a=>({
      id:a[0],column:a[5],part:a[6],attribute:a[7],value:a[9],quote:a[11],label:a[12],status:a[13],url:a[15]
    }))}
  })
  return [events,entries]
}
const nonempty=a=>a.every(x=>typeof x==='string'&&x.trim()===x&&x.length>0&&!/[\p{Cc}\p{Cf}]/u.test(x))
function unique(ids){
  assert.equal(new Set(ids).size,ids.length,'来源编号重复')
}
const columns=['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表']

// Separate the number of units depicted from the number of distinct source records.
export function suggest(rows){
  if(!Array.isArray(rows)||!rows.length)return []
  if(rows.every(r=>Number.isInteger(r.chapter)&&r.chapter>0&&r.chapter<=100&&r.id)){
    const active=new Set(rows.map(r=>r.chapter)).size
    const dense=Math.max(...Object.values(Object.groupBy(rows,r=>r.chapter)).map(a=>a.length))
    return [
      {role:'定位',object:'回次',method:dense<=2?'等格塔窗':'分段索引',reason:active+' 回有选例，单回最多 '+dense+' 件'},
      {role:'比较',object:'事件',method:'十回分组条形',reason:'依事件 ID 计件。聚合后只保留各回段数量，查具体回次须回到索引'},
      {role:'排除',method:'连续时长曲线',reason:'只有回次，缺少起止时刻'}
    ]
  }
  if(!rows.every(r=>Array.isArray(r.features)))return []
  const all=rows.flatMap(r=>r.features)
  const numbers=all.filter(f=>f.attribute==='数量'&&Number.isInteger(+f.value)&&+f.value>0)
  const common=Object.entries(Object.groupBy(numbers,f=>f.part+'×'+f.value))
    .filter(([,a])=>new Set(rows.filter(r=>r.features.some(f=>a.includes(f))).map(r=>r.id)).size>=2)
    .map(([signal,a])=>({signal,ids:a.map(f=>f.id)}))
  return [{role:'定位',method:common.length?'共享特征对照':'条目索引',common},
    {role:'比较',method:'条目与部位矩阵',reason:all.length+' 个特征 ID。数词留在释文，矩阵只数记录'},
    {role:'排除',method:'按条目合成同一种动物',reason:'同一数值不能推出相同的整体形态'}]
}

// Closed set of evidence-backed transformations. A topic word alone cannot enable a motif.
export function infer(rows,task){
  assert(Array.isArray(rows)&&rows.length)
  unique(rows.map(r=>r.id))
  const alternatives=suggest(rows)
  if(task==='按回定位并比较十回选例'){
    assert.equal(rows.length,26)
    for(const r of rows){
      assert(Number.isInteger(r.chapter)&&r.chapter>=1&&r.chapter<=100)
      assert(/^EV\d+$/.test(r.id)&&nonempty([r.name,r.label,r.status,r.field,r.url]))
      assert.equal(r.status,'待复核','核验状态改变，请复核样本说明')
    }
    const cells=Array.from({length:100},(_,i)=>rows.filter(e=>e.chapter===i+1).map(e=>e.id))
    assert(cells.every(a=>a.length<=2),'单窗超过两件，回到事件表')
    const bins=Array.from({length:10},(_,i)=>cells.slice(i*10,i*10+10).flat())
    assert(bins.every(a=>a.length<=10))
    const peak=bins.findIndex(a=>a.length===Math.max(...bins.map(b=>b.length)))
    return {task,alternatives,source:eventsPath,kind:'tower',cells,bins,peak,unit:'选录事件',key:'事件ID',
      roles:{main:'百回分十层，首回置顶，一窗一回，灯点逐件标记',aux:'每层同一批编号按件计长，条长不表示有选例的回数',
        art:'塔身只提供定位框架，檐宽和远山不表示数量',reject:'回次不能推出真实历时，不能用塔身收窄表示事件减少'}}
  }
  assert.equal(task,'对比九尾条目的其他采录')
  assert.equal(rows.length,12)
  const all=rows.flatMap(r=>r.features)
  unique(all.map(f=>f.id))
  assert.equal(all.length,33)
  const cells=rows.map(r=>{
    assert(nonempty([r.id,r.name,r.site]))
    for(const f of r.features){
      assert(f.id.startsWith(r.id+'-')&&columns.includes(f.column))
      assert(nonempty([f.label,f.quote,f.status,f.url]))
    }
    const a=columns.map(c=>r.features.filter(f=>f.column===c).map(f=>f.id))
    assert(a.every(group=>group.length<=2))
    return a
  })
  const matches=rows.filter(r=>r.features.some(f=>f.column==='尾部'&&f.part==='尾'&&
    f.attribute==='数量'&&f.value==='9'&&f.quote==='九尾'&&f.label==='9尾'))
  assert.deepEqual(matches.map(r=>r.name).sort(),['九尾狐（通称）','猼訑'].sort(),'九尾证据改变，请退回基础矩阵')
  assert(alternatives[0].common.some(c=>c.signal==='尾×9'))
  const fox=matches.find(r=>r.name==='九尾狐（通称）')
  assert(fox.features.some(f=>f.column==='基本形体'&&f.quote==='其狀如狐'&&f.label==='狐形'))
  return {task,alternatives,source:traitsPath,kind:'fox',columns,cells,fox:fox.id,
    other:matches.find(r=>r!==fox).id,tail:fox.features.find(f=>f.label==='9尾').id,unit:'特征记录',key:'特征ID',
    roles:{main:'据狐形与九尾绘制定位图。九条尾巴合指一条数量特征',aux:'矩阵按条目和展示列统计特征 ID，未采录保留横线',
      art:'尾数与狐形有据，毛色、朝向和姿态为设计选择',reject:'两条目共享尾数，不能据此给猼訑画狐身，不能推断瑞凶'}}
}
export const tasks=['按回定位并比较十回选例','对比九尾条目的其他采录']
