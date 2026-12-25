import {structural} from './structural.mjs'
import assert from 'node:assert/strict'
import {frame,txt,rule,g} from './atlas.mjs'
import {pair} from './pair.mjs'

// Unit marks belong to the data layer. Each has a one-to-one source key.
const shapes={
  feather:'<path fill="currentColor" d="M-21 23C-20 7 -21 -19 26 -29L24 -14L15 -6L23 -9Q20 8 6 16L-5 15L0 19Q-11 23 -21 23Z"/>'+
    '<path stroke="#f8f2e3" stroke-width="2" fill="none" d="M-20 22Q-5 -3 21 -24M-10 8L-9 -5M-5 2L9 1M3 -6L6 -16M-15 15L-3 12"/>'+
    '<path stroke="currentColor" stroke-width="3" d="M-25 29L-17 18"/>',
  scroll:'<path fill="currentColor" d="M-23 -19Q-12 -26 0 -20T23 -20V19Q13 25 0 20T-23 20Z"/>'+
    '<path fill="none" stroke="#f8f2e3" stroke-width="2" d="M-12 -11V7M-6 -12V3M0 -9V10M6 -7V6M12 -8V11"/>'+
    '<path stroke="currentColor" stroke-width="6" d="M-25 -24V24M25 -24V24"/>'+
    '<path stroke="#aa7736" stroke-width="4" d="M-25 -28V-26M25 -28V-26M-25 26V28M25 26V28"/>'
}
const round=x=>+x.toFixed(2)
const step=s=>960/s.max
const units={feather:'一枚羽签',scroll:'一幅卷轴'}
function choose(rows,s){
  assert.equal(s.relation,'分组计数','仅处理分组计数，请为其他关系保留原图')
  assert(['比较','逐项核对'].includes(s.task))
  assert(typeof s.entity==='string'&&s.entity.trim()===s.entity&&s.entity.length>0)
  const hasKeys=rows.some(r=>Object.hasOwn(r,'keys'))
  if(hasKeys){
    const seen=new Set()
    for(const r of rows){
      assert(Array.isArray(r.keys)&&r.keys.length===r.value,'逐条编号与数量不一致')
      for(const key of r.keys){
        assert(typeof key==='string'&&/^[a-zA-Z0-9_.-]{1,40}$/.test(key)&&!seen.has(key),'来源编号重复或不合法')
        seen.add(key)
      }
    }
  }
  const options={A:'等比例条形',B:'共轴点图'}
  const shape=s.entity==='形态特征'&&s.unit==='条'?'feather':
    s.entity==='选录事件'&&s.unit==='件'?'scroll':null
  const skip=!hasKeys?'缺少逐条编号':!shape?'对象与单位没有匹配的图符':
    !rows.some(r=>r.value)?'全为零，无可绘制的记录':s.max>12?'量尺超过 12 格，避免压缩或合并图符':null
  if(!skip)options.C=shape==='feather'?'羽签单位图':'卷轴单位图'
  const order=s.task==='逐项核对'&&!skip?['C','A','B']:['A','B',...(!skip?['C']:[])]
  const rationale={A:'用同一零点和长度比较各组，右侧核对原数。',B:'按点心位置看并列和差值，留意空心零点。'}
  if(!skip)rationale.C=units[shape]+'对应 1'+s.unit+s.entity+'，逐个编号可查。检查读者是否把图符误当作实物。'
  return {options,order,rationale,skip,shape:skip?null:shape}
}
function draw(rows,s,type){
  const dots=type==='dots',h=570+rows.length*86
  const ink=type==='scroll'?'#43385a':'#145047'
  const hint=dots?'按点心读数，零值用空心点。':units[type]+'表示 1'+s.unit+s.entity+'，空位不计。'
  let marks=txt(58,265,'共 '+rows.length+' 项   /   单位 '+s.unit,24,ink,'start')+
    txt(58,308,hint,20,ink,'start')
  const showIds=!dots&&s.max<=6&&rows.every(r=>r.keys.every(k=>k.length<=6))
  const scale=step(s)
  for(let j=0;j<=s.max;j+=dots?s.tick:1){
    const x=round(326+j*scale)
    marks+=rule(x,390,x,h-170,j?'#dcd2bb':ink,j?1:2)
    if(dots||j<s.max)marks+=txt(dots?x:x+scale/2,372,dots?j:j+1,19,ink)
  }
  rows.forEach(({name,value,keys},i)=>{
    const y=436+i*86
    let body=txt(58,y+9,name,25,ink,'start',true)+rule(58,y+42,1442,y+42,'#e4d9c1')
    if(dots){
      const x=round(326+value*scale)
      body+=rule(326,y,1286,y,'#d1c6af',2)+
        '<circle cx="'+x+'" cy="'+y+'" r="13" stroke="'+ink+'" stroke-width="4" fill="'+(value?ink:'#f8f2e3')+'"/>'
    }else{
      keys.forEach((key,j)=>{
        const x=round(326+(j+.5)*scale-(showIds?34:0))
        body+='<g data-key="'+key+'" color="'+ink+'" transform="translate('+x+' '+y+')"><title>'+key+'</title>'+shapes[type]+'</g>'
        if(showIds)body+=txt(x+39,y+7,key,19,ink,'start')
      })
    }
    marks+=g('row-'+i,body+txt(1428,y+9,value,27,ink,'end'))
  })
  return frame({...s,type},h,true,'',marks)
}

// Re-read the visible geometry, not just the metadata. Only for this SVG dialect.
export function verifyChoice(svg,rows,s,type){
  const start=svg.split('<g id="marks">')
  assert.equal(start.length,2)
  const body=start[1].split('<g id="source">')[0]
  const parts=body.split('<g id="row-')
  assert.equal(parts.length,rows.length+1)
  rows.forEach(({name,value,keys},i)=>{
    const part=parts[i+1],y=436+86*i
    assert(part.startsWith(i+'">'))
    const labels=[...part.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map(m=>m[1].replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'))
    const inline=type!=='dots'&&s.max<=6&&rows.every(r=>r.keys.every(k=>k.length<=6))
    assert.deepEqual(labels,[name,...(inline?keys:[]),String(value)])
    if(type==='dots'){
      const dots=[...part.matchAll(/<circle cx="([\d.]+)" cy="(\d+)"/g)]
      assert.equal(dots.length,1)
      assert.equal(+dots[0][2],y)
      assert(Math.abs(+dots[0][1]-326-960*value/s.max)<.006,'点位偏移')
    }else{
      const icons=[...part.matchAll(/<g data-key="([^"]+)" color="[^"]+" transform="translate\(([\d.]+) (\d+)\)"><title>([^<]+)<\/title>(.*?)<\/g>/g)]
      assert.equal(icons.length,value)
      assert.equal(part.split('data-key=').length-1,value)
      icons.forEach(([,id,x,cy,title,path],j)=>{
        assert.equal(id,keys[j])
        assert.equal(title,id)
        assert.equal(path,shapes[type])
        assert.equal(+cy,y)
        assert(Math.abs(+x+(inline?34:0)-326-(j+.5)*960/s.max)<.006,'图符位置错误')
      })
    }
  })
}

export function derive(rows,s){
  if(s.relation!=='分组计数')return structural(rows,s)
  const base=pair(rows,{...s,type:'reeds',motif:'none'})['base.svg']
  const plan=choose(rows,s)
  const images={A:base,B:draw(rows,s,'dots')}
  if(plan.shape)images.C=draw(rows,s,plan.shape)
  for(const k of Object.keys(images).slice(1))verifyChoice(images[k],rows,s,k==='B'?'dots':plan.shape)
  return {plan,images}
}
