import assert from 'node:assert/strict'

// Distribute surplus after reserving minimum heights. Search column splits on a 12-column grid.
export function arrange(rows,box={x:84,y:268,w:1632,h:1940},gap=48){
  const {x,y,w,h}=box
  assert([x,y,w,h,gap].every(Number.isFinite)&&w>0&&h>0&&gap>=0)
  const keys=rows.flatMap(r=>r.items.map(i=>i.key))
  assert(keys.length&&keys.every(Boolean)&&new Set(keys).size===keys.length,'模块标识重复或为空')
  const total=rows.reduce((n,r)=>n+r.weight,0)
  const extra=h-gap*(rows.length-1)-rows.reduce((n,r)=>n+r.min,0)
  assert(extra>=0,'高度不足，需删减模块或另分一页')
  let top=y
  const blocks=[]
  for(const {items,min,weight} of rows){
    assert(min>0&&weight>0&&Number.isFinite(min+weight)&&items.length>=1&&items.length<=2)
    const height=min+extra*weight/total
    let best
    for(let n=1;n<=12;n++){
      const spans=items.length===1?[12]:[n,12-n]
      const widths=spans.map(s=>(w+gap)*s/12-gap)
      if(items.some((m,i)=>!(m.minWidth>0&&widths[i]>=m.minWidth&&m.ratio>0&&Number.isFinite(m.ratio))))continue
      const cost=items.reduce((v,m,i)=>v+Math.abs(Math.log(widths[i]/height/m.ratio)),0)
      if(!best||cost<best.cost)best={widths,cost}
    }
    assert(best,'宽度不足，需调整分栏')
    let left=x
    items.forEach((m,i)=>{
      const width=best.widths[i]
      blocks.push({key:m.key,x:left,y:top,w:width,h:height})
      left+=width+gap
    })
    top+=height+gap
  }
  validate(blocks,box)
  return blocks
}

export function validate(blocks,box){
  for(const [i,b] of blocks.entries()){
    assert(b.w>0&&b.h>0&&b.x>=box.x&&b.y>=box.y&&b.x+b.w<=box.x+box.w+.001&&b.y+b.h<=box.y+box.h+.001,'模块越界')
    for(const c of blocks.slice(0,i))
      assert(b.x+b.w<=c.x+.001||c.x+c.w<=b.x+.001||b.y+b.h<=c.y+.001||c.y+c.h<=b.y+.001,'模块重叠')
  }
}
