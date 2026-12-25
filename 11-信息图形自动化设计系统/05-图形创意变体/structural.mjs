import assert from 'node:assert/strict'
import {frame} from './atlas.mjs'
import {transfer,chapters} from './narrative.mjs'
import {hierarchy,sites} from './catalogue.mjs'

const pad=i=>String(i).padStart(2,'0')
const unique=items=>assert.equal(new Set(items.map(t=>t.normalize('NFKC'))).size,items.length,'编号重复')
function label(s,n){
  assert(typeof s==='string'&&s.length>0&&s.trim()===s&&Array.from(s).length<=n&&!/[\p{Cc}\p{Cf}\p{Cs}\uffff\ufffe]/u.test(s),'字段为空、超长或含非法字符')
}
const profiles=new Map([
  ['有向交接',[transfer,'交接表','持有人轨道','扇面交接','核查起点、接收人和动作','沿箭头查交接方向','一个扇区对应一次交接，角度不表示时间']],
  ['章回定位',[chapters,'回次表','二十回分段轴','百回灯谱','查事件编号与空回','同距查回次，不推断持续时间','一回一格，一灯一件，同回保留两灯']],
  ['单层归属',[hierarchy,'角色名册','去向分栏','分枝名签','按编号查单人去向','按列比较组内成员','沿分枝查分组，每人只计一次']],
  ['文本地点',[sites,'定位表','山系分栏','山水图录','核查完整地点词','从山系反查条目','同一山名归入同格，格位不编码地理信息']]
])
function check(rows,render){
  assert(Array.isArray(rows)&&rows.length>0)
  if(render===transfer){
    assert(rows.length>=3&&rows.length<=10)
    const count=new Set(rows.map(r=>r.name)).size
    assert(count>=2&&count<=5)
    rows.forEach(({no,chapter,name,action},i)=>{
      assert.equal(no,pad(i))
      label(name,5);label(action,8)
      if(!i){assert.equal(chapter,null);assert.equal(action,'起点');return}
      assert(Number.isInteger(chapter)&&chapter>=1&&chapter<=999&&chapter>=rows[i-1].chapter)
      assert.notEqual(name,rows[i-1].name)
    })
    return rows.length===6&&rows.every(r=>Array.from(r.action).length<=7)?null:'扇面限五次交接且动作至多七字，保留完整表与轨道图'
  }
  if(render===chapters){
    assert.equal(rows.length,100,'需包含完整的 1–100 回')
    rows.forEach(({chapter,events},i)=>{
      assert.equal(chapter,i+1)
      assert(Array.isArray(events)&&events.length<=2)
      for(const e of events)assert(typeof e==='string'&&/^EV[1-9]\d{0,2}$/.test(e))
    })
    unique(rows.flatMap(r=>r.events))
    return null
  }
  rows.forEach(r=>{label(r.id,16);label(r.name,render===sites?8:5)})
  unique(rows.map(r=>r.id))
  if(render===hierarchy){
    assert(rows.length<=32)
    unique(rows.map(r=>r.name))
    rows.forEach(({group,no},i)=>{label(group,4);assert.equal(no,pad(i+1))})
    const sizes=Object.values(Object.groupBy(rows,r=>r.group)).map(a=>a.length)
    assert(sizes.length>=2&&sizes.length<=6&&Math.max(...sizes)<=14)
    return Math.max(...sizes)<=8?null:'单枝超过八人，保留名册及分栏'
  }
  assert(rows.length<=18)
  const peaks=new Map()
  for(const {id,range,peak,site} of rows){
    assert(/^S\d\d-\d\d$/.test(id))
    label(range,6);label(peak,4);label(site,9)
    assert(peak.endsWith('山')&&site.split('·')[0]===peak)
    if(site!==peak){
      assert.equal(site.split('·').length,2)
      label(site.split('·')[1],4)
    }
    if(peaks.has(peak))assert.equal(peaks.get(peak),range,'同名山跨山系，需先消歧')
    peaks.set(peak,range)
  }
  assert(new Set(peaks.values()).size<=4)
  return peaks.size<=12&&Object.values(Object.groupBy(rows,r=>r.peak)).every(a=>a.length<=2)?null:'图录最多十二山，每山两条，保留完整表与山系目录'
}

// Check structure by reading the visible text per data group, in addition to snapshot checks.
export function verifyStructure(svg,rows,s,k){
  const marks=svg.split('<g id="marks">')[1].split('<g id="source">')[0]
  const text=id=>{
    const pieces=marks.split('<g id="'+id+'">')
    assert.equal(pieces.length,2,'缺少或重复的图元 '+id)
    return [...pieces[1].split('<g id="')[0].matchAll(/<text [^>]+>([^<]+)<\/text>/g)].map(m=>m[1].replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'))
  }
  const [render]=profiles.get(s.relation)
  if(render===transfer){
    const actors=[...new Set(rows.map(r=>r.name))]
    const x=name=>404+910*actors.indexOf(name)/(actors.length-1)
    if(k==='B')for(const name of actors)assert(marks.includes('<text x="'+x(name)+'" y="255"'))
    rows.slice(1).forEach(({no,name,chapter,action},i)=>{
      const from=rows[i].name,ch=chapter+'回'
      const labels=text('edge-'+no)
      if(k==='B'){
        assert.deepEqual(labels,[no,ch,action])
        const part=marks.split('<g id="edge-'+no+'">')[1].split('</g>')[0]
        const y=340+116*i
        assert(part.includes('<circle cx="'+x(from)+'" cy="'+y+'"'))
        assert(part.includes('d="M'+x(name)+' '+y+'l'+(-22*Math.sign(x(name)-x(from)))+' -12v24Z"'))
      }else assert.deepEqual(labels,k==='A'?[no,ch,from,'→',name,action]:[no+'   /   '+ch,from,'↓',name,action])
    })
  }else if(render===chapters){
    rows.forEach(({chapter,events},i)=>{
      const a=text('chapter-'+chapter)
      assert.deepEqual(a,[String(chapter),...(k==='A'?[events.join('  /  ')||'—']:events.length||k==='B'?events:['—'])])
      if(k!=='A'){
        const x=k==='B'?95+69*(i%20):144+134*(i%10)
        const y=k==='B'?319+161*Math.floor(i/20):323+92*Math.floor(i/10)
        const piece=marks.split('<g id="chapter-'+chapter+'">')[1].split('<g id="chapter-')[0]
        if(k==='C'){
          const coords=[...piece.matchAll(/<g transform="translate\((\d+) (\d+)\)"/g)].map(m=>[+m[1],+m[2]])
          assert.deepEqual(coords,events.map((_,j)=>[x+(events.length===2?(j?31:-31):0),y+32]))
        }else{
          assert(piece.includes('<text x="'+x+'" y="'+y+'"'))
          assert.equal(piece.includes('<circle cx="'+x+'" cy="'+(y+25)+'"'),events.length>0)
        }
        assert(marks.includes('<g id="chapter-'+chapter+'">'+(k==='C'?'<text x="'+x+'" y="'+y+'"':'<path d="M'+(x-34)+' '+(y+25)+'L')))
      }
    })
  }else if(render===hierarchy){
    rows.forEach(({no,name,group})=>assert.deepEqual(text('person-'+no),k==='A'?[no,name,group]:[no,name]))
    if(k!=='A')Object.entries(Object.groupBy(rows,r=>r.group)).forEach(([key,a],j)=>{
      assert.deepEqual(text('group-'+j),[key+(k==='B'?'  /  ':'   ')+a.length])
      const part=marks.split('<g id="group-'+j+'">')[1].split('<g id="group-')[0]
      assert.deepEqual([...part.matchAll(/id="person-(\d+)"/g)].map(m=>m[1]),a.map(r=>r.no))
    })
  }else{
    for(const {id,name,range,site} of rows)assert.deepEqual(text(id),k==='A'?[id,name,range,site]:k==='B'?[site,name]:[name,site.split('·')[1]??'本山'])
    if(k!=='A'){
      const field=k==='B'?'range':'peak'
      Object.entries(Object.groupBy(rows,r=>r[field])).forEach(([key,a],j)=>{
        assert.deepEqual(text(field+'-'+j),k==='B'?[key]:[key,a[0].range])
        const part=marks.split('<g id="'+field+'-'+j+'">')[1].split('<g id="'+field+'-')[0]
        assert.deepEqual([...part.matchAll(/id="(S\d\d-\d\d)"/g)].map(m=>m[1]),a.map(r=>r.id))
      })
    }
  }
}
export function structural(rows,s){
  assert(profiles.has(s.relation),'此关系尚无自动制图规格')
  const [render,a,b,c,ra,rb,rc]=profiles.get(s.relation)
  assert(['按记录查','按结构查'].includes(s.task))
  const skip=check(rows,render)
  const options={A:a,B:b},rationale={A:ra,B:rb},images={}
  if(!skip){options.C=c;rationale.C=rc}
  const order=s.task==='按记录查'?['A','B']:['B','A']
  if(!skip)order.push('C')
  for(const key of order){
    const {type,height,art,marks}=render(rows,s,key)
    const svg=frame({...s,type},height,key!=='A',art,marks)
    assert(!/\bNaN\b|\bundefined\b/.test(svg))
    verifyStructure(svg,rows,s,key)
    images[key]=svg
  }
  return {plan:{options,order,rationale,skip,shape:skip?null:c},images}
}
