import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {parseTable} from './logic.mjs'

const read=p=>readFileSync(new URL('../../../'+p,import.meta.url),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
const root='04-统计图形分析/专题研究/SCMP-复杂图表与插画关联/'
export function sources(){
  const first=parseTable(read(root+'主图辅助图与插画关联索引.csv'))
  const extra=parseTable(read(root+'第三批32图_225模块索引.csv'))
  const index=new Map([...read(root+'README.md').matchAll(/^\| (\d\d-CASE-\d+) \| .*?02-信息图形类型案例\/([^/]+)\//gm)].map(m=>[m[1],m[2]]))
  assert.equal(index.size,13)
  assert.deepEqual([first.length,extra.length],[68,225])
  const refs=[...first,...extra].map(r=>{
    const id=r.case_id,dir=r.主表现??index.get(id)
    assert(dir&&dir.startsWith(id.slice(0,2)+'-'))
    return {案例编号:id,案例名称:r.中文题名??r.案例,案例类型:dir.split('-')[1].replace('信息图形',''),
      模块:r.模块??r.基础原型或模块,职责:r.职责??r.角色,边界:r.边界风险??r.边界,批次:r.模块?'第三批32图':'十三案'}
  })
  assert.equal(new Set(refs.map(r=>r.案例编号)).size,45)
  const events=parseTable(read('99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计/04-基础数据集构建/20角-事件明细表.csv')).map(r=>{
    const n=+r.证据回次
    assert(Number.isInteger(n)&&n>0&&n<=100)
    const offset=Math.floor((n-1)/10)*10
    const kind=/^XY-\d+-(行动线索|结局编码)-\d+$/.exec(r.字段项ID)
    assert(kind,'事件类型需要核对')
    return {事件类型:kind[1],事件ID:r.事件ID,证据回次:r.证据回次,字段项ID:r.字段项ID,事件摘要:r.事件摘要,回段:(offset+1)+'–'+(offset+10)+'回',状态:r.状态}
  })
  const basis=parseTable(read(root+'第三批32图_225条视觉关联证据索引.csv')).filter(a=>
    (a.case_id==='12-CASE-0004'&&a.模块==='中心面部半剖母图')||
    (a.case_id==='10-CASE-0003'&&a.模块==='白圆局部放大'))
  const features=parseTable(read('99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/03-数据集与统计派生/山海异形谱-形态采录.csv'))
  return [
    {cross:'批次',title:'图形案例档案',unit:'案',scope:'十三案与第三批 32 图。按案例编号去重，含独立项目 Poppy Field。',rows:refs,domain:[]},
    {cross:'事件类型',title:'百回选例',unit:'件',scope:'按十回分段，汇总选录事件。均待复核，非全书事件总量。',rows:events,
      domain:Array.from({length:10},(_,i)=>(i*10+1)+'–'+(i*10+10)+'回')},
    {cross:'山系',title:'形态采录',unit:'条',scope:'按特征编号计数，数字属于特征词。仅代表当前采录样本。',rows:features,basis,domain:[]}
  ]
}
