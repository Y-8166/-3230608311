import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {render} from '../07-SVG生成系统/chart.mjs'
import {readDesign} from '../04-视觉风格系统/design.mjs'
import {verifyStyle} from './verify-style.mjs'

export function collisions(rects,box){
   const errors=new Set()
   for(const [i,a] of rects.entries()){
     if(a.x<0||a.y<0||a.x+a.width>box.width||a.y+a.height>box.height||!a.width||!a.height)errors.add(i)
     for(let j=0;j<i;j++){
       const b=rects[j]
       if(a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height){errors.add(i);errors.add(j)}
     }
   }
   return errors
}

export function review(inputs,style){
  assert(inputs.length>=1&&inputs.length<=12,'每次检查 1–12 张图')
  const profile=readDesign(style)
  const cards=inputs.map((input,i)=>{
    const svg=render(input,style)
    verifyStyle(input,style,svg)
    // Prefix only generator-owned attributes, never user text.
    const prefix='fig'+i+'-'
    const scoped=svg.replace(/<(svg|title|desc|g) ([^>]+)>/g,(_,tag,attrs)=>
      '<'+tag+' '+attrs.replace('id="','id="'+prefix).replace('aria-labelledby="t n"','aria-labelledby="'+prefix+'t '+prefix+'n"')+'>')
    let hint=''
    if(['bar','lollipop','matrix'].includes(input.type??'bar')){
      const peak=Math.max(...input.rows.map(row=>row[1]))
      const names=input.rows.filter(row=>row[1]===peak).map(row=>row[0]).join('、')
      const label=peak?'最高值 '+peak+input.unit+' · '+names:'本组均为 0'
      hint='<p>'+label.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</p>'
    }
    return '<figure><figcaption>图 '+(i+1)+' · <output>等待浏览器测量</output></figcaption><div>'+scoped+'</div>'+hint+'</figure>'
  })
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>图形校样 · ${profile.id}</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:4vw;max-width:1720px;background:#f3f2ed;color:#1d3230;font:16px/1.65 system-ui,sans-serif}
header{border-top:4px solid;padding:18px 0}h1{margin:8px 0;font-size:clamp(28px,4vw,54px);line-height:1.2}
small{letter-spacing:.1em}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,590px),1fr));gap:24px}
figure{min-width:0;margin:0;border-top:1px solid;padding-top:10px}figure:only-child{max-width:960px}figure p{overflow-wrap:anywhere;margin:.3em 0;color:#3a5350}
figcaption{margin-bottom:10px}figure div{overflow:auto}svg{display:block;width:100%;min-width:720px;height:auto}
.bad{color:#982b12;font-weight:700}svg .hit{stroke:#df3342;stroke-width:.6}
button{background:#1d4039;color:white;border:none;padding:9px 18px;font:inherit;cursor:pointer}
@media print{main{display:block}figure{break-inside:avoid}svg{min-width:0}button{display:none}}
</style>
<header><small>${profile.id} / ${profile.version}</small>
<h1>图形校样</h1><p>按输入次序排列，窄屏可横向查看。各图量尺独立，比较前请复核单位与上限。</p>
<p class="bad">${profile.warning}</p><button id="run">重新测量</button>　<span id="summary" role="status">待测</span></header>
<main>${cards.join('')}</main>
<footer><p>检查范围为当前字体下的文字框相交、越界及屏幕字号。未检查字体缺字、图文遮挡、读者理解或印刷效果。请保留人工前检与终测。</p></footer>
<script>
${collisions.toString()}
function measure(){
 let flagged=0
 for(const fig of document.querySelectorAll('figure')){
   const svg=fig.querySelector('svg'),box=svg.viewBox.baseVal
   const small=new Set()
   const labels=Array.from(svg.querySelectorAll('text'))
   const rects=labels.map(t=>{t.classList.remove('hit');return t.getBBox()})
   const errors=collisions(rects,box)
   const scale=svg.getBoundingClientRect().width/box.width
   labels.forEach((t,i)=>{if(parseFloat(getComputedStyle(t).fontSize)*scale<11)small.add(i)})
   for(const i of errors)labels[i].classList.add('hit')
   const out=fig.querySelector('output')
   out.textContent='越界或相交 '+errors.size+' 项 · 小于 11 px '+small.size+' 项'
   out.classList.toggle('bad',!!(errors.size||small.size))
   if(errors.size||small.size)flagged++
 }
 document.getElementById('summary').textContent='已测 '+document.querySelectorAll('figure').length+' 图，需复看 '+flagged+' 图'
}
document.getElementById('run').onclick=measure
document.fonts.ready.then(measure)
addEventListener('resize',measure)
</script></html>`
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [style,out,...files]=process.argv.slice(2)
  assert(out?.endsWith('.html')&&files.length,'用法 DESIGN.md review.html 输入.json [更多.json]')
  const inputs=files.map(file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,'')))
  writeFileSync(out,review(inputs,style),{flag:'wx'})
}
