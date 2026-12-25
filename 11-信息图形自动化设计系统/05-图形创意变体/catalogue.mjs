import {txt,rule,g} from './atlas.mjs'
const jade='#17564a',brick='#983b26',cream='#fcf6e7',gold='#b88945'
const path=(d,c,stroke='none',w=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const box=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="7" fill="'+c+'"/>'
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const group=(rows,field)=>Object.entries(Object.groupBy(rows,r=>r[field]))

export function hierarchy(rows,s,k){
  const groups=group(rows,'group')
  const count=Math.max(...groups.map(([,a])=>a.length))
  let art='',marks='',height,type=''
  if(k==='A'){
    const half=Math.ceil(rows.length/2)
    height=515+half*65
    marks=txt(58,247,'按编号顺读，先左列、后右列。每人只列一项去向。',22,jade,'start')
    for(const x of [58,775])marks+=txt(x+47,316,'编号')+txt(x+285,316,'角色')+txt(x+541,316,'去向')
    rows.forEach(({no,name,group},i)=>{
      const x=i<half?58:775,y=381+(i%half)*65
      marks+=g('person-'+no,rule(x,y-44,x+660,y-44)+txt(x+47,y,no,21,brick)+txt(x+285,y,name,24)+txt(x+541,y,group,23,jade))
    })
  }else if(k==='B'){
    type='shelves'
    height=550+count*86
    const width=1380/groups.length
    marks=txt(58,246,'按去向分栏，同栏内按原编号排列。',22,jade,'start')
    groups.forEach(([key,items],j)=>{
      const x=60+(j+.5)*width
      marks+=g('group-'+j,txt(x,338,key+'  /  '+items.length,27,jade,'middle',true)+rule(x-width/2+10,366,x+width/2-10,366,gold,2))
      items.forEach(({name,no},i)=>{
        const y=410+i*86
        marks+=g('person-'+no,txt(x,y,no,18,brick)+txt(x,y+32,name,23))
      })
    })
  }else{
    type='tree'
    height=450+groups.length*152
    const mid=343+76*(groups.length-1)
    marks=txt(58,245,'由左向右查归属。每枝为一种去向，一签一人，数字为原编号。',22,jade,'start')
    marks+=rule(125,343,125,343+152*(groups.length-1),jade,5)+rule(64,mid,125,mid,jade,4)
    marks+=path('M68 '+(mid-32)+'l32 32 -32 32 -32 -32Z',brick)
    marks+=txt(68,mid+7,rows.length,21,cream)
    groups.forEach(([key,items],j)=>{
      const y=343+j*152
      let b=rule(125,y,315,y,jade,3)+path('M314 '+y+'h14v-59H'+(402+134*(items.length-1)),'none',jade,2)+dot(125,y,7,brick)+
        box(160,y-29,158,58,jade)+txt(239,y+9,key+'   '+items.length,24,cream,'middle',true)
      items.forEach(({no,name},i)=>{
        const x=402+i*134
        b+=g('person-'+no,rule(x,y-59,x,y-43,jade,2)+path('M'+(x-61)+' '+(y-43)+'h122v90l-61 12 -61 -12Z','#fff9e8',gold,1.6)+
          dot(x,y-32,4,brick)+txt(x,y-4,no,18,brick)+txt(x,y+28,name,20,jade,'middle',true))
      })
      marks+=g('group-'+j,b)
    })
  }
  return {type,height,art,marks}
}

// Symbolic mountains. The silhouette is shared and contains no geographic measurements.
function landscape(x,y,water){
  let drawing=dot(95,35,24,'#c95a37')+
    path('M0 92L19 58L30 61L55 15L73 51L80 45L109 92Z','#7d9c83')+
    path('M0 92L34 73L55 15L48 60L66 92Z','#254d43')+
    path('M32 92L77 66L87 51L120 92Z','#367266')+
    path('M38 47L55 15L68 41L56 34L51 44L50 36Z','#fcf6e7')+
    path('M6 55H39M71 31H103M83 37H123M15 92H122','none','#a7874d',1.6)
  if(water)drawing+=path('M5 104Q27 96 42 104T79 104T117 104M16 113Q30 107 47 113T90 113','none','#287079',3)
  return '<g transform="translate('+x+' '+y+')">'+drawing+'</g>'
}
export function sites(rows,s,k){
  const byRange=group(rows,'range'),byPeak=group(rows,'peak')
  let type='',art='',marks='',height
  if(k==='A'){
    height=495+rows.length*62
    marks=txt(58,246,'按条目编号查原表中的山系和山水定位。',22,jade,'start')
    const xs=[188,502,871,1243]
    marks+=['条目编号','展示名','山系','山水定位'].map((t,i)=>txt(xs[i],313,t,22,brick)).join('')
    rows.forEach(({id,name,range,site},i)=>{
      const y=371+i*62
      marks+=g(id,rule(58,y-41,1442,y-41)+[id,name,range,site].map((v,j)=>txt(xs[j],y,v,23)).join(''))
    })
  }else if(k==='B'){
    type='ranges'
    height=510+Math.max(...byRange.map(([,a])=>a.length))*127
    marks=txt(58,248,'先查山系，再读山水定位和对应条目。栏序不代表方位。',22,jade,'start')
    byRange.forEach(([range,members],j)=>{
      const x=60+1380*(j+.5)/byRange.length
      marks+=g('range-'+j,txt(x,335,range,30,jade,'middle',true))
      members.forEach(({id,name,site},i)=>{
        const y=421+i*127
        marks+=g(id,rule(x-160,y-53,x+160,y-53)+txt(x,y,site,23,brick)+txt(x,y+39,name,25))
      })
    })
  }else{
    type='peaks'
    height=436+Math.ceil(byPeak.length/3)*257
    marks=txt(58,248,'一格一山。波纹提示本组含水名，右侧“本山”指仅录山名。格位没有地理含义。',22,jade,'start')
    byPeak.forEach(([peak,items],i)=>{
      const x=58+i%3*465,y=287+Math.floor(i/3)*257
      art+=box(x,y,447,235,'#f1e7d1')+landscape(x+22,y+63,items.some(r=>r.site.endsWith('水')))
      marks+=g('peak-'+i,txt(x+173,y+51,peak,29,jade,'start',true)+txt(x+425,y+48,items[0].range,17,brick,'end')+
        rule(x+171,y+75,x+425,y+75,gold))
      items.forEach(({id,name,site},j)=>{
        const b=y+120+j*64
        marks+=g(id,txt(x+172,b,name,21,jade,'start',true)+txt(x+425,b,site.split('·')[1]??'本山',19,brick,'end'))
      })
    })
  }
  return {type,height,art,marks}
}
