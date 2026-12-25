import {panels} from './draw.mjs'

function run(){
  const {rows,p}=JSON.parse(document.querySelector('#payload').textContent)
  const byId=id=>document.getElementById(id)
  const journey=p.kind==='tower',choice=byId('choice'),list=byId('list')
  const keys=journey?p.bins.map((_,i)=>'b'+i):rows.map(r=>r.id)
  const title=i=>journey?(i*10+1)+'–'+(i*10+10)+' 回':rows[i].name
  const add=(parent,tag,label)=>{
    const el=document.createElement(tag)
    el.textContent=label
    parent.append(el)
    return el
  }
  keys.forEach((key,i)=>{add(choice,'option',title(i)).value=key})
  if(journey)for(let n=1;n<=100;n++)add(byId('chapter'),'option','第 '+n+' 回').value=String(n)
  byId('chapter').onchange=e=>{
    const n=Number(e.target.value)
    if(n)show('b'+Math.floor((n-1)/10),n)
    else show(choice.value)
  }
  byId('zoom').onclick=()=>{
    const large=document.body.classList.toggle('large')
    byId('zoom').textContent=large?'恢复全图':'放大读图'
    byId('zoom').setAttribute('aria-pressed',String(large))
  }
  const defaults=journey?'b'+p.peak:p.other
  function show(key,chapter){
    const index=keys.indexOf(key)
    if(index<0)return
    choice.value=key
    for(const el of document.querySelectorAll('[data-pick]')){
      const active=el.dataset.pick===key
      el.classList.toggle('on',active)
      el.setAttribute('aria-pressed',String(active))
    }
    for(const el of document.querySelectorAll('[data-chapter]'))el.classList.toggle('focus',Number(el.dataset.chapter)===chapter)
    const current=journey?null:rows[index]
    const ids=journey?(chapter?p.cells[chapter-1]:p.bins[index]):[]
    const items=journey?ids.map(id=>rows.find(r=>r.id===id)):current.features
    byId('summary').textContent=journey?(chapter?'第 '+chapter+' 回':title(index))+' · '+items.length+' 件选例':
      current.name+' · '+current.site+' · '+items.length+' 条特征'
    byId('chapter').value=chapter?String(chapter):''
    byId('read').textContent=byId('summary').textContent+'　查看记录 ↓'
    byId('hint').textContent=journey?'本段涉及 '+p.cells.slice(index*10,index*10+10).filter(a=>a.length).length+' 回。选例仍待复核，事件编号不表示回次。':
      '主图固定展示九尾狐。'+(current.id===p.fox?'狐形与九尾分别计一条。':current.id===p.other?'两者同为九尾，猼訑另有羊形、四耳和目在背。':'与狐形记录对照，未采录不等于不存在。')
    list.replaceChildren()
    if(!items.length)add(list,'li','此处没有选录事件，不能据此推断原著没有情节。')
    for(const a of items){
      const li=add(list,'li','')
      add(li,'small',a.id+'  /  '+(journey?'第 '+a.chapter+' 回':a.column))
      add(li,'strong',journey?a.name+' · '+a.label:a.label+' · '+a.quote)
      add(li,'span',journey?a.field+' · '+a.status:a.part+' · '+a.attribute+' · '+a.status)
      const url=new URL(a.url)
      if(url.protocol==='https:'&&['zh.wikisource.org','www.shidianguji.com'].includes(url.hostname)){
        const anchor=add(li,'a','查原文 ↗')
        anchor.href=url.href
        anchor.target='_blank'
        anchor.rel='noopener noreferrer'
      }
    }
    byId('all').disabled=!journey||!chapter
  }
  for(const el of document.querySelectorAll('[data-pick]')){
    const key=el.dataset.pick
    el.setAttribute('role','button')
    el.setAttribute('tabindex','0')
    el.setAttribute('aria-label','查看'+title(keys.indexOf(key)))
    el.onclick=e=>show(key,Number(e.target.closest('[data-chapter]')?.dataset.chapter)||null)
    el.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();show(key)}}
  }
  for(const el of document.querySelectorAll('[data-tail]'))el.onclick=()=>show(p.fox)
  choice.onchange=()=>show(choice.value)
  byId('reset').onclick=()=>show(defaults)
  byId('all').onclick=()=>show(choice.value)
  for(const step of [-1,1])byId(step<0?'back':'next').onclick=()=>show(keys[(choice.selectedIndex+step+keys.length)%keys.length])
  show(defaults)
}
export function html(rows,p){
  const journey=p.kind==='tower',title=journey?'百回浮屠':'同是九尾'
  const helper=journey?'选塔窗查一回，选条形查十回。下方可核对人物、摘要和来源。':'选矩阵行查特征，选尾巴回看九尾狐。'
  const [main,side]=panels(rows,p)
  const payload=JSON.stringify({rows,p}).replaceAll('<','\\u003c')
  return `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · 主辅图联读</title>
<style>
*{box-sizing:border-box}body{margin:0;--bg:#fbf4e4;--ink:#164c46;--accent:#95361f;--line:#c2ac83;background:var(--bg);color:var(--ink);font:16px/1.55 "Microsoft YaHei",sans-serif}
body.night{--bg:#14282c;--ink:#fff2cf;--line:#866e49;--accent:#ffc383}
main{max-width:1320px;margin:auto;padding:20px 3vw 42px}header,nav{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header{justify-content:space-between;border-block:1px solid var(--line);padding:10px 0}
h1{font:700 clamp(32px,4vw,56px) SimSun,serif;letter-spacing:.06em;margin:0}
header p{margin:0}.sheet{overflow:auto}#zoom{display:none}#read{position:sticky;top:0;z-index:2;margin:0;padding:8px 0;display:block;width:100%;background:var(--bg);text-decoration:none;font-size:16px} .views{display:grid;grid-template-columns:760fr 700fr;align-items:start}
svg{width:100%;display:block;font-family:"Microsoft YaHei",SimSun,sans-serif;stroke-linejoin:round;stroke-linecap:round}
[data-pick],[data-tail]{cursor:pointer}[data-pick]:is(.on,:hover,:focus-visible)>rect:first-child,.focus>rect:first-child{stroke:var(--accent);stroke-width:3}
.focus>rect:first-child{stroke-width:5}
button,select{border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink);font:inherit;padding:9px 14px;min-height:44px}
button:not(:disabled),select{cursor:pointer}button:disabled{opacity:.43}button:focus-visible,select:focus-visible{outline:3px solid var(--accent)}
nav{padding-top:20px;border-top:1px solid var(--line)}h2{font:700 26px SimSun,serif;margin-bottom:6px}#hint{margin-top:3px}
ul{padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(255px,100%),1fr));gap:14px}li{padding:16px 0;border-top:1px solid var(--line)}li>*{display:block}strong{font-size:18px;margin:6px 0}small,a{color:var(--accent)}a{margin-top:10px;width:fit-content}
@media(max-width:800px){#zoom{display:block}.large .sheet svg{min-width:710px}.views{display:block}main{padding:14px}nav{gap:7px}select{max-width:100%}header p{font-size:14px}button{padding:8px 12px}}
</style>
<body class="${journey?'night':''}"><main><header><h1>${title}</h1><p>${helper} </p><button id="zoom" aria-pressed="false">放大读图</button></header><a id="read" href="#details">查看记录 ↓</a>
<div class="views"><div class="sheet"><svg viewBox="0 0 760 960" aria-label="${title}主图">${main}</svg></div><div class="sheet"><svg viewBox="0 0 700 960" aria-label="辅助图">${side}</svg></div></div>
<nav id="details"><button id="back">上一项</button><select aria-label="选择${journey?'回段':'条目'}" id="choice"></select><button id="next">下一项</button>
<select id="chapter" aria-label="选择回次" ${journey?'':'hidden'}><option value="">按整段看</option></select><button id="all" ${journey?'':'hidden'}>整段记录</button><button id="reset">重置</button></nav>
<h2 id="summary" aria-live="polite"></h2><p id="hint"></p><ul id="list"></ul>
<noscript>需启用 JavaScript 才能切换明细。静态图保留全部分组。</noscript></main>
<script type="application/json" id="payload">${payload}</script><script>(${run.toString().replaceAll('\r\n','\n')})()</script></body></html>\n`
}
