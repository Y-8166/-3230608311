import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {parseTable} from '../05-图形创意变体/transfer/logic.mjs'
import {axes} from './atlas-plan.mjs'
import {channels} from './alluvial.mjs'
import {rivers} from './rivers.mjs'
import {compose,buildReader,choices} from './choose.mjs'

const base=new URL('../../99-信息图形设计项目/3230608311-杨子杰+山海经瑞兽凶兽信息可视化设计/',import.meta.url)
const read=f=>readFileSync(new URL(f,base),'utf8').replaceAll('\r\n','\n')
const rows=parseTable(read('03-数据集与统计派生/山海异形谱-形态采录.csv'))
const folder='08-设计实施/展板排版试验/'
const args=process.argv.slice(2)
if(args[0]==='--task'){
  assert(args.length===3&&args[2].endsWith('.svg'),'--task <trace|parts|shared|lookup> <new.svg>')
  writeFileSync(args[2],compose(rows,args[1]),{flag:'wx'})
  console.log('已导出',args[2])
}else{
  run()
}

function run(){
  const {layout,svg}=rivers(rows)
  const {sources,stations,targets,paths,unit,search}=layout
  assert.equal(search.trials,103680)
  assert(search.crossings<=search.before)
  const crossings=list=>list.reduce((s,x,i)=>s+list.slice(0,i).filter(y=>y>x).length,0)
  assert.equal(crossings(paths.map(x=>x.from)),0)
  assert.equal(crossings(paths.map(x=>x.to)),search.crossings)
  // Baseline first consolidates scattered members within each family, then sorts
  // records within a member by the same sink order used for the optimized plan.
  const baseline=[]
  for(const group of new Set(rows.map(a=>a.山系))){
    const own=rows.filter(a=>a.山系===group)
    for(const id of new Set(own.map(a=>a.条目ID))){
      baseline.push(...own.filter(a=>a.条目ID===id).map(a=>axes.indexOf(a.展示列)).sort((a,b)=>a-b))
    }
  }
  assert.equal(crossings(baseline),search.before)
  for(const [bins,field,pos] of [[sources,'山系','from'],[stations,'条目ID','via'],[targets,'展示列','to']]){
    bins.forEach(({key,count,start,x,w},i)=>{
      const ids=rows.filter(a=>a[field]===key).map(a=>a.特征ID)
      assert.equal(ids.length,count)
      const actual=paths.filter(p=>ids.includes(p.id)).map(p=>p[pos]).sort((a,b)=>a-b)
      assert.deepEqual(actual,Array.from({length:count},(_,j)=>start+unit*j))
      assert(count*unit<=w&&x-w/2>=71.99&&x+w/2<=1728.01)
      if(i)assert(x-w/2>=bins[i-1].x+bins[i-1].w/2+9.99)
    })
  }
  function checkDrawing(s){
    const routes=[...s.matchAll(/<g data-route="([^"]+)">(.+?)<\/g>/g)]
    assert.deepEqual(routes.map(m=>m[1]).sort(),rows.map(a=>a.特征ID).sort())
    for(const [,id,body] of routes){
      const route=paths.find(v=>v.id===id),row=rows.find(a=>a.特征ID===id)
      assert.deepEqual([route.group,route.member,route.sink],[row.山系,row.条目ID,row.展示列])
      assert(s.includes('data-term="'+id+'"><text')&&s.split('data-term="'+id+'">')[1].split('</g>')[0].includes('>'+row.展示词+'</text>'))
      const pieces=[...body.matchAll(/<path d="([^"]+)"/g)]
      assert.equal(pieces.length,2)
      for(const [i,[,d]] of pieces.entries()){
        const [a,b,y,z]=i?[route.via,route.to,1280,1820]:[route.from,route.via,683,923]
        const m=(y+z)/2
        assert.deepEqual(d.match(/-?\d+(?:\.\d+)?/g).map(Number),
          [a,y,a,m,b,m,b,z,unit,b+unit,m,a+unit,m,a+unit,y].map(v=>+v.toFixed(3)))
      }
    }
    const bins=[...s.matchAll(/data-bin="([^|]+)\|([^"]+)"><text [^>]+>(\d+)<\/text>/g)]
    assert.equal(new Set(bins.map(a=>a[1]+'|'+a[2])).size,18)
    for(const [,group,sink,k] of bins)assert.equal(+k,rows.filter(a=>a.山系===group&&a.展示列===sink).length)
  }
  checkDrawing(svg)
  for(const bad of [svg.replace('h26C','h12C'),svg.replace(' 1280C',' 1260C'),svg.replace('data-route="S01','data-route="S99')]){
    assert.throws(()=>checkDrawing(bad))
  }
  assert.equal(compose([...rows].reverse(),'trace')===svg,true)
  assert.throws(()=>compose(rows,'other'))
  assert.throws(()=>compose(rows.map((r,i)=>i?r:{...r,展示名:'鹿蜀'}),'trace'))
  const sample=[{id:'1',group:'甲',member:'A',sink:'左'},{id:'2',group:'乙',member:'B',sink:'右'}]
  const graph=r=>channels(r,['右','左','空'])
  assert.equal(graph(sample).search.crossings,0)
  assert.equal(graph(sample).targets[2].count,0)
  assert.throws(()=>graph([...sample,sample[0]]))
  assert.throws(()=>graph([sample[0],{...sample[1],member:'A'}]))
  assert.throws(()=>channels(sample,['右']))
  assert.throws(()=>channels(sample,['右','左'],{width:210}))
  const old=['同征篇/atlas.svg','六征环谱/wheel.svg','B.svg']
  for(const [i,file] of old.entries())assert(compose(rows,choices[i+1].task)===read(folder+file),'原有试排不一致 '+file)
  const files={'rivers.svg':svg,'channels.json':JSON.stringify(layout,null,2)+'\n','index.html':buildReader(rows)}
  if(args.length){
    assert(args.length===2&&args[0]==='--export'&&args[1].trim())
    mkdirSync(args[1])
    for(const [file,body] of Object.entries(files))writeFileSync(join(args[1],file),body,{flag:'wx'})
  }else for(const [file,body] of Object.entries(files))assert(read(folder+'三脉分流/'+file)===body,file+' 存档已过期')
  console.log('PASS: 4 tasks / 33 paths / 18 cells / crossings',search.before,'->',search.crossings)
}
