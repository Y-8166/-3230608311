import {readDesign} from '../04-视觉风格系统/design.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const read=p=>readFileSync(p,'utf8').replace(/^\uFEFF/,'').trim()
// 任务词有序匹配；完整图名优先，字段约束可排除不满足条件的候选。
const rules=[
  [/数量比较|大小比较|多少|最多|排名|柱状|条形|各类数量/,['bar','unit-grid']],
  [/趋势|逐年|变化趋势|走势|时间序列|增长/,['line','bar']],
  [/分布|离散|相关性|散点/,['scatter','heatmap']],
  [/热力|行列|矩阵|形态特征|特征对照/,['heatmap']],
  [/去向|流向|来源|流量|流转/,['sankey','data-flow']],
  [/构成|占比|比例|份额/,['unit-grid','treemap']],
  [/先后|章回|回次|时间轴/,['timeline','sequence']],
  [/隶属|层级|父子/,['tree','treemap']],
  [/依赖|关系网络/,['dependency','er']]
]
export function select(term,fields=[]){
  assert(typeof term==='string'&&term.trim(),'请输入检索词')
  term=term.trim().toLowerCase()
  // Match whole field names. "account" is not a count and "update" is not a date.
  const names=fields.map(s=>s.normalize('NFKC').trim().toLowerCase())
  const has=pattern=>names.some(n=>pattern.test(n))
  const amount=has(/^(?:数量|数值|选录件数|件数|人数|流量|权重|金额|value|count|weight|amount|flow)$/)
  const from=has(/^(?:来源|源|起点|源节点|source|from)(?:_?id)?$/)
  const to=has(/^(?:去向|目标|终点|目标节点|target|to)(?:_?id)?$/)
  const flow=from&&to
  const negative=/无流量|无数量|没有数量|仅关系|没有流量|无权重|不含数量/.test(term)
  const order=[...new Set(rules.flatMap(([test,ids])=>test.test(term)?ids:[]))]
  if(flow)order.unshift(...(amount&&!negative?['sankey','data-flow']:['data-flow']))
  if(!flow&&has(/^(?:日期|年份|时间|date|year|time)$/)&&amount)order.unshift('line')
  if(!flow&&has(/^(?:类别|分类|category|去向|来源)$/)&&amount&&!order.includes('line'))order.unshift('bar')
  if(has(/^(?:行名|行键|row)$/)&&has(/^(?:列名|列键|column)$/))order.unshift('heatmap')
  if(!fields.length&&order.includes('sankey')&&!/流量|数量|权重/.test(term))order.unshift('data-flow')
  return read(new URL('../02-图形智能选型/映射.csv',import.meta.url)).split(/\r?\n/).slice(1)
     .map(row=>{
      const [id,name]=row.split(',')
      const pos=order.indexOf(id)
      const score=id===term||name===term?200:pos>=0?100-pos:row.toLowerCase().includes(term)?10:0
      if(id==='sankey'&&(negative||(fields.length&&(!flow||!amount))))return {score:0}
      if(id==='data-flow'&&fields.length&&!flow)return {score:0}
      return {row,score}
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.row)
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const themes={ink:['#15191c','#faf1dc','#e7b66a','#3c4142','#fa846b'],paper:['#fffaf1','#2c2421','#8c4320','#ede4d6','#a62819']}
export function render(input,designPath){
  assert(input&&typeof input==='object'&&!Array.isArray(input),'输入应为对象')
  const allowed=['title','note','unit','rows','theme','type','max','columns']
  for(const k of Object.keys(input))assert(allowed.includes(k),'未识别字段 '+k)
  const {title,note,unit,rows,theme='paper',type='bar',max,columns}=input
  if(designPath!==undefined)assert(!Object.hasOwn(input,'theme'),'theme 与 DESIGN.md 不可同时指定')
  const style=designPath===undefined?null:readDesign(designPath)
  const valid=(s,n)=>assert(typeof s==='string'&&s.trim()&&s.isWellFormed()&&s.length<=n&&!/[\x00-\x1f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\ufffe\uffff]/u.test(s),'文字为空、超长或含控制符')
  valid(title,24);valid(note,48);valid(unit,4)
  assert(['bar','matrix','heatmap','lollipop','line'].includes(type)&&typeof theme==='string'&&Object.hasOwn(themes,theme))
  assert(Array.isArray(rows)&&rows.length>0&&rows.length<=30)
  const [bg,ink,gold,track,hot]=style?.palette??themes[theme]
  const labels=new Set()
  const key=s=>s.normalize('NFKC').trim().replace(/\s+/gu,' ')
  const heat=type==='heatmap'
  if(heat){
    assert(Array.isArray(columns)&&columns.length>=1&&columns.length<=8,'热力图要求1至8列')
    for(const col of columns)valid(col,5)
    assert.equal(new Set(columns.map(key)).size,columns.length,'重复列名')
  }else assert(columns===undefined,'只有热力图可传 columns')
  if(type==='line'){
    const years=rows.map(r=>r?.[0])
    if(years.every(y=>typeof y==='string'&&/^\d{4}$/.test(y))){
      const step=years[1]-years[0]
      assert(step>0&&years.slice(1).every((y,i)=>y-years[i]===step),'四位年份必须递增且等间隔，缺测请先核查')
    }
  }
  if(type==='line')assert(rows.length>=2&&rows.length<=10,'折线图要求2至10个等间隔点')
  const values=[]
  for(const row of rows){
    assert(Array.isArray(row)&&row.length===2,'每行必须恰好两项')
    const [name,v]=row
    valid(name,type==='line'?4:10);assert(!labels.has(key(name)),'重复类别');labels.add(key(name))
    if(heat){
      assert(Array.isArray(v)&&v.length===columns.length,'列数不符')
      for(const cell of v){
        if(cell===null)continue
        assert(Number.isInteger(cell)&&cell>=0&&cell<=9999,'热力值须为0至9999或null')
        values.push(cell)
      }
      continue
    }
    values.push(v)
    assert(Number.isInteger(v)&&v>=0&&v<=999999,'要求非负整数')
  }
  assert(values.length,'无可量化记录')
  const peak=Math.max(...values),h=type==='line'?500:(heat?228:194)+rows.length*44
  if(max!==undefined)assert(type!=='matrix'&&Number.isInteger(max)&&max>=peak&&max>0&&max<=999999,'无效量尺上限')
  const scale=max??peak
  const ratio=v=>scale?v/scale:0
  if(type==='matrix')assert(peak<=20,'点阵最多20列')
  const text=(x,y,size,t,c=ink)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'">'+escape(String(t))+'</text>'
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="'+h+'" viewBox="0 0 960 '+h+'" role="img" aria-labelledby="t n" font-family="'+(style?.font??'Microsoft YaHei, sans-serif')+'"><title id="t">'+escape(title)+'</title><desc id="n">'+escape(note)+'</desc><rect width="960" height="'+h+'" fill="'+bg+'"/>'
  svg+=text(42,55,style?.titleSize??32,title)+text(42,91,16,note,gold)
  if(heat){
    const step=672/columns.length
    const center=(x,y,t,c)=>'<g text-anchor="middle">'+text(x,y,15,t,c)+'</g>'
    columns.forEach((col,j)=>svg+=center(244+(j+.5)*step,132,col,ink))
    rows.forEach(([name,cells],i)=>{
      const y=150+i*44
      svg+=text(42,y+23,18,name)
      cells.forEach((v,j)=>{
        const x=244+j*step
        svg+='<rect x="'+x+'" y="'+y+'" width="'+(step-4)+'" height="36" fill="'+(v===null?track:gold)+'" fill-opacity="'+(v===null?1:.08+.92*ratio(v))+'"/>'
        if(v!==null)svg+='<rect x="'+(x+step/2-26)+'" y="'+(y+6)+'" width="48" height="24" rx="4" fill="'+bg+'"/>'
        svg+=center(x+step/2-2,y+23,v===null?'—':v,ink)
      })
    })
    return svg+text(42,h-26,15,'色阶 0–'+scale+unit+'  ·  — 表示未记录，0 表示已确认零值',ink)+'</svg>\n'
  }
  if(type==='line'){
    const points=rows.map(([,v],i)=>[90+780*i/(rows.length-1),390-236*ratio(v)])
    svg+='<path d="M90 390 H870" stroke="'+ink+'"/><polyline fill="none" stroke="'+gold+'" stroke-width="3" points="'+points.join(' ')+'"/>'
    points.forEach(([x,y],i)=>{
      const [label,v]=rows[i]
      svg+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+gold+'"/><g text-anchor="middle">'+text(x,y-15,16,v)+text(x,428,16,label)+'</g>'
    })
    return svg+text(42,474,15,'等间隔 · 基线 0 · 上限 '+scale+unit,gold)+'</svg>\n'
  }
  rows.forEach(([name,v],i)=>{
    const y=125+i*44,c=v===peak&&peak?hot:gold
    svg+='\n<g id="row-'+i+'">'+text(42,y+15,18,name)
    if(type==='bar'){
      const width=600*ratio(v)
      svg+='<rect x="252" y="'+y+'" width="600" height="18" fill="'+track+'"/><rect x="252" y="'+y+'" width="'+width+'" height="18" fill="'+c+'"/>'
    }else if(type==='lollipop'){
      const x=252+600*ratio(v)
      svg+='<path d="M252 '+(y+9)+' H'+x+'" stroke="'+c+'" stroke-width="3"/><circle cx="'+x+'" cy="'+(y+9)+'" r="7" fill="'+c+'"/>'
    }else for(let j=0;j<v;j++)svg+='<circle cx="'+(264+j*30)+'" cy="'+(y+9)+'" r="9" fill="'+c+'"/>'
    svg+=text(878,y+16,20,v,c)+'</g>'
  })
  return svg+'\n'+text(42,h-26,15,type==='matrix'?'每点 1'+unit:scale?'左端为 0 · 满格 '+scale+unit:'全组为 0'+unit,gold)+'</svg>\n'
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [input,out,...extra]=process.argv.slice(2)
  if(input==='find')console.log(select(out,extra).join('\n')||'无匹配，回到 04 核对数据模型')
  else if(input==='check-design'){
    assert(out&&!extra.length,'用法 check-design DESIGN.md')
    const style=readDesign(out)
    console.log(style.id,style.version,...style.ratios)
    if(style.warning)console.warn(style.warning)
  }else{
    assert(out?.endsWith('.svg')&&(!extra.length||(extra.length===2&&extra[0]==='--design'&&extra[1])),
      '用法 input.json output.svg [--design DESIGN.md]')
    writeFileSync(out,render(JSON.parse(read(input)),extra[1]),{flag:'wx'})
  }
}
