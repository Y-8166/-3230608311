import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {choices} from './choose.mjs'
const root=new URL('../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/08-设计实施/展板排版试验/',import.meta.url)
const browser=await createRequire(import.meta.url)('playwright').chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true})
try{
  for(const width of [1440,390]){
    const p=await browser.newPage({viewport:{width,height:920}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(new URL('三脉分流/index.html',root).href)
    await p.waitForSelector('#stage svg',{timeout:5000})
    const routes=()=>p.locator('[data-route]').evaluateAll(nodes=>nodes.map(a=>a.dataset.route))
    const ids=await routes()
    assert.equal(ids.length,33)
    let count=0
    for(let i=1;i<=12;i++){
      const id='S01-'+String(i).padStart(2,'0')
      await p.selectOption('#member',id)
      const expected=ids.filter(k=>k.startsWith(id+'-'))
      count+=expected.length
      assert.equal(await p.locator('#notes dt').count(),expected.length)
      assert.deepEqual(await p.locator('[data-route]').evaluateAll(ns=>ns.filter(n=>n.style.opacity==='1').map(n=>n.dataset.route)),expected)
    }
    assert.equal(count,33)
    await p.click('#clear')
    assert.deepEqual(await routes(),ids)
    await p.locator('[data-member="S01-05"] circle').click({position:{x:57,y:57},timeout:2500}).catch(async()=>{
      await p.locator('[data-member="S01-05"] text').first().click()
    })
    assert.equal(await p.inputValue('#member'),'S01-05')
    for(const [i,v] of choices.entries()){
      await p.click('[data-task="'+v.task+'"]')
      assert.equal(await p.inputValue('#member'),'S01-05')
      assert.equal(await p.locator('#notes dt').count(),4)
      assert.equal(await p.locator('#name').textContent(),v.title)
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      const download=p.waitForEvent('download')
      await p.click('#save')
      const actual=readFileSync(await (await download).path(),'utf8')
      const path=['三脉分流/rivers.svg','同征篇/atlas.svg','六征环谱/wheel.svg','B.svg'][i]
      assert(actual===readFileSync(new URL(path,root),'utf8').replaceAll('\r\n','\n'),'导出与存档不符')
      await p.click('#zoom')
      assert(await p.evaluate(()=>document.getElementById('stage').offsetWidth>=1120))
      await p.click('#zoom')
    }
    assert.deepEqual(errors,[])
    console.log('PASS:',width,'12 subjects, 4 switches and downloads')
    await p.close()
  }
  const p=await browser.newPage()
  await p.goto(new URL('三脉分流/rivers.svg',root).href)
  const metrics=await p.evaluate(async()=>{
    const root=document.documentElement
    root.setAttribute('width','1800')
    root.setAttribute('height','2400')
    await document.fonts.ready
    const boxes=[...document.querySelectorAll('text')].map(t=>({...t.getBoundingClientRect().toJSON(),label:t.textContent}))
    const outside=boxes.filter(b=>b.x<30||b.y<30||b.right>1770||b.bottom>2370)
    const overlap=boxes.flatMap((b,i)=>boxes.slice(i+1).filter(a=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top).map(a=>[b.label,a.label]))
    return {count:boxes.length,outside,overlap}
  })
  console.log(metrics)
  assert.equal(metrics.count,104)
  assert.deepEqual([...metrics.outside,...metrics.overlap],[])
}finally{await browser.close()}
