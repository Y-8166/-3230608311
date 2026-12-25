// Inline the same pure modules used by the tests. No network calls or persistence.
export function page(data,code){
  const boot=function(){
    const samples=JSON.parse(document.getElementById('data').textContent)
    const el=k=>document.getElementById(k)
    const button=(parent,tag,content)=>{
      const node=document.createElement(tag)
      node.textContent=content
      parent.append(node)
      return node
    }
    let selected=null,lastDomain='',rows=[],plan=null,svg='',fromFile=0
    function fail(message){
      plan=null
      svg=''
      el('status').textContent=message
      for(const id of ['chart','list','reference','info','details','compact','cellnav'])el(id).replaceChildren()
      el('svg').disabled=el('json').disabled=true
    }
    function inspect(index,col=-1){
      selected={index,col}
      const row=plan.groups[index]
      const g=col<0?row:{...plan.cells[index][col],label:row.label+' × '+plan.cols[col].label}
      el('cellnav').replaceChildren()
      if(plan.split){
        const choices=['整行',...plan.cols.map((c,j)=>c.label+' · '+plan.cells[index][j].ids.length)]
        choices.forEach((title,j)=>{
          const b=button(el('cellnav'),'button',title)
          b.setAttribute('aria-pressed',String(j-1===col))
          b.onclick=()=>inspect(index,j-1)
        })
      }
      const ids=new Set(g.ids)
      el('chart').querySelectorAll('[data-index]').forEach(a=>a.classList.toggle('selected',+a.dataset.index===index&&Number(a.dataset.col??-1)===col))
      for(const [i,btn] of [...el('compact').children].entries())btn.setAttribute('aria-pressed',String(i===index))
      el('details').textContent=g.label+' · '+ids.size+' '+plan.unit+' / '+g.records+' 行'
      el('list').replaceChildren()
      if(plan.focus){
        const self=plan.focus
        const other=plan.entries.filter(a=>ids.has(a.id)&&a.subject!==self)
        for(const peer of other){
          const jump=button(el('list'),'button','以'+peer.name+'为参照')
          jump.onclick=()=>{
            const key=row.key
            el('focus').value=peer.subject
            refresh()
            if(plan)inspect(plan.groups.findIndex(g=>g.key===key))
            el('chart').scrollIntoView({block:'start'})
          }
        }
      }
      if(!ids.size)button(el('list'),'p',col>=0?'此组合在当前样本中没有匹配的编号。':'完整类别清单中包含此项，本次输入没有对应记录。')
      for(const a of plan.entries){
        if(!ids.has(a.id))continue
        const item=button(el('list'),'details','')
        button(item,'summary',(plan.focus?a.evidence+'　'+a.place+'　':'')+a.id+(a.name===a.id?'':'　'+a.name)+'　· '+a.lines.length+' 行')
        item.ontoggle=()=>{
          if(!item.open||item.children.length>1)return
          for(const n of a.lines){
            const row=rows[n-1]
            button(item,'p','第 '+n+' 条　'+Object.entries(row).map(([k,v])=>k+' '+(v||'未填')).join(' ｜ '))
          }
        }
      }
    }
    function refresh(){
      if(!rows.length)return
      const focus=el('focus').value
      for(const k of ['id','group','name','split','motif','domain','title','unit','scope'])el(k).disabled=!!focus
      document.querySelector('aside').classList.toggle('reading',!!focus)
      el('guide').textContent=rows===samples[2].rows?'查看鹿蜀四征':'试读山海 · 鹿蜀四征'
      el('guide').hidden=!!focus||el('sample').value==='-1'
      el('art').disabled=!!focus&&focus!=='S01-05'
      el('mode').disabled=!!focus||!!el('split').value
      el('layout').disabled=!!focus||!el('split').value
      try{
        const cfg=Object.fromEntries(['id','name','group','title','scope','unit','motif','mode','split','layout'].map(k=>[k,el(k).value]))
        cfg.domain=el('domain').value.split(/\r?\n/).map(a=>a.trim()).filter(Boolean)
        const keep=plan&&(focus?focus===plan.focus:!plan.focus&&plan.fields.group===cfg.group&&plan.fields.id===cfg.id&&
          (plan.split||'')===cfg.split&&el('domain').value===lastDomain)
        lastDomain=el('domain').value
        plan=focus?focusPlan(rows,focus):analyze(rows,cfg)
        const art=el('art').checked
        svg=focus?drawFocus(plan,art):draw(plan,art)
        el('status').textContent=''
        el('chart').innerHTML=svg
        el('chart').classList.toggle('wide',!!plan.cols&&plan.cols.length>5)
        el('info').textContent=(focus?'本图涉及 '+plan.total+' 条特征记录。':plan.records+' 行 → '+plan.total+' 个唯一编号。')+plan.decisions[0].reason+plan.secondary+(art||focus&&!plan.horse?plan.theme:'插画已隐藏。')
        el('svg').disabled=el('json').disabled=false
        for(const node of el('chart').querySelectorAll('[data-index]')){
          node.setAttribute('tabindex','0')
          node.setAttribute('role','button')
          const col=Number(node.dataset.col??-1)
          node.setAttribute('aria-label','查阅'+plan.groups[+node.dataset.index].label+(col<0?'':' '+plan.cols[col].label+' '+plan.cells[+node.dataset.index][col].ids.length))
          node.onclick=()=>inspect(+node.dataset.index,col)
          node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();node.onclick()}}
        }
        el('compact').replaceChildren()
        plan.groups.forEach((g,i)=>{
          const btn=button(el('compact'),'button',g.label+' · '+g.ids.length+' '+plan.unit)
          btn.onclick=()=>inspect(i)
        })
        if(keep&&selected)inspect(selected.index,selected.col)
        else inspect(plan.groups.findIndex(g=>g.ids.length===plan.max))
        related()
      }catch(e){fail(e.message)}
    }
    function related(){
        el('reference').replaceChildren()
        if(!plan)return
        const q=el('lookup').value.trim().toLowerCase()
        const matches=q?samples[0].rows.filter(r=>[r.案例编号,r.案例名称,r.模块,r.职责].some(v=>v.toLowerCase().includes(q))):examples(plan,samples[0].rows,samples[2].basis)
        if(!matches.length)button(el('reference'),'p','没有匹配的模块，请换一个词。')
        for(const a of matches.slice(0,12)){
          const box=button(el('reference'),'article','')
          button(box,'small',a.案例编号+'  /  '+a.案例名称)
          button(box,'strong',a.模块)
          button(box,'p',a.边界)
          if(a.evidence)button(box,'p','原图读法 · '+a.evidence.阅读机制)
          if(a.idea)button(box,'p','本图借用 · '+a.idea)
          if(a.layout){
            const label={matrix:'色阶矩阵',dots:'单位点阵',barcell:'格内条形'}[a.layout]
            const apply=button(box,'button',a.eligible?(a.layout===plan.layout?'当前画法 · ':'试用 · ')+label:'点阵超出容量')
            apply.disabled=!a.eligible||a.layout===plan.layout
            apply.onclick=()=>{
              el('layout').value=a.layout
              refresh()
              el('chart').scrollIntoView({block:'start'})
            }
          }
        }
    }
    el('lookup').oninput=related
    document.querySelector('.file').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();el('file').click()}}
    function setRows(a){
      selected=null
      rows=a.rows
      const focus=el('focus')
      focus.replaceChildren()
      button(focus,'option','全表分组').value=''
      focus.parentNode.hidden=a!==samples[2]
      if(a===samples[2]){
        const names=new Map(rows.map(r=>[r.条目ID,r.展示名]))
        for(const [key,name] of [...names].sort(([a],[b])=>Number(b==='S01-05')-Number(a==='S01-05')))
          button(focus,'option',key==='S01-05'?'鹿蜀 · 图解':name).value=key
      }
      const initial=propose(rows)
      for(const k of ['id','group','name','split']){
        const select=el(k)
        select.replaceChildren()
        button(select,'option',k==='name'?'仅用编号':k==='split'?'不拆分':'请选择字段').value=''
        for(const f of Object.keys(rows[0]))button(select,'option',f).value=f
        select.value=initial[k]||''
      }
      el('split').value=a.cross||''
      el('layout').value='auto'
      el('motif').value=initial.motif
      el('art').checked=true
      el('mode').value='auto'
      for(const k of ['title','unit','scope'])el(k).value=a[k]
      el('domain').value=a.domain.join('\n')
      el('lookup').value=''
      el('sample').value=String(samples.indexOf(a))
      refresh()
    }
    el('guide').onclick=()=>{
      fromFile++
      if(rows!==samples[2].rows)setRows(samples[2])
      el('focus').value='S01-05'
      el('art').checked=true
      refresh()
    }
    samples.forEach((a,i)=>button(el('sample'),'option',a.title).value=i)
    button(el('sample'),'option','本地导入').value='-1'
    el('sample').lastChild.disabled=true
    el('sample').onchange=()=>{fromFile++;setRows(samples[+el('sample').value])}
    el('file').onchange=async()=>{
      const f=el('file').files[0]
      if(!f)return
      const version=++fromFile
      el('file').value=''
      try{
        requireValue(f.size<=10000000,'文件过大，请导出单表')
        const input=await f.text()
        if(version!==fromFile)return
        const source=parseTable(input)
        setRows({title:'分类名录',scope:'导入样本，范围及来源待核。',unit:'条',rows:source,domain:[]})
      }catch(e){
        if(version!==fromFile)return
        el('guide').hidden=true
        document.querySelector('aside').classList.remove('reading')
        rows=[]
        el('focus').value=''
        el('focus').parentNode.hidden=true
        el('sample').value='-1'
        fail(e.message)
      }
    }
    for(const k of ['id','name','group','motif','mode','art','split','layout','focus'])el(k).onchange=refresh
    for(const k of ['title','unit','scope','domain'])el(k).oninput=refresh
    function save(ext,content){
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([content],{type:ext==='svg'?'image/svg+xml':'application/json'}))
      link.download='study.'+ext
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),3000)
    }
    el('svg').onclick=()=>{if(plan)save('svg',svg)}
    el('json').onclick=()=>{if(plan)save('json',JSON.stringify({...plan,showArt:el('art').checked&&(plan.motif!=='plain'||!!plan.symbols),references:examples(plan,samples[0].rows,samples[2].basis)},null,2))}
    el('zoom').onclick=()=>{const big=el('chart').classList.toggle('large');el('zoom').textContent=big?'适应宽度':'放大读图'}
    setRows(samples[0])
  }
  return `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:">
<title>图形试绘台 · 主题与分类</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f8f5ec;color:#163e39;font:15px/1.6 "Microsoft YaHei",sans-serif}
main{max-width:1540px;margin:auto;padding:22px 3vw}h1,h2{font-family:STSong,SimSun,serif}h1{font-size:34px;letter-spacing:.1em;margin:0}h2{font-size:23px;margin:18px 0 8px}
header,.buttons,.pair{display:flex;gap:10px;align-items:center;flex-wrap:wrap}header{justify-content:space-between;padding-bottom:15px;border-bottom:2px solid #163e39}
button,.file,select,input,textarea{background:#fffdf6;color:inherit;font:inherit;border:1px solid #b3b8a6;padding:8px 11px;min-height:43px;border-radius:5px}
button,.file,select{cursor:pointer}button:first-child,.file{background:#154d43;color:#fff;border-color:#154d43}button:disabled{opacity:.5;cursor:default}
select,input:not([type=checkbox]),textarea{width:100%;display:block;margin-top:4px;min-width:0}#file{display:none}input[type=checkbox]{vertical-align:middle;min-height:0;width:18px;height:18px}
.buttons{margin:12px 0}.workspace{display:grid;grid-template-columns:270px minmax(0,1fr);gap:30px;margin-top:18px}
aside>label,.pair{display:block;margin:10px 0}.pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
#chart{overflow:auto}#chart svg{width:100%;height:auto;display:block}#chart.large svg{min-width:1250px}#chart.wide.large svg{min-width:1860px}#cellnav button,#compact button{overflow-wrap:anywhere;max-width:100%}
[data-index]{cursor:pointer}[data-index]:is(:hover,:focus,.selected)>rect:first-child{stroke:#ad492b;stroke-width:2}
#status{color:#96351d;font-weight:bold}#status:empty{display:none}#reference{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:16px}
article{border-top:2px solid #976442;padding:12px 0}article strong{display:block;margin-top:6px}small{color:#6a5033}article p{margin:6px 0}
#list{max-height:310px;overflow:auto}details{border-top:1px solid #d3cdbb;padding:9px 0;overflow-wrap:anywhere}summary{cursor:pointer}
details p{padding-left:20px}#info{color:#35504a}#cellnav{display:flex;flex-wrap:wrap;gap:6px;margin:9px 0}#cellnav button{color:#154d43;background:#fffdf6}#cellnav button[aria-pressed=true]{color:white;background:#154d43}#compact{display:none}#lookup{margin:8px 0 16px}button:focus-visible,select:focus-visible,.file:focus-within{outline:3px solid #bd4b29}
[hidden],.touch{display:none}#list>button{margin:0 6px 8px 0}#focus{border-color:#b44025;color:#88341f}aside.reading>label:has(#id,#group,#name,#split,#layout),aside.reading>.pair,aside.reading>details,aside.reading>small{display:none}#guide{margin-top:5px;color:#8d391d;border-color:#b89b75}
@media(max-width:850px){.touch{display:block;margin-bottom:8px}#compact{display:flex;gap:6px;overflow:auto;padding:6px 0}#compact button{white-space:nowrap;background:#fffdf6;color:#163e39}#compact [aria-pressed=true]{color:white;background:#154d43}.workspace{display:flex;flex-direction:column;gap:8px}aside{display:grid;grid-template-columns:1fr 1fr;align-items:start;gap:8px}aside>*{min-width:0}aside>label,.pair{margin:0}
aside>details,aside>small,.pair{grid-column:1/-1}main{padding:14px}h1{font-size:27px}.buttons{gap:6px}button{font-size:14px}}
</style>
<main><header><h1>图形试绘台</h1><label class="file" tabindex="0">导入 CSV / TSV<input type="file" id="file" accept=".csv,.tsv"></label></header>
<div class="workspace"><aside>
<label>样本<select id="sample"></select></label>
<button id="guide">试读山海 · 鹿蜀四征</button>
<label hidden>同征对照 · 选择参照条目<select id="focus"></select><small>选鹿蜀可点图查证，选全表分组返回。</small></label>
<label>唯一编号<select id="id"></select></label>
<label>行分组<select id="group"></select></label>
<label>列分组<select id="split"></select></label>
<label>交叉图形<select id="layout"><option value="auto">按数据选择</option><option value="matrix">色阶矩阵</option><option value="barcell">格内条形</option><option value="dots">单位点阵</option></select></label>
<label>显示名称<select id="name"></select></label>
<div class="pair"><label>主题插画<select id="motif"><option value="book">图书</option><option value="food">餐食</option><option value="plain">按部位匹配或留空</option></select></label>
<label>单组图形<select id="mode"><option value="auto">自动</option><option value="unit">单位图</option><option value="bar">条形图</option></select></label></div>
<label><input type="checkbox" id="art" checked> 显示插画</label>
<details><summary>标题、单位与完整类别</summary>
<label>图名<input id="title" maxlength="14"></label><label>单位<input id="unit" maxlength="4"></label>
<label>样本说明<input id="scope" maxlength="42"></label>
<label>完整行类别，每行一项<textarea rows="6" id="domain"></textarea></label>
<small>只在确认完整范围后填写。按此顺序显示，未出现项计零。换分组时请同步调整。</small></details>
<small>列分组选“不拆分”可回到单组图形。导入 UTF-8 单表。重复编号只计一次。页面不上传数据，导出的 JSON 包含编号与名称。</small></aside>
<section><div id="status" role="alert"></div><small class="touch">可放大读图，也可在图下横滑选行，再点列名查看编号。</small><div id="chart"></div>
<div class="buttons"><button id="svg">导出 SVG</button><button id="json">导出方案 JSON</button><button id="zoom">放大读图</button></div>
<p id="info"></p><div id="compact" aria-label="横向滑动选择类别"></div><div id="cellnav"></div><h2 id="details"></h2><div id="list"></div>
<h2>从案例找画法</h2><small>清空搜索框可看推荐案例。交叉图可试用下方画法，同征对照只显示构图依据。也可在 293 条模块记录中搜索，按索引顺序展示前 12 条。</small>
<input id="lookup" type="search" placeholder="输入案例名、模块名或职责，例如 鸟、矩阵、主图" aria-label="搜索参考案例"><div id="reference"></div>
</section></div></main><script type="application/json" id="data">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>
<script>${code}
(${boot.toString().replaceAll('\r\n','\n')})()</script></html>\n`
}
