// Keep this module usable offline in both Node and a local browser tab.
export function requireValue(ok,message){
  if(!ok)throw new Error(message)
}
export function parseTable(input){
  const s=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
  requireValue(s.length<=3000000&&!s.includes('\uFFFD'),'请使用不超过 300 万字符的 UTF-8 文件')
  const sep=s.split('\n')[0].includes('\t')?'\t':','
  let row=[],value='',quoted=false,closed=false
  const result=[]
  for(let i=0;i<=s.length;i++){
    const ch=s[i]??'\n'
    if(quoted){
      if(ch!=='"')value+=ch
      else if(s[i+1]==='"'){value+='"';i++}
      else{quoted=false;closed=true}
    }else if(ch===sep||ch==='\n'){
      row.push(value.trim());value='';closed=false
      if(ch==='\n'){
        if(row.length!==1||row[0])result.push(row)
        row=[]
      }
    }else if(ch==='"'&&!value&&!closed)quoted=true
    else{requireValue(ch!=='"'&&!closed,'引号格式错误，请重新导出 CSV');value+=ch}
  }
  requireValue(!quoted&&result.length>=2,'缺少数据行或引号未闭合')
  const header=result.shift()
  requireValue(header.length>=2&&header.every(Boolean)&&new Set(header).size===header.length,'表头为空或重复')
  return result.map((fields,i)=>{
    requireValue(fields.length===header.length,'第 '+(i+1)+' 条记录的字段数与表头不符')
    return Object.fromEntries(header.map((k,j)=>[k,fields[j]]))
  })
}
export function propose(rows){
  const fields=Object.keys(rows[0]??{})
  const match=rx=>fields.find(k=>rx.test(k))
  const id=match(/^(食品编号|特征ID|事件ID|案例编号|case_id|记录编号|编号|id)$/i)
  const group=match(/^(主类别|展示列|案例类型|回段|类别|类型|分组|category|group)$/i)
  const name=match(/^(早餐名称|展示名|事件摘要|案例名称|中文题名|名称|name)$/i)
  const motif=match(/^(食品编号|早餐名称)$/)?'food':match(/^(案例编号|case_id)$/)?'book':'plain'
  return {id:id||'',group:group||'',name:name||'',motif}
}
function clean(s,n,what){
  requireValue(typeof s==='string'&&s.trim()&&Array.from(s).length<=n&&!/[\p{Cc}\p{Cf}\p{Cs}\uffff\ufffe]/u.test(s),what+'为空、超长或含不可见字符')
  return s.normalize('NFKC').trim()
}
export function analyze(rows,config){
  const {id,group,name='',motif,domain=[],mode='auto'}=config
  requireValue(rows.length>0&&rows.length<=15000,'支持 1–15000 条原表记录')
  requireValue(['book','food','plain'].includes(motif)&&['auto','bar','unit'].includes(mode),'不支持该图形选项')
  requireValue(id&&group&&id!==group&&[id,group,name].filter(Boolean).every(k=>Object.hasOwn(rows[0],k)),'请选择两个不同字段作为编号和分组')
  const all=new Map(),classes=new Map()
  const prepare=label=>({label,ids:[],records:0})
  for(const v of domain){
    const key=clean(v,12,'类别')
    requireValue(!classes.has(key),'类别清单重复')
    classes.set(key,prepare(v))
  }
  for(const [i,row] of rows.entries()){
    const key=clean(row[id],80,'第 '+(i+1)+' 行编号'),category=clean(row[group],12,'第 '+(i+1)+' 行分组')
    const label=name?clean(row[name],90,'第 '+(i+1)+' 行名称'):key
    if(!classes.has(category)){
      requireValue(!domain.length,'类别清单没有覆盖 '+row[group])
      classes.set(category,prepare(row[group]))
    }
    const c=classes.get(category)
    requireValue(c.label===row[group],'存在仅全半角不同的分组，请先统一')
    const existing=all.get(key)
    if(existing){
      requireValue(existing.id===row[id]&&existing.group===category&&existing.name===label,'编号 '+key+' 对应多个类别、名称或写法，请先消歧')
      existing.lines.push(i+1)
    }else{
      all.set(key,{id:row[id],name:label,group:category,lines:[i+1]})
      c.ids.push(row[id])
    }
    c.records++
  }
  const groups=[...classes.values()]
  if(!domain.length)groups.sort((a,b)=>b.ids.length-a.ids.length)
  requireValue(groups.length>=2&&groups.length<=24,'一次比较 2–24 个类别。请更换分组，记录没有被截断')
  const max=Math.max(...groups.map(g=>g.ids.length)),units=mode==='unit'||mode==='auto'&&max<=24&&all.size<=160
  requireValue(!units||max<=24&&all.size<=160,'单位图限每组 24 个、合计 160 个，请切换条形图')
  const repeated=rows.length-all.size
  const highest=groups.filter(g=>g.ids.length===max).map(g=>g.label)
  const theme={book:'书页表示研究档案，插画页数不代表案例数。',food:'蒸笼只提示餐食主题，不推断原料、地域或制作工艺。',plain:'仅保留数据标记与文字。'}[motif]
  return {title:clean(config.title,14,'图名'),unit:clean(config.unit,4,'单位'),scope:clean(config.scope,42,'样本说明'),
    fields:{id,group,name},motif,theme,mode:units?'unit':'bar',groups,highest,max,total:all.size,records:rows.length,
    comparison:units?'一格一编号，各行同尺寸。':'共用零基线，按编号数等比例绘制。',
    secondary:repeated?'同一编号可对应多行，点击类别查看各编号对应的原表行。':'每个编号只出现一次，不重复画相同的行数图。',
    warning:domain.length?'按给定清单补出未出现的类别。':'仅列出现的类别，未出现不推定为零。',
    decisions:[
      {role:'主图',method:units?'单位网格':'水平条形',reason:mode==='auto'?(units?'数量适合逐个点读。':'单行或总数超出单位图容量，用长度对比。'):'手动指定，已检查图形容量。'},
      {role:'辅助',method:repeated?'分组与原行对照':'明细索引',reason:'以 '+id+' 为键，按 '+group+' 回查。'},
      {role:'弃选',method:'面积或堆叠占比',reason:'当前只比较编号数。未证明样本覆盖全部对象。'}
    ],entries:[...all.values()]}
}

export function examples(plan,archive){
  const pattern=plan.mode==='unit'?/单位图|单位点|单位格|点阵|单位符号/:/条形|柱状|条图|柱图|排名条|横条|横向条|柱形|排行条|对比柱/
  const seen=new Set()
  return archive.filter(r=>{
    if(!pattern.test(r.模块)||seen.has(r.案例编号))return false
    seen.add(r.案例编号)
    return true
  }).slice(0,3)
}
