import assert from 'node:assert/strict'
const pad=v=>String(v).padStart(2,'0')
const text=s=>[...s.matchAll(/<text [^>]+>([^<]*)<\/text>/g)].map(m=>m[1].replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'))
function segment(s,id){
  const a=s.split('<g id="'+id+'">')
  assert.equal(a.length,2,'图元缺失或重复 '+id)
  return a[1].split('</g>')[0]
}
export function verifyAtlas(svg,rows,s,theme){
  assert(svg.startsWith('<svg ')&&svg.trimEnd().endsWith('</svg>'))
  assert(!/<script|href=|<image|\bNaN\b/.test(svg))
  const bare=svg.replace(/<g id="ornament">[\s\S]*?<g id="marks">/,'<g id="marks">')
  assert.notEqual(bare,svg)
  const labels=text(bare)
  const totals=[]
  if(s.type==='plumes'){
    assert.equal(bare.split('id="item-').length-1,rows.length)
    let hits=0
    rows.forEach(({name,chapter,category,note},i)=>{
      const k=pad(i+1),piece=bare.split('<g id="item-'+k+'">')
      assert.equal(piece.length,2)
      const mark=piece[1].split(/<g id=|<\/g><\/g>/)[0]
      const hit=category!==s.groups.at(-1)
      if(theme){
        const m=/rotate\(([-.\d]+) 465 617\)/.exec(mark)
        assert(m&&Math.abs(Number(m[1])+140-280*i/(rows.length-1))<.006,'羽位角度失真')
        assert.equal(mark.includes('M465 276l13'),hit,'羽心与征兆不符')
        assert.equal(mark.includes('M465 227Q519 276 465 350Q411 276 465 227Z'),true)
        assert.deepEqual(text(mark).slice(0,2),[k,name])
      }else assert.deepEqual(text(mark).slice(0,4),[k,name,chapter,category])
      if(hit){
        hits++
        assert.deepEqual(text(segment(bare,'detail-'+k)),[k,name,chapter,note,category])
      }else assert(!bare.includes('id="detail-'+k+'"'))
    })
    assert.equal(bare.split('id="detail-').length-1,hits)
    assert(labels.includes(hits+' / '+rows.length))
    assert(labels.includes(s.groups.at(-1)+'  '+(rows.length-hits)+s.unit))
  }else if(s.type==='slips'){
    const cols=s.columns.length,step=Math.floor(1152/cols)
    assert.equal(bare.split('id="cell-').length-1,rows.length*cols)
    rows.forEach(({cells,name},i)=>{
      const line=bare.match(new RegExp('<text x="58" y="'+(376+67*i)+'".*?<text x="1444" [^>]*>[^<]*</text>'))
      assert(line)
      const rowLabels=text(line[0])
      assert.equal(rowLabels[0],name)
      assert.equal(rowLabels[1+cells.reduce((n,c)=>n+(c?.length??1),0)],String(cells.flatMap(c=>c??[]).length))
      cells.forEach((cell,j)=>{
        const part=segment(bare,'cell-'+i+'-'+j)
        assert.deepEqual(text(part),cell===null?['—']:cell.map(c=>c.label))
        assert.equal(part.split('<rect ').length-1,theme?(cell?.length??0):0)
        for(const m of part.matchAll(/<text x="([^"]+)" y="([^"]+)"/g)){
          assert.equal(+m[1],260+(j+.5)*step)
          assert(Math.abs(+m[2]-375-67*i)<=14)
        }
        totals[j]=(totals[j]??0)+(cell?.length??0)
      })
    })
    totals.push(totals.reduce((a,b)=>a+b,0))
    const end=labels.lastIndexOf('采录条数')
    assert.deepEqual(labels.slice(end+1,end+1+totals.length),totals.map(String))
  }else{
    assert.equal(bare.split('id="bar-').length-1,rows.length)
    rows.forEach(({name,value},i)=>{
      const part=segment(bare,'bar-'+i)
      const m=/<rect x="326" y="(\d+)" width="([\d.]+)" height="34"/.exec(part)
      assert(m&&Number(m[1])===419+i*86&&Math.abs(+m[2]-960*value/s.max)<.006,'长度失真')
      assert.deepEqual(text(part),[name,String(value)])
      const joints=[...part.matchAll(/<rect x="([\d.]+)" y="\d+" width="8" height="42"/g)]
      let expected=0
      if(theme)for(let j=s.tick;j<value;j+=s.tick){
        if(Math.round(96000*j/s.max)+400<=Math.round(96000*value/s.max))expected++
      }
      assert.equal(joints.length,expected)
      joints.forEach(([_,x],k)=>assert(Math.abs(+x+4-326-960*(k+1)*s.tick/s.max)<.006))
    })
  }
}
