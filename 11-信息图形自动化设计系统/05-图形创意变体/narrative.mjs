import {txt,rule,g} from './atlas.mjs'

const dark='#173f3a',red='#9e3924',gold='#cba564',paper='#f9f1da'
const round=x=>+x.toFixed(2)
const point=(a,r)=>[round(750+r*Math.sin(a*Math.PI/180)),round(1000-r*Math.cos(a*Math.PI/180))]
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const path=(d,c,stroke='none',width=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
const box=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="'+c+'"/>'

export function transfer(rows,s,k){
  const actors=[...new Set(rows.map(r=>r.name))]
  const axis=name=>404+910*actors.indexOf(name)/(actors.length-1)
  const n=rows.length-1
  let art='',marks='',type='',height=440+n*116
  if(k==='A'){
    marks=txt(64,258,'次序',21,dark,'start')+txt(275,258,'章回')+txt(509,258,'交出')+txt(840,258,'接收')+txt(1100,258,'动作',21,dark,'start')
  }else if(k==='B'){
    type='lanes'
    marks=txt(58,251,'次序  /  回次',21,dark,'start')
    for(const name of actors){
      const x=axis(name)
      marks+=txt(x,255,name,25,dark,'middle',true)+rule(x,286,x,height-149,'#c8b992',2)
    }
  }else{
    height=1220
    type='fan'
    const edge=i=>-65+i*130/n
    art=path('M716 980Q745 1060 705 1083Q727 1082 750 1040Q778 1080 810 1083L770 980Z',red)
    for(let i=0;i<n;i++){
      const a=edge(i),b=edge(i+1)
      marks+=path('M750 1000L'+point(a,720)+'A720 720 0 0 1 '+point(b,720)+'Z',i%2?'#215c52':'#134039',gold,3)
      for(const r of [300,315,674,703])marks+=path('M'+point(a,r)+'A'+r+' '+r+' 0 0 1 '+point(b,r),'none',gold,1.6)
      for(let t=1;t<=9;t++){
        const angle=a+(b-a)*t/10
        marks+=path('M'+point(angle,63)+'L'+point(angle,288),'none',t%2?'#386759':gold,1)
      }
      const [u,v]=point((a+b)/2,394)
      marks+='<g transform="translate('+u+' '+v+') rotate('+round((a+b)/2)+')">'+
        path('M-54 0Q-27 0 -25 -10C-20 -28 6 -23 4 -9C2 2 -11 1 -10 -7M-40 10H8C32 10 19 -18 38 -10Q45 -6 51 -7M-21 20H33','none',gold,2)+'</g>'
    }
    marks+=circle(750,1000,46,gold)+circle(750,1000,38,dark)+circle(750,1000,16,gold)
    marks+=txt(58,249,'按编号从左向右读，每扇区一次交接。箭头由交出者指向接收者。',22,dark,'start')
  }
  rows.slice(1).forEach(({name,no,chapter,action},i)=>{
    const from=rows[i].name,y=340+i*116
    let line=''
    if(k==='A'){
      line=rule(58,y-48,1442,y-48)+txt(85,y,no,24,red)+txt(275,y,chapter+'回',24)+txt(509,y,from,26)+txt(675,y,'→',29,red)+txt(840,y,name,26)+txt(1100,y,action,23,dark,'start')
    }else if(k==='B'){
      const a=axis(from),b=axis(name),sign=Math.sign(b-a)
      line=txt(82,y,no,24,red)+txt(195,y,chapter+'回',22)+circle(a,y,9,dark)+
        rule(a,y,b-sign*17,y,dark,4)+path('M'+b+' '+y+'l'+(-sign*22)+' -12v24Z',red)+txt((a+b)/2,y-19,action,20,dark)
    }else{
      const angle=-65+(i+.5)*130/n
      const [x,v]=point(angle,535)
      line=txt(x,v-84,no+'   /   '+chapter+'回',21,'#f1cf8f')+
        txt(x,v-34,from,26,paper,'middle',true)+txt(x,v+2,'↓',26,gold)+txt(x,v+39,name,26,paper,'middle',true)+
        txt(x,v+82,action,18,paper)
    }
    marks+=g('edge-'+no,line)
  })
  return {type,height,art,marks}
}

export function chapters(rows,s,k){
  const type=k==='B'?'strips':k==='C'?'lights':''
  const height=k==='A'?1410:k==='B'?1190:1390
  let art='',marks=txt(58,250,k==='A'?'回次与选例编号，按列从上至下查找。横线表示没有选例。':
    k==='B'?'每行连续 20 回，按左至右顺读。编号上下排放表示同回两件。':
    '每行连续 10 回。上方数字是回次，灯内 EV 编号是事件。横线表示没有选例。',22,dark,'start')
  if(k==='A'){
    for(let i=0;i<4;i++){
      const x=58+i*348
      marks+=txt(x+47,318,'回次',20,red)+txt(x+205,318,'选录事件',20,red)+rule(x,331,x+317,331)
    }
  }
  if(k==='C'){
    marks+=box(56,284,1388,948,'#183b38')
    for(let i=0;i<=10;i++)marks+=rule(70,298+i*92,1430,298+i*92,'#b69963',1.5)
    for(const x of [72,1428])marks+=rule(x,298,x,1218,gold,3)
  }
  for(const {chapter,events} of rows){
    const i=chapter-1
    let line=''
    if(k==='A'){
      const x=58+348*Math.floor(i/25),y=363+37*(i%25)
      line=txt(x+47,y,chapter,19,dark)+txt(x+205,y,events.join('  /  ')||'—',19,events.length?dark:'#797367')+rule(x,y+9,x+317,y+9,'#e5ddce')
    }else if(k==='B'){
      const x=95+69*(i%20),y=344+161*Math.floor(i/20)
      line=rule(x-34,y,x+34,y,'#958561',2)+rule(x,y-6,x,y+6,dark,2)+txt(x,y-25,chapter,19,dark)
      if(events.length)line+=circle(x,y,7,red)
      events.forEach((e,j)=>{line+=txt(x,y+36+j*31,e,17,red)})
    }else{
      const x=144+134*(i%10),y=344+92*Math.floor(i/10)
      line=txt(x,y-21,chapter,18,'#fbebc9')
      if(!events.length)line+=txt(x,y+21,'—',18,'#bcae8a')
      events.forEach((e,j)=>{
        const xx=x+(events.length===1?0:j?31:-31)
        line+='<g transform="translate('+xx+' '+(y+11)+')">'+
          path('M-13 -19C-34 -15 -34 15 -13 19H13C34 15 34 -15 13 -19Z','#a13825','#f8c874',1.5)+
          rule(-12,-20,12,-20,gold,4)+rule(-12,20,12,20,gold,4)+rule(0,22,0,30,gold,2)+
          txt(0,5,e,15,'#fff8df')+'</g>'
      })
    }
    marks+=g('chapter-'+chapter,line)
  }
  return {type,height,art,marks}
}
