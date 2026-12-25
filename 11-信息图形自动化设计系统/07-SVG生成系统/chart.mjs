import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const read=p=>readFileSync(p,'utf8').replace(/^\uFEFF/,'').trim()
export function select(term){
  assert(term.trim(),'请输入检索词')
  return read(new URL('../02-图形智能选型/映射.csv',import.meta.url)).split(/\r?\n/).slice(1)
    .filter(row=>row.toLowerCase().includes(term.trim().toLowerCase()))
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const themes={ink:['#15191c','#faf1dc','#e7b66a','#3c4142','#fa846b'],paper:['#fffaf1','#2c2421','#8c4320','#ede4d6','#a62819']}
export function render({title,note,unit,rows,theme='paper',type='bar'}){
  const valid=(s,n)=>assert(typeof s==='string'&&s.trim()&&s.length<=n&&!/[\x00-\x1f]/.test(s),'文字为空、超长或含控制符')
  valid(title,24);valid(note,48);valid(unit,4)
  assert(['bar','matrix'].includes(type)&&Object.hasOwn(themes,theme))
  assert(rows.length>0&&rows.length<=30)
  const [bg,ink,gold,track,hot]=themes[theme]
  const labels=new Set()
  for(const [name,v] of rows){
    valid(name,10);assert(!labels.has(name),'重复类别');labels.add(name)
    assert(Number.isInteger(v)&&v>=0&&v<=999999,'要求非负整数')
  }
  const peak=Math.max(...rows.map(r=>r[1])),h=194+rows.length*44
  if(type==='matrix')assert(peak<=20,'点阵最多20列')
  const text=(x,y,size,t,c=ink)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'">'+escape(String(t))+'</text>'
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="'+h+'" viewBox="0 0 960 '+h+'" role="img" aria-labelledby="t n" font-family="Microsoft YaHei, sans-serif"><title id="t">'+escape(title)+'</title><desc id="n">'+escape(note)+'</desc><rect width="960" height="'+h+'" fill="'+bg+'"/>'
  svg+=text(42,55,32,title)+text(42,91,16,note,gold)
  rows.forEach(([name,v],i)=>{
    const y=125+i*44,c=v===peak&&peak?hot:gold
    svg+='\n<g id="row-'+i+'">'+text(42,y+15,18,name)
    if(type==='bar'){
      const width=peak?600*v/peak:0
      svg+='<rect x="252" y="'+y+'" width="600" height="18" fill="'+track+'"/><rect x="252" y="'+y+'" width="'+width+'" height="18" fill="'+c+'"/>'
    }else for(let j=0;j<v;j++)svg+='<circle cx="'+(264+j*30)+'" cy="'+(y+9)+'" r="9" fill="'+c+'"/>'
    svg+=text(878,y+16,20,v,c)+'</g>'
  })
  return svg+'\n'+text(42,h-26,15,type==='bar'?'左端为 0 · 满格 '+peak+unit:'每点 1'+unit,gold)+'</svg>\n'
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [input,out]=process.argv.slice(2)
  if(input==='find')console.log(select(out).join('\n')||'无匹配，回到 04 核对数据模型')
  else {assert(out?.endsWith('.svg'));writeFileSync(out,render(JSON.parse(read(input))),{flag:'wx'})}
}
