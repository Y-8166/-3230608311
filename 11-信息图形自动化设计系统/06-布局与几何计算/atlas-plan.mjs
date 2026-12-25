import assert from 'node:assert/strict'
import {focusPlan} from '../05-图形创意变体/transfer/focus.mjs'

function orders(a){
  if(a.length<2)return [a]
  return a.flatMap((v,i)=>orders(a.filter((_,j)=>j!==i)).map(rest=>[v,...rest]))
}

// Keep each family together. Optimize within families and across family orders.
// The search is bounded because the number of permutations grows factorially.
export function sequence(families,edges,anchor){
  const ids=families.flat(),count=ids.length
  assert(count>0&&new Set(ids).size===count&&ids.includes(anchor))
  assert(families.every(g=>g.length>0)&&edges.every(g=>g.length>=2&&new Set(g).size===g.length&&g.every(id=>ids.includes(id))))
  const factorial=n=>{let v=1;for(let j=2;j<=n;j++)v*=j;return v}
  const trials=families.reduce((n,g)=>n*factorial(g.length),factorial(families.length))
  assert(trials<=120000,'排列过多，请先确定分组或拆分比较任务')
  const index=new Map(ids.map((id,i)=>[id,i]))
  const branches=edges.map(g=>g.map(id=>index.get(id)))
  const options=families.map(g=>orders(g.map(id=>index.get(id))))
  const rank=new Array(count)
  let best
  function visit(order,i,start){
    if(i<order.length){
      for(const option of order[i]){
        option.forEach((item,j)=>rank[item]=start+j)
        visit(order,i+1,start+option.length)
      }
      return
    }
    let span=0,cross=0
    const bounds=branches.map(edge=>{
      const p=edge.map(v=>rank[v]),lo=Math.min(...p),hi=Math.max(...p)
      span+=hi-lo
      return [lo,hi]
    })
    bounds.forEach(([a,b],j)=>{
      for(let k=0;k<j;k++){
        const [c,d]=bounds[k]
        if((a<c&&c<b&&b<d)||(c<a&&a<d&&d<b))cross++
      }
    })
    const offset=Math.abs(rank[index.get(anchor)]-(count-1)/2)
    if(!best||cross<best.cross||cross===best.cross&&(span<best.span||span===best.span&&offset<best.offset))
      best={trials,cross,span,offset,order:ids.slice().sort((a,b)=>rank[index.get(a)]-rank[index.get(b)])}
  }
  for(const order of orders(options))visit(order,0,0)
  return best
}

export const axes=['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表']
export function plan(rows){
  const ids=[...new Set(rows.map(r=>r.条目ID))]
  const mountains=[...new Set(rows.map(r=>r.山系))]
  assert.equal(ids.length,12)
  assert.equal(rows.length,33)
  // Illustrations have a fixed subject index, even if the input order changes.
  const index=['九尾狐（通称）','猼訑','长右','䍺','鹿蜀','旋龟','虎蛟','彘','赤鱬','瞿如','颙（顒）','鴸']
  for(const r of rows){
    assert(/^S01-(0[1-9]|1[0-2])$/.test(r.条目ID))
    assert.equal(r.展示名,index[Number(r.条目ID.slice(-2))-1],'条目与图标不匹配')
  }
  const focus='S01-05'
  const byId=new Map(rows.map(a=>[a.特征ID,a]))
  const shared=new Map()
  for(const id of ids){
    const p=focusPlan(rows,id)
    for(const g of p.groups)if(g.ids.length>1)shared.set(g.key,{
      label:g.label.replace('9尾','九尾').replace('4耳','四耳'),ids:g.ids,subjects:g.ids.map(k=>byId.get(k).条目ID)
    })
  }
  const links=[...shared.values()]
  assert.equal(links.length,5)
  const groups=mountains.map(m=>ids.filter(k=>rows.some(a=>a.条目ID===k&&a.山系===m)))
  const search=sequence(groups,links.map(a=>a.subjects),focus)
  const entries=search.order.map(id=>{
    const own=rows.filter(a=>a.条目ID===id)
    const cells=axes.map(axis=>own.filter(a=>a.展示列===axis).map(a=>({id:a.特征ID,word:a.展示词})))
    assert(cells.every(g=>g.length<=2)&&cells.flat().length===own.length)
    return {id,name:own[0].展示名,range:own[0].山系,cells}
  })
  const ranges=[...new Set(entries.map(a=>a.range))].map(label=>({
    label,columns:entries.map((e,i)=>e.range===label?i:-1).filter(i=>i>=0),
    counts:axes.map(k=>rows.filter(a=>a.山系===label&&a.展示列===k).length)
  }))
  for(const edge of links)edge.cols=edge.subjects.map(id=>search.order.indexOf(id)).sort((a,b)=>a-b)
  return {focus,search,links,entries,ranges}
}
