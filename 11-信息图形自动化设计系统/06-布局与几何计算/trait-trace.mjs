// A shared word can span several subjects. Never join by printed text.
export function traceIndex(data){
  const group=new Map()
  for(const e of data.entries)for(const r of e.records){
    if(!group.has(r.key))group.set(r.key,[])
    group.get(r.key).push({id:r.id,subject:e.id,name:e.name,quote:r.quote,source:r.source})
  }
  return data.entries.flatMap(e=>e.records.map(r=>({
    id:r.id,subject:e.id,name:e.name,axis:r.axis,label:r.label,
    quote:r.quote,source:r.source,peers:group.get(r.key).filter(a=>a.id!==r.id)
  })))
}

const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

// The same listener works on a plate or a comparison sheet. Every occurrence
// has the source record ID, including the evidence panel. No inline CSV as code.
export function bindTrace(root){
  const elements=[...root.querySelectorAll('[data-record],[data-link]')]
  const buttons=[...root.querySelectorAll('button[data-record]')]
  const links=new Map(buttons.map(b=>[b.dataset.record,JSON.parse(b.dataset.peers)]))
  const status=root.querySelector('[role="status"]')
  const clear=root.querySelector('[data-reset]')
  const key=a=>a.dataset.record??a.dataset.link
  const byId=new Map(buttons.map(b=>[b.dataset.record,b]))
  function select(id){
    if(!links.has(id))id=null
    const active=new Set(id?[id,...links.get(id)]:[])
    for(const a of elements){
      a.classList.toggle('trace-on',active.has(key(a)))
      a.classList.toggle('trace-off',!!id&&!active.has(key(a)))
      a.setAttribute('aria-pressed',String(id===key(a)))
    }
    status.textContent=id?[...active].map(k=>byId.get(k).textContent).join('　／　')+
      (active.size===1?'　仅此条目有记录':''):'选择形态词或连线，查看同征条目及原文。'
  }
  for(const a of elements){
    if(!links.has(key(a)))throw Error('未登记的采录编号')
    a.addEventListener('click',()=>select(key(a)))
    if(a.tagName.toLowerCase()==='button')continue
    a.setAttribute('role','button')
    a.setAttribute('aria-label',byId.get(key(a)).textContent)
    a.setAttribute('tabindex','0')
    a.addEventListener('keydown',ev=>{
      if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();select(key(a))}
    })
  }
  root.addEventListener('keydown',ev=>{if(ev.key==='Escape')select(null)})
  clear.addEventListener('click',()=>select(null))
  select(null)
}

// Only pass trusted SVG markup from the project renderers to this function.
export function tracePage(data,view,marks='',title='形态采录对照'){
  const list=traceIndex(data).map(r=>'<button type="button" data-record="'+esc(r.id)+
    '" data-peers="'+esc(JSON.stringify(r.peers.map(p=>p.id)))+'">'+
    esc(r.name+' · '+r.label+'「'+r.quote+'」 '+r.source+' / '+r.id)+'</button>').join('\n')
  return `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<style>
body{margin:0;background:#e8e6dc;color:#163335;font:16px/1.5 system-ui,sans-serif}
main{max-width:1440px;margin:auto;background:#faf7ed}
nav{position:sticky;top:0;display:flex;align-items:center;gap:16px;background:#123335;color:white;z-index:1;padding:10px 3%}
[role=status]{flex:1;max-height:24vh;overflow:auto;overflow-wrap:anywhere}
section{overflow:auto}svg{display:block;width:100%;min-width:960px}
[data-record],[data-link],button{cursor:pointer;scroll-margin-top:35vh}
.trace-off{opacity:.32}.trace-on text{fill:#a02e16;font-weight:bold;text-decoration:underline}
.trace-on path{stroke:#a02e16;stroke-width:3}
aside{padding:2%;display:flex;flex-wrap:wrap;gap:8px}
button{border:1px solid #a8b9b3;border-radius:4px;background:#fffdf6;color:#123335;padding:8px 12px;font:inherit}
button.trace-on{background:#923019;color:white}
button.trace-off{opacity:.72}
:focus-visible{outline:3px solid #ed9224}
@media(max-width:680px){nav,button{font-size:14px}aside button{width:100%;text-align:left}}
</style>
<main><nav><div role="status"></div><button data-reset>显示全部</button></nav>
<section>${marks}${view}</section><aside>${list}</aside></main>
<script>(${bindTrace.toString()})(document)</script></html>\n`
}
