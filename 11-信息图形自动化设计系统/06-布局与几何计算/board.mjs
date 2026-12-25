import assert from 'node:assert/strict'
import {arrange} from './layout.mjs'
import {focusPlan} from '../05-图形创意变体/transfer/focus.mjs'
import {drawFocus} from '../05-图形创意变体/transfer/portrait.mjs'
import {text,oval,path,ink,green,rust,cream} from '../05-图形创意变体/transfer/art.mjs'

const rule=(x,y,w,c='#b9b39a')=>path('M'+x+' '+y+'h'+w,'none',c,2)
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
const at=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>'
const mid=(x,y,s,size=27,c=ink)=>text(x,y,s,size,c,'middle')
const label=(s,n,w)=>rule(0,0,w,ink)+text(0,54,n,27,rust)+text(68,55,s,38,ink,'start',true)
const moduleSpec=(key,minWidth,ratio)=>({key,minWidth,ratio})
const row=(min,weight,...items)=>({min,weight,items})
const hero=moduleSpec('hero',1050,2.5),matrix=moduleSpec('matrix',920,1.05)
const counts=moduleSpec('counts',480,.55),links=moduleSpec('links',480,.9)
const templates={
 A:[row(630,1,hero),row(875,2,matrix,counts),row(270,1,links)],
 B:[row(960,2,matrix),row(500,1,hero,links),row(344,1,counts)]
}
export function board(rows,version){
  assert(Object.hasOwn(templates,version))
  const blocks=arrange(templates[version])
  const subjects=[...new Set(rows.map(r=>r.条目ID))]
  const axes=['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表']
  const bins=axes.map(k=>rows.filter(r=>r.展示列===k))
  const mountains=[...new Set(rows.map(r=>r.山系))]
  assert(subjects.length===12&&rows.length===33&&bins.flat().length===33&&mountains.length===3)
  const deer=focusPlan(rows,'S01-05')
  const picks=['白首','9尾','4耳'].map(k=>{
    const matches=rows.filter(a=>a.展示词===k)
    assert.equal(matches.length,2)
    const a=matches[0]
    const g=focusPlan(rows,a.条目ID).groups.find(v=>v.source===a.特征ID)
    assert.deepEqual(g.ids,matches.map(a=>a.特征ID))
    return [k,...matches.map(a=>a.展示名)]
  })
  const art=drawFocus(deer).match(/<g id="illustration" transform="translate\(0 135\)">([\s\S]+)<\/g><g id="marks"/)
  assert(art)
  const render={
    hero(w,h,n){
      const scale=Math.min(w/1200,(h-65)/480)
      return label('鹿蜀四征',n,w)+text(w,52,'杻阳山  /  首列山系',26,green,'end')+
        at((w-1200*scale)/2,65+(h-65-480*scale)/2,'<g transform="scale('+scale+')">'+art[1]+'</g>')
    },
    matrix(w,h,n){
      const wide=w>1200,step=(w-238)/6,dy=(h-151)/12
      let s=label('十二条目形态对照',n,w)+text(w,51,wide?'逐格读特征词，横线表示未采录':'每点一条特征，横线表示未采录',24,green,'end')
      axes.forEach((k,i)=>s+=mid(238+(i+.5)*step,118,k,wide?28:22))
      subjects.forEach((key,i)=>{
        const top=148+dy*i,y=top+dy/2
        const name=rows.find(r=>r.条目ID===key).展示名
        if(key===deer.focus)s+=rect(0,top,w,dy,'#f0dfbf')
        s+=rule(0,top,w)+text(10,y+9,name,27,key===deer.focus?rust:ink)
        bins.forEach((arr,j)=>{
          const list=arr.filter(a=>a.条目ID===key),x=238+(j+.5)*step
          assert(list.length<=2)
          s+='<g data-features="'+list.map(a=>a.特征ID).join(' ')+'">'
          if(!list.length)s+=mid(x,y+7,'—',22,'#948f7d')
          else if(wide)s+=mid(x,y+9,list.map(a=>a.展示词).join('、'),26,key===deer.focus?rust:ink)
          else list.forEach((a,z)=>s+=oval(x+(z-(list.length-1)/2)*30,y,10,10,key===deer.focus?rust:green))
          s+='</g>'
        })
      })
      return s+rule(0,h-3,w)
    },
    counts(w,h,n){
      const wide=w>1200
      let s=label('采录条数',n,w)+text(w,52,'共 '+rows.length+' 条',27,green,'end')
      const draw=(x,y,width,keys,values,step)=>{
        const max=15
        assert(Math.max(...values)<=max)
        keys.forEach((k,i)=>{
          const a=y+i*step,b=width-220
          s+=text(x,a+9,k,26)+rect(x+150,a-10,b,20,'#e6dcc6')+
            rect(x+150,a-10,b*values[i]/max,20,i===values.indexOf(max)?rust:green)+text(x+width,a+10,values[i],30,ink,'end',true)
        })
      }
      const span=wide?(w-92)/2:w
      const step=wide?(h-142)/6:(h-276)/9
      s+=text(0,103,'按部位类别',25,green)
      draw(0,119+step/2,span,axes,bins.map(a=>a.length),step)
      const x=wide?span+92:0,y=wide?103:196+6*step
      s+=text(x,y,'按山系',25,green)
      draw(x,y+27+step/2,span,mountains,mountains.map(k=>rows.filter(r=>r.山系===k).length),step)
      return s+text(x,h-10,'两组共用 0–15 条量尺。',23,green)
    },
    links(w,h,n){
      const wide=w>1200
      let s=label('同征三例',n,w)
      picks.forEach(([term,a,b],i)=>{
        const x=wide?i*w/3:0,y=wide?110:98+i*(h-90)/3
        s+=at(x,y,text(0,35,term.replace('9尾','九尾').replace('4耳','四耳'),38,rust,'start',true)+text(0,89,a+'  ·  '+b,30,ink))
      })
      return s
    }
  }
  const head=rect(0,0,1800,2400,'#fbf4e5')+text(84,80,'山 海 经     /     南 山 经                                   形 态 采 录',30,green)+
    text(78,211,'山海异形谱',116,ink,'start',true)+text(1716,82,version==='A'?'甲     /     从形象入读':'乙     /     从特征入读',27,rust,'end')+
    text(1716,201,'十二条目中，谁与鹿蜀同为白首？',44,ink,'end',true)
  const foot=rule(84,2251,1632,ink)+text(84,2302,'据《南山经》形态采录表 S01。仅列当前样本，同征按部位、属性等六项匹配。',27)+
    text(84,2351,'“无口”计一条。数量词不重复计数。插画姿态与纹路数量为示意，形态不用于推断瑞凶。',25,green)+
    text(1716,2349,'试排  /  '+version,26,rust,'end')
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="900mm" height="1200mm" viewBox="0 0 1800 2400" font-family="Microsoft YaHei,SimSun,sans-serif"><title>山海异形谱 · 试排 '+version+'</title>'+head+
    blocks.map(({x,y,w,h,key},i)=>'<g id="'+key+'">'+at(x,y,render[key](w,h,'0'+(i+1)))+'</g>').join('')+foot+'</svg>\n'
  return {svg,blocks}
}
