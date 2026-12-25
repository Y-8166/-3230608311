import {requireValue} from './logic.mjs'
// A term is an exact tuple. For example, 鱼身 and 鱼形 stay distinct.
const matchKeys=['展示列','部位','属性','词项','数值','单位']
const signature=a=>JSON.stringify(matchKeys.map(k=>a[k]))
export function focusPlan(rows,focus){
  const people=new Map(),ids=new Set(),seen=new Set(),columns=new Set()
  for(const r of rows){
    for(const key of ['条目ID','特征ID','展示名','山系','山水定位','展示词','原文定位词','证据状态','来源ID',...matchKeys.slice(0,3)])
      requireValue(r[key]?.trim(),'缺少 '+key)
    requireValue(matchKeys.every(k=>typeof r[k]==='string')&&(r.词项||r.数值&&r.单位),'形态字段不完整')
    requireValue(r.特征ID.startsWith(r.条目ID+'-'),'编号与所属条目不符')
    const subject=[r.展示名,r.山系,r.山水定位].join('/')
    requireValue(!people.has(r.条目ID)||people.get(r.条目ID)===subject,'同一条目定位冲突')
    people.set(r.条目ID,subject)
    columns.add(r.山系)
    const pair=r.条目ID+'|'+signature(r)
    requireValue(!ids.has(r.特征ID)&&!seen.has(pair),'特征编号重复或同一条目重复记录同征')
    ids.add(r.特征ID)
    seen.add(pair)
  }
  const target=rows.filter(r=>r.条目ID===focus)
  requireValue(target.length>=1&&target.length<=6&&columns.size===3,'此版仅供三山系、每个参照条目一至六征的采录表')
  const head=target[0],entries=[],cols=[...columns].map(label=>({label,count:0}))
  const groups=target.map(row=>{
    const matches=[]
    rows.forEach((r,i)=>{
      if(signature(row)!==signature(r))return
      matches.push(r.特征ID)
      entries.push({id:r.特征ID,name:r.展示名,subject:r.条目ID,lines:[i+1],column:r.山系,
        evidence:r.原文定位词,place:r.山水定位,status:r.证据状态,source:r.来源ID})
    })
    return {label:row.展示词,quote:row.原文定位词,source:row.特征ID,key:signature(row),ids:matches,records:matches.length}
  })
  const cells=groups.map(g=>cols.map(c=>{
    const list=entries.filter(e=>g.ids.includes(e.id)&&e.column===c.label)
    const names=list.map(e=>e.name).join('、')
    requireValue(Array.from(names).length<=10,'同征名单超出此图宽度，改用明细表')
    c.count+=list.length
    return {ids:list.map(e=>e.id),names,records:list.length}
  }))
  const horse=focus==='S01-05'
  if(horse){
    const contract=[['基本形体','整体','形似','马','','','其狀如馬','马形'],['头面','首','颜色','白','','','白首','白首'],
      ['尾部','尾','颜色','赤','','','赤尾','赤尾'],['纹色与体表','体表','纹样','虎纹','','','其文如虎','虎纹']]
    requireValue(head.展示名==='鹿蜀'&&head.山水定位==='杻阳山'&&target.length===4&&target.every((a,i)=>
      a.特征ID===focus+'-F0'+(i+1)&&a.证据状态==='正文明记'&&a.来源ID==='S01'&&
      JSON.stringify([...matchKeys.map(k=>a[k]),a.原文定位词,a.展示词])===JSON.stringify(contract[i])),'鹿蜀形态与图中定位不一致，请复核底表')
  }
  const max=Math.max(...groups.map(g=>g.records))
  return {focus,title:head.展示名,place:head.山水定位,range:head.山系,horse,motif:horse?'lushu':'plain',unit:'条',
    fields:{id:'特征ID',name:'展示名',group:'展示词',split:'山系'},matchKeys,split:'山系',groups,cells,cols,entries,max,
    records:entries.length,total:entries.length,subjects:people.size,sourceRows:rows.length,
    mode:'focus',theme:horse?'马形、白首、赤尾和虎纹分别对应一条采录。姿态与纹路数量只作示意。':'本条仅提供文字对照。',
    secondary:'每行包含参照条目。点名称或横线可按山系查证。各行有重复条目，不能相加当作兽数。',
    decisions:[{role:'对照',method:'逐征查同',reason:'从 '+people.size+' 个条目的 '+rows.length+' 条特征中，按部位、属性等六项精确匹配。'}]}
}

export function focusRefs(archive,basis){
  const picks=[['12-CASE-0004','中心面部半剖母图','用主体轮廓标出证据位置，序号连接对照行。'],
    ['10-CASE-0003','白圆局部放大','同一编号在插画和对照表中重复展示，仅计一次。']]
  return picks.map(([id,name,idea])=>{
    const item=archive.find(r=>r.案例编号===id&&r.模块===name)
    requireValue(item,'案例模块变更，请复核')
    const evidence=basis.filter(a=>a.case_id===id&&a.模块===name)
    requireValue(evidence.length===1&&evidence[0].数据连接键&&evidence[0].阅读机制,'原图证据缺失或重复')
    return {...item,idea,evidence:evidence[0]}
  })
}
