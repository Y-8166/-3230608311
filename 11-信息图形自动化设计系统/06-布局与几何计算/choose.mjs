import assert from 'node:assert/strict'
import {render} from './atlas-board.mjs'
import {wheel} from './wheel.mjs'
import {rivers} from './rivers.mjs'
import {board} from './board.mjs'

export const choices=[
  {task:'trace',title:'三脉分流',action:'追踪来源',hint:'从上往下读山系、条目和部位。交叉处选中条目，可单独追踪色带。',limit:'带数按特征记录计算，不表示迁徙或地理距离。'},
  {task:'shared',title:'同征篇',action:'寻找同征',hint:'沿上方弧线找同征对象，再沿对应列读词。',limit:'只连接六个字段完全相同的记录，不合并相近词。'},
  {task:'parts',title:'六征环谱',action:'比较部位',hint:'从圆心向外数六圈。每颗珠代表一条特征，底部按山系统计。',limit:'各扇区等角，面积不表示数量。'},
  {task:'lookup',title:'原词矩阵',action:'逐项查词',hint:'沿行查找条目，再横向比较六列。横线表示未采录。',limit:'“无口”是明文记录，和横线含义不同。'}
]
export function compose(rows,task){
  assert(choices.some(c=>c.task===task),'请指定 trace、shared、parts 或 lookup')
  const ordered=[...rows].sort((x,y)=>x.特征ID<y.特征ID?-1:x.特征ID>y.特征ID?1:0)
  switch(task){
    case 'trace':return rivers(ordered).svg
    case 'shared':return render(ordered).svg
    case 'parts':return wheel(ordered).svg
    case 'lookup':return board(ordered,'B').svg
  }
}

// Mount one SVG at a time to avoid duplicate IDs. Download always uses untouched source.
function reader(data){
  const $=id=>document.getElementById(id)
  const {views,entries}=data
  const tab=$('tasks'),stage=$('stage'),select=$('member')
  let current,zoom=1,routes=[],afterRoutes
  function showEntry(id){
    const all=id===''
    const record=entries.find(a=>a.id===id)
    select.value=id
    const svg=stage.firstElementChild
    for(const el of routes)svg.insertBefore(el,afterRoutes)
    const keys=['data-member','data-entry','data-label','data-sector','data-target','data-route','data-features']
    for(const key of keys)for(const el of svg.querySelectorAll('['+key+']')){
      const value=el.getAttribute(key)
      const selected=value===id||value.split(' ').some(k=>k.startsWith(id+'-'))
      if(!value&&current.task==='lookup')continue
      el.style.opacity=all||selected?'1':key==='data-route'?'.09':'.32'
      if(key==='data-route'&&selected&&!all)svg.insertBefore(el,afterRoutes)
    }
    if(current.task==='lookup'){
      for(const el of svg.querySelectorAll('text')){
        if(entries.some(t=>t.name===el.textContent))el.style.opacity=all||el.textContent===record.name?'1':'.32'
      }
    }
    $('notes').replaceChildren()
    $('desc').textContent=all?current.limit:record.group+'  /  '+record.place+'  ·  '+record.items.length+' 条'
    if(!all)for(const v of record.items){
      const dt=document.createElement('dt'),dd=document.createElement('dd')
      dt.textContent=v.part+'   ·   '+v.word
      dd.textContent='「'+v.quote+'」  '+v.id
      $('notes').append(dt,dd)
    }
  }
  function resize(){
    stage.style.width=zoom===1?'100%':'max(1120px, 155%)'
    $('zoom').textContent=zoom===1?'放大读图':'适合窗口'
    $('viewport').scrollTo(0,0)
  }
  function change(v){
    current=v
    for(const el of tab.children)el.setAttribute('aria-pressed',String(el.dataset.task===v.task))
    $('name').textContent=v.title
    $('hint').textContent=v.hint
    stage.replaceChildren(new DOMParser().parseFromString(v.svg,'image/svg+xml').documentElement)
    const svg=stage.firstElementChild
    if(svg.localName!=='svg')throw Error('展板读取失败')
    svg.setAttribute('width','100%')
    svg.setAttribute('height','auto')
    const pick=el=>{
      const g=el.closest('[data-member],[data-entry],[data-sector],[data-label],[data-target],[data-route],[data-features]')
      if(!g)return
      const value=g.dataset.member||g.dataset.entry||g.dataset.sector||g.dataset.label||g.dataset.target||g.dataset.route||g.dataset.features
      if(!value)return
      const found=entries.find(a=>a.id===value||value.startsWith(a.id+'-'))
      if(found)showEntry(found.id)
    }
    routes=[...svg.querySelectorAll('[data-route]')]
    afterRoutes=routes.at(-1)?.nextSibling
    svg.onclick=e=>pick(e.target)
    showEntry(select.value)
    resize()
  }
  for(const a of entries)select.add(new Option(a.name,a.id))
  for(const v of views){
    const b=document.createElement('button')
    b.type='button'
    b.dataset.task=v.task
    b.textContent=v.action
    b.onclick=()=>change(v)
    tab.append(b)
  }
  select.onchange=()=>showEntry(select.value)
  $('clear').onclick=()=>showEntry('')
  $('zoom').onclick=()=>{zoom=zoom===1?2:1;resize()}
  $('save').onclick=()=>{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([current.svg],{type:'image/svg+xml;charset=utf-8'}))
    link.download='山海异形谱-'+current.title+'.svg'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),10000)
  }
  change(views[0])
}
export function buildReader(rows){
  const views=choices.map(v=>({...v,svg:compose(rows,v.task)}))
  const entries=[...new Set(rows.map(r=>r.条目ID))].sort().map(id=>{
    const records=rows.filter(r=>r.条目ID===id).sort((a,b)=>a.特征ID<b.特征ID?-1:a.特征ID>b.特征ID?1:0)
    const a=records[0]
    return {id,name:a.展示名,group:a.山系,place:a.山水定位,items:records.map(r=>({
      part:r.展示列,word:r.展示词,quote:r.原文定位词,id:r.特征ID
    }))}
  })
  const json=JSON.stringify({views,entries}).replaceAll('<','\\u003c')
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>山海异形谱 · 展板比选</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#ebe7db;color:#123c3c;font:16px/1.6 "Microsoft YaHei",sans-serif}
main{max-width:1500px;margin:auto;display:grid;grid-template-columns:338px minmax(0,1fr);gap:32px;padding:28px}
aside{padding:8px;align-self:start}h1,h2{font-family:STZhongsong,SimSun,serif;line-height:1.25;margin:12px 0}
h1{font-size:34px}h2{color:#a33720;font-size:26px}small{letter-spacing:.13em}nav,.tools{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:20px 0}
button,select{font:inherit;cursor:pointer;min-height:44px;border-radius:4px;background:#fff9e9;color:inherit;border:1px solid #bcb8a9}
button[aria-pressed=true],#save{background:#0b4241;border-color:#0b4241;color:white}button:hover{border-color:#ae4125}
select{width:100%;padding:6px}dt{font-weight:700}dd{margin:0 0 9px;font-size:14px;color:#435c55}
#viewport{height:calc(100vh - 56px);overflow:auto;overscroll-behavior:contain}
#stage{margin:auto}svg{display:block}svg [data-member],svg [data-route],svg [data-entry],svg [data-sector],svg [data-label],svg [data-target],svg [data-features]:not([data-features=""]){cursor:pointer}
#clear{background:none;min-height:38px;border:0;text-decoration:underline}
@media(max-width:760px){main{display:flex;flex-direction:column;gap:8px;padding:12px}aside{width:100%;padding:0}nav,.tools{margin:10px 0}#viewport{height:auto;max-height:85vh;overscroll-behavior:auto}p{margin:4px 0}dl{margin:0;max-height:134px;overflow:auto}h1{font-size:27px}h2{font-size:22px}}
</style><main><aside><small>南山经　/　S01　·　展板比选</small><h1>山海异形谱</h1>
<nav id="tasks" aria-label="阅读任务"></nav><h2 id="name"></h2><p id="hint"></p>
<div class="tools"><button id="zoom">放大读图</button><button id="save">导出整板 SVG</button></div>
<label for="member">查看条目与原文定位词</label><select id="member"><option value="">全部 12 个条目</option></select>
<button id="clear">取消高亮</button><div aria-live="polite"><p id="desc"></p><dl id="notes"></dl></div>
<small>当前样本共 33 条特征，切换版式保留所选条目。</small></aside>
<section id="viewport" aria-label="展板预览" tabindex="0"><div id="stage"></div></section></main>
<script>(${reader.toString().replaceAll('\r\n','\n')})(${json})</script></html>\n`
}
