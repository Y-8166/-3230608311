import assert from 'node:assert/strict'
import {arrange} from './layout.mjs'
import {focusPlan} from '../05-图形创意变体/transfer/focus.mjs'
import {drawFocus} from '../05-图形创意变体/transfer/portrait.mjs'
import {text,path,ink,green,rust} from '../05-图形创意变体/transfer/art.mjs'

// Project-specific controlled A′/B′ trial. The original A/B generator is unchanged.
const rule=(x,y,w,c='#b9b39a')=>path('M'+x+' '+y+'h'+w,'none',c,2)
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
const at=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>'
const mid=(x,y,s,size=27,c=ink)=>text(x,y,s,size,c,'middle')
const heading=(s,w)=>rule(0,0,w,ink)+rect(0,27,7,32,rust)+text(25,55,s,38,ink,'start',true)
const full=key=>({min:700,weight:1,items:[{key,minWidth:1632,ratio:1632/700}]})
const lower={min:444,weight:1,items:[
  {key:'counts',minWidth:1000,ratio:1072/444},
  {key:'links',minWidth:460,ratio:512/444}
]}

export function controlledBoard(rows,version){
  assert(['A-prime','B-prime'].includes(version))
  const blocks=arrange(version==='A-prime'?[full('hero'),full('matrix'),lower]:[full('matrix'),full('hero'),lower])
  const subjects=[...new Set(rows.map(r=>r.条目ID))]
  const axes=['基本形体','头面','眼耳口','肢翼','尾部','纹色与体表']
  const bins=axes.map(k=>rows.filter(r=>r.展示列===k))
  const mountains=[...new Set(rows.map(r=>r.山系))]
  assert(subjects.length===12&&rows.length===33&&new Set(rows.map(r=>r.特征ID)).size===33&&bins.flat().length===33&&mountains.length===3)
  const deer=focusPlan(rows,'S01-05')
  const picks=['白首','9尾','4耳'].map(k=>{
    const matches=rows.filter(a=>a.展示词===k)
    assert.equal(matches.length,2)
    const a=matches[0]
    const same=focusPlan(rows,a.条目ID).groups.find(v=>v.source===a.特征ID)
    assert.deepEqual(same.ids,matches.map(a=>a.特征ID))
    return [k,...matches.map(a=>a.展示名)]
  })
  const art=drawFocus(deer).match(/<g id="illustration" transform="translate\(0 135\)">([\s\S]+)<\/g><g id="marks"/)
  assert(art)
  const render={
    hero(w,h){
      const scale=Math.min(w/1200,(h-72)/480)
      return heading('鹿蜀四征',w)+text(w,52,'杻阳山  /  首列山系',26,green,'end')+
        at((w-1200*scale)/2,72+(h-72-480*scale)/2,'<g transform="scale('+scale+')">'+art[1]+'</g>')
    },
    matrix(w,h){
      const step=(w-238)/6,dy=(h-146)/subjects.length
      let s=heading('十二条目形态对照',w)+text(w,51,'— 未采录，不等于没有；“无口”为原文明记。',24,green,'end')
      axes.forEach((k,i)=>s+=mid(238+(i+.5)*step,116,k,27))
      subjects.forEach((key,i)=>{
        const top=140+dy*i,y=top+dy/2
        const name=rows.find(r=>r.条目ID===key).展示名
        if(key===deer.focus)s+=rect(0,top,w,dy,'#f0dfbf')
        else if(i%2)s+=rect(0,top,w,dy,'#f7edd9')
        s+=rule(0,top,w)+text(10,y+9,name,27,key===deer.focus?rust:ink)
        bins.forEach((arr,j)=>{
          const list=arr.filter(a=>a.条目ID===key),x=238+(j+.5)*step
          assert(list.length<=2)
          s+='<g data-features="'+list.map(a=>a.特征ID).join(' ')+'">'+
            (list.length?mid(x,y+9,list.map(a=>a.展示词).join('、'),26,key===deer.focus?rust:ink):mid(x,y+7,'—',22,'#948f7d'))+'</g>'
        })
      })
      return s+rule(0,h-6,w)
    },
    counts(w,h){
      const span=(w-48)/2,length=span-195,max=15
      const chart=(x,caption,keys,values)=>{
        assert(Math.max(...values)<=max)
        let s=text(x,103,caption,26,green,'start',true)
        for(const tick of [0,5,10,15]){
          const pos=x+145+length*tick/max
          s+=mid(pos,137,tick,21,green)+path('M'+pos+' 145v205','none','#d6cbb4',1)
        }
        keys.forEach((k,i)=>{
          const y=163+i*35
          s+=text(x,y+8,k,24)+rect(x+145,y-10,length,20,'#e6dcc6')+
            rect(x+145,y-10,length*values[i]/max,20,values[i]===max?rust:green)+text(x+span,y+9,values[i],27,ink,'end',true)
        })
        return s
      }
      return heading('采录条数',w)+text(w,52,'同源  '+rows.length+' 条',27,green,'end')+
        chart(0,'按部位类别',axes,bins.map(a=>a.length))+
        chart(span+48,'按山系',mountains,mountains.map(k=>rows.filter(r=>r.山系===k).length))+
        rule(0,h-80,w)+text(0,h-46,'两组统计同一批 33 条特征记录，不可相加。',24,green)+
        text(0,h-12,'尾部 6 条指 6 条特征记录，并非尾巴数量。两组共用 0–15 条量尺。',24,green)
    },
    links(w,h){
      let s=heading('同征三例',w)+text(w,52,'六项匹配',24,green,'end')
      picks.forEach(([term,a,b],i)=>{
        const y=100+112*i
        s+=text(0,y+34,term.replace('9尾','九尾').replace('4耳','四耳'),34,rust,'start',true)+text(0,y+77,a+'  ·  '+b,28,ink)
        if(i<2)s+=rule(0,y+98,w)
      })
      return s
    }
  }
  const head=rect(0,0,1800,2400,'#fbf4e5')+rule(84,38,1632,ink)+
    text(84,83,'山 海 经  /  南 山 经',30,green)+text(1716,83,'S01  /  形 态 采 录',30,green,'end')+
    text(78,211,'山海异形谱',112,ink,'start',true)+
    text(1716,166,'12 个条目  /  33 条形态记录',40,ink,'end',true)+
    text(1716,214,'按采录特征比较，不以形态推断瑞凶。',26,green,'end')
  const foot=rule(84,2251,1632,ink)+text(84,2302,'据《南山经》形态采录表 S01；仅列当前样本。同征按部位、属性等六项匹配。',27)+
    text(84,2351,'“无口”计一条。数量词不重复计数。插画姿态与纹路数量为示意。',25,green)+text(1716,2351,'形态辅助专题',26,rust,'end')
  // No visible phase labels or answer cues in the header. The DOM order follows the reading order.
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="900mm" height="1200mm" viewBox="0 0 1800 2400" font-family="Noto Sans CJK SC,Microsoft YaHei,SimSun,sans-serif"><title>山海异形谱 · 形态辅助专题</title>'+head+
    blocks.map(({x,y,w,h,key})=>'<g id="'+key+'" data-trial-module="1" transform="translate('+x+' '+y+')">'+render[key](w,h)+'</g><!-- /trial-module -->').join('')+foot+'</svg>\n'
  return {svg:svg.replaceAll('font-family="STSong,SimSun,serif"','font-family="Noto Serif CJK SC,STSong,SimSun,serif"'),blocks}
}
