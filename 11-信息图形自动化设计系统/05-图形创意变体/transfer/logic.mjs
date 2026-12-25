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
  for(const field of header)clean(field,120,'表头')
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
  const {id,group,name='',motif,domain=[],mode='auto',split=''}=config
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
  const max=Math.max(...groups.map(g=>g.ids.length)),units=!split&&(mode==='unit'||mode==='auto'&&max<=24&&all.size<=160)
  requireValue(!units||max<=24&&all.size<=160,'单位图限每组 24 个、合计 160 个，请切换条形图')
  const repeated=rows.length-all.size
  const highest=groups.filter(g=>g.ids.length===max).map(g=>g.label)
  const theme={book:'书页表示研究档案，插画页数不代表案例数。',food:'蒸笼只提示餐食主题，不推断原料、地域或制作工艺。',plain:'仅保留数据标记与文字。'}[motif]
  const plan={title:clean(config.title,14,'图名'),unit:clean(config.unit,4,'单位'),scope:clean(config.scope,42,'样本说明'),
    fields:{id,group,name},motif,theme,mode:units?'unit':'bar',groups,highest,max,total:all.size,records:rows.length,
    comparison:units?'一格一编号，各行同尺寸。':'共用零基线，按编号数等比例绘制。',
    secondary:repeated?'同一编号可对应多行，点击类别查看各编号对应的原表行。':'每个编号只出现一次，不重复画相同的行数图。',
    warning:domain.length?'按给定清单补出未出现的类别。':'仅列出现的类别，未出现不推定为零。',
    decisions:[
      {role:'主图',method:units?'单位网格':'水平条形',reason:mode==='auto'?(units?'数量适合逐个点读。':'单行或总数超出单位图容量，用长度对比。'):'手动指定，已检查图形容量。'},
      {role:'辅助',method:repeated?'分组与原行对照':'明细索引',reason:'以 '+id+' 为键，按 '+group+' 回查。'},
      {role:'弃选',method:'面积或堆叠占比',reason:'当前只比较编号数。未证明样本覆盖全部对象。'}
    ],entries:[...all.values()]}
  return split?crossTab(plan,rows,split,config.layout||'auto'):plan
}

export function examples(plan,archive,basis){
  if(plan.focus)return focusRefs(archive,basis)
  if(plan.split)return references(plan,archive)
  const pattern=plan.mode==='unit'?/单位图|单位点|单位格|点阵|单位符号/:/条形|柱状|条图|柱图|排名条|横条|横向条|柱形|排行条|对比柱/
  const seen=new Set()
  return archive.filter(r=>{
    if(!pattern.test(r.模块)||seen.has(r.案例编号))return false
    seen.add(r.案例编号)
    return true
  }).slice(0,3)
}

function crossTab(plan,rows,split,request){
  const {id,group}=plan.fields
  requireValue(split!==id&&split!==group&&Object.hasOwn(rows[0],split),'第二分组必须独立于编号及第一分组')
  const columns=new Map()
  for(const e of plan.entries){
    const labels=e.lines.map(n=>rows[n-1][split])
    const key=clean(labels[0],10,'第二分组')
    requireValue(labels.every(label=>label===labels[0]),'编号 '+e.id+' 跨列，不能按互斥类别重复计数')
    if(!columns.has(key))columns.set(key,{label:labels[0],count:0})
    const col=columns.get(key)
    requireValue(col.label===labels[0],'第二分组中存在写法冲突，请统一')
    col.count++
    e.column=col.label
  }
  const cols=[...columns.values()]
  requireValue(cols.length>=2&&cols.length<=8,'第二分组支持 2–8 个实际类别，未自动合并或截断')
  const byId=new Map(plan.entries.map(e=>[e.id,e]))
  const cells=plan.groups.map(g=>cols.map(col=>{
    const ids=g.ids.filter(key=>byId.get(key).column===col.label)
    return {ids,records:ids.reduce((n,key)=>n+byId.get(key).lines.length,0)}
  }))
  const peak=Math.max(...cells.flat().map(c=>c.ids.length))
  const canDot=peak<=12&&plan.total<=240
  const layout=request==='auto'?(cols.length===2?'barcell':cols.length<=4&&canDot?'dots':'matrix'):request
  requireValue(['matrix','barcell','dots'].includes(layout),'未知的交叉图形')
  requireValue(layout!=='dots'||canDot,'单格超过 12 个编号或总量超过 240，请改用色阶矩阵或格内条形')
  const options={
    matrix:['色阶矩阵','颜色越深，编号越多。全图共用五级色阶，浅米色为零。'],
    barcell:['格内条形','各格从零起，等长表示等量。朱红标出全图最大值。'],
    dots:['单位点阵','一点一个编号，每六点换行。朱红标出全图最大值。']
  }
  const [label,comparison]=options[layout]
  const reason=request!=='auto'?'手动选择，已检查容量。':cols.length===2?'两列并排，使用同尺条形比较。':
    layout==='dots'?'列数少且各格不超过十二项，适合逐个点读。':'列数或密度较高，用统一色阶和数字查找。'
  const symbols=group==='展示列'&&plan.groups.every(g=>['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表'].includes(g.label))
  return {...plan,fields:{...plan.fields,split},split,cols,cells,peak,canDot,layout,mode:layout,comparison,
    theme:symbols?'部位图标仅标识行，图标细节不代表特征数量。':plan.theme,
    symbols,secondary:'同一编号只进入一个格子。0 表示所选样本中没有匹配记录。',
    decisions:[{role:'主图',method:label,reason},{role:'辅助',method:'行列合计与记录反查',reason:'用 '+id+' 贯穿两个分组。'},
      {role:'弃选',method:'逐列归一化',reason:'列总量可能不同，格内保持同一尺度，不能据此判断比例。'}]}
}

// Borrow only the encoding method. A reference cannot override data capacity.
export function references(plan,archive){
  const methods=[
    ['barcell','01-CASE-0003','地区水平条形','用同一基线比较长度，移到每列的格内。'],
    ['dots','01-CASE-0004','年月矩阵｜事件网格/单位图','借用一格多记号，每点只计一个编号。'],
    ['matrix','01-CASE-0013','队×月热图','借用行列位置与明度，改为显示计数，不套用原作排名。']
  ]
  const matches=methods.map(([layout,id,name,idea])=>{
    const module=archive.find(r=>r.案例编号===id&&r.模块===name)
    return module?{...module,layout,idea,eligible:layout!=='dots'||plan.canDot}:null
  }).filter(Boolean)
  return matches.sort((a,b)=>Number(b.layout===plan.layout)-Number(a.layout===plan.layout))
}
