import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const pw=createRequire(import.meta.url)('playwright')
const args=process.argv.slice(2)
const preview=args.at(-1)==='--preview'
if(preview)args.pop()
assert(args.length<=1)
const file=args[0]?pathToFileURL(args[0]):new URL('../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/08-设计实施/展板排版试验/六征环谱/wheel.svg',import.meta.url)
const {layout}=JSON.parse(readFileSync(new URL('layout.json',file),'utf8'))
const browser=await pw.chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true})
try{
  const page=await browser.newPage({viewport:{width:1800,height:2400}})
  await page.goto(file.href)
  const report=await page.evaluate(async blocks=>{
    const svg=document.documentElement
    svg.setAttribute('width','1800')
    svg.setAttribute('height','2400')
    await document.fonts.ready
    const all=sel=>[...svg.querySelectorAll(sel)]
    const texts=all('text').map(t=>({...t.getBoundingClientRect().toJSON(),label:t.textContent}))
    const overflow=texts.filter(b=>b.left<30||b.top<30||b.right>1770||b.bottom>2370)
    const collisions=texts.flatMap((b,i)=>texts.slice(i+1).filter(c=>
      b.left<c.right&&b.right>c.left&&b.top<c.bottom&&b.bottom>c.top).map(c=>[b.label,c.label]))
    const badLabels=blocks.filter(b=>{
      const group=all('[data-label]').find(g=>g.dataset.label===b.key)
      if(!group)return true
      const c=group.getBoundingClientRect()
      return c.left<b.x-.05||c.top<b.y-.05||c.right>b.x+b.w+.05||c.bottom>b.y+b.h+.05
    })
    return {texts:texts.length,labels:all('[data-label]').length,overflow,collisions,badLabels}
  },layout.blocks)
  console.log(report)
  assert.equal(report.texts,94)
  assert.equal(report.labels,12)
  assert.deepEqual([...report.overflow,...report.collisions,...report.badLabels],[])
  if(preview){
    const data=await page.evaluate(async()=>{
      const xml=new XMLSerializer().serializeToString(document.documentElement)
      const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}))
      try{
        const image=new Image()
        image.src=url
        await image.decode()
        const canvas=document.createElementNS('http://www.w3.org/1999/xhtml','canvas')
        canvas.width=1800
        canvas.height=2400
        canvas.getContext('2d').drawImage(image,0,0)
        return canvas.toDataURL('image/png').split(',')[1]
      }finally{URL.revokeObjectURL(url)}
    })
    writeFileSync(new URL('preview.png',file),Buffer.from(data,'base64'),{flag:'wx'})
  }
}finally{await browser.close()}
