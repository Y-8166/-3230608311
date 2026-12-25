import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {render} from '../07-SVG生成系统/chart.mjs'
import {readDesign} from '../04-视觉风格系统/design.mjs'

// Only these three attributes may vary in the generator's canonical output.
function invariant(svg){
  return svg.replace(/ (fill|stroke)="#[\da-fA-F]{6}"/g,' $1="COLOR"')
    .replace(/font-family="[^"]+"/,'font-family="FONT"')
    .replace(/(<text x="42" y="55" fill="COLOR" font-size=")\d+"/,'$1SIZE"')
}
export function verifyStyle(input,path,svg){
  const style=readDesign(path)
  const clean=svg.replaceAll('\r\n','\n')
  assert.equal(invariant(clean),invariant(render(input)),'数据、标签、透明度、图层或几何发生变化')
  assert.equal(clean,render(input,path),'文件与指定风格不匹配')
  return style.id+'@'+style.version
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [data,style,file]=process.argv.slice(2)
  const read=p=>readFileSync(p,'utf8').replace(/^\uFEFF/,'')
  console.log('OK',verifyStyle(JSON.parse(read(data)),style,read(file)))
}
