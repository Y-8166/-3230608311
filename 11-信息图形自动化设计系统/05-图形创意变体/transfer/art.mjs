// The illustrations stay in a fixed column, independent of the count scale.
const ink='#123e3c',green='#1e6c61',rust='#ba472d',gold='#e1ab56',cream='#fff0cc'
const path=(d,c='none',s='none',w=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const oval=(x,y,a,b,c,s='none',w=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
// SVG 1.1-friendly invisible hit area; fill-opacity leaves the hover/focus stroke visible.
const hitPaint='fill="#000000" fill-opacity="0" pointer-events="visiblePainted"'
function books(){
  function volume(x,y,c,edge){
    return '<g transform="translate('+x+' '+y+')">'+
      path('M20 125L212 45L413 126V195L216 282L20 197Q-18 157 20 125Z',edge,ink,3)+
      path('M217 218L404 137Q398 165 405 187L217 269Z',cream,ink,2)+
      many(9,i=>path('M220 '+(223+i*5)+'l'+(173-i%3*4)+' -76','none','#c29762',1))+
      path('M20 125L217 211V280L20 197Q-15 163 20 125Z',edge,ink,2)+
      path('M20 125L216 40L413 126L217 213Z',c,ink,3)+
      path('M34 125L216 47L397 126L217 206Z','none',gold,2)+
      path('M20 125L217 211M12 133L213 221M16 184L210 269','none',gold,2)+
      many(4,i=>{const a=[35,43,173,181][i];return path('M'+a+' '+(a*.43+128)+'v44','none',gold,3)})+
      path('M64 165L156 205V228L64 188Z',cream)+
      path('M72 177L147 210','none',edge,3)+'</g>'
  }
  return oval(244,255,198,198,'#efd4a4')+volume(37,148,'#38766d',ink)+volume(4,81,'#db7841',rust)+volume(35,9,green,ink)+
    '<g transform="translate(251 135) scale(1 .44)">'+
    oval(0,0,114,114,ink,gold,4)+oval(0,0,86,86,'none',gold,2)+
    many(36,i=>'<g transform="rotate('+i*10+')">'+path('M0 -96v-12','none',gold,i%3?2:5)+'</g>')+
    path('M0 -89L15 -17L76 -42L27 1L80 37L17 18L0 87L-14 17L-76 40L-28 -1L-78 -41L-16 -17Z',cream)+
    oval(0,0,15,15,rust)+'</g>'+
    path('M337 205L371 191L377 272L358 261L342 280Z',rust,ink,2)+path('M344 203L351 252','none',gold,2)
}
function steam(){
  const bun=(x,y)=>'<g transform="translate('+x+' '+y+')">'+
    path('M-53 0Q-55 -28 -20 -48L-7 -57L2 -48L16 -56L23 -45Q60 -27 51 7C43 36 -43 35 -53 0Z',cream,ink,2.8)+
    path('M-47 4Q-6 32 47 0Q33 28 0 25Q-27 26 -47 4Z','#db9e58')+
    path('M-37 -7Q-37 -28 -9 -44M-17 2Q-22 -22 -4 -43M0 -4Q8 -25 2 -43M33 -9Q33 -30 13 -42M-23 -42Q-2 -33 20 -47','none','#b86a31',2.7)+'</g>'
  const rim=y=>'<g transform="translate(0 '+y+')">'+
    path('M45 0A195 76 0 0 0 435 0V65A195 76 0 0 1 45 65Z','#d78b41',ink,3)+
    many(27,i=>{const x=240-192*Math.cos((i+1)*Math.PI/28),h=76*Math.sin((i+1)*Math.PI/28);return path('M'+x+' '+(h+4)+'v54','none','#a2552c',2)})+
    many(3,i=>path('M45 '+(i*24+8)+'a195 76 0 0 0 390 0','none',i===1?ink:'#f8d382',i===1?6:3))+'</g>'
  return oval(240,249,206,206,'#ebb352')+
    many(3,i=>path('M'+(147+88*i)+' 154q-31 -25 0 -56t-2 -68','none',i===1?rust:green,5))+
    oval(240,226,195,76,gold,ink,3)+oval(240,226,177,62,'#944522',ink,2)+
    bun(169,195)+bun(295,189)+bun(106,246)+bun(358,240)+bun(226,248)+rim(298)+rim(226)+
    path('M184 305L292 305L290 370L186 370Z',rust,ink,2)+
    path('M194 314H282V361H194Z','none',cream,1.8)+
    path('M205 349Q228 342 239 324Q247 341 271 349Z',cream)
}
const xml=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function text(x,y,value,size,color=ink,align='start',serif=false){
  return '<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" text-anchor="'+align+'"'+(serif?' font-family="STSong,SimSun,serif" font-weight="bold"':'')+'>'+xml(value)+'</text>'
}
export function draw(p,art=true){
  if(p.split)return drawCross(p,art)
  const illustrated=art&&p.motif!=='plain'
  const x=72,width=illustrated?1576:1082
  const h=Math.max(905,455+p.groups.length*56)
  const y0=305+(h-455-p.groups.length*56)/2
  const unit=p.mode==='unit',cell=Math.min(36,524/p.max)
  let marks=text(x,209,'类别',22)+text(x+320,209,unit?'每格一个编号':'按编号数比较，零起点',21)+text(x+922,209,'合计',22,ink,'end')
  marks+=path('M'+x+' 238h922','none','#968364',1.4)
  p.groups.forEach((g,i)=>{
    const y=y0+i*56,n=g.ids.length,c=n===p.max?rust:green
    marks+='<g data-index="'+i+'"><rect x="'+(x-9)+'" y="'+(y-26)+'" width="940" height="52" '+hitPaint+'/>'+
      text(x,y+8,g.label,22,c)+path('M'+x+' '+(y+27)+'h922','none','#d7cbb2',1)
    if(unit)marks+=many(n,j=>'<rect x="'+(x+320+j*cell)+'" y="'+(y-12)+'" width="'+(cell-4)+'" height="24" rx="3" fill="'+c+'"/>')
    else marks+='<rect x="'+(x+320)+'" y="'+(y-12)+'" width="'+(524*n/p.max)+'" height="24" fill="'+c+'"/>'
    marks+=text(x+921,y+9,n,25,c,'end')+'</g>'
  })
  const panel=illustrated?'<g id="illustration" transform="translate(35 '+Math.round((h-480)/2)+')">'+(p.motif==='book'?books():steam())+'</g>'+
    text(274,Math.round(h/2+269),p.motif==='book'?'图形研究   /   案例索引':'食物图鉴   /   名录分类',22,green,'middle'):''
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+h+'" width="'+width+'" height="'+h+'" font-family="Microsoft YaHei,SimSun,sans-serif" stroke-linejoin="round" stroke-linecap="round" aria-labelledby="title summary">'+
    '<title id="title">'+xml(p.title)+'</title><desc id="summary">'+xml(p.scope+' '+p.comparison+' '+p.groups.map(g=>g.label+' '+g.ids.length).join('，'))+'</desc>'+
    '<rect width="100%" height="100%" fill="#fbf4e5"/>'+path('M56 40H'+(width-56)+'M56 154H'+(width-56)+'M56 '+(h-103)+'H'+(width-56),'none',ink,2)+
    text(60,118,p.title,48,ink,'start',true)+text(width-62,111,p.total+' '+p.unit+'  /  '+p.groups.length+' 类',30,rust,'end')+
    panel+'<g transform="translate('+(illustrated?494:0)+' 0)"><g id="marks">'+marks+'</g></g>'+text(60,h-59,p.scope,22)+text(60,h-25,p.warning,18,green)+'</svg>\n'
}

function emblem(name,x,y){
  const shapes=new Map([
    ['基本形体','M-24 13L-18 -8L4 -7L10 -19L22 -17L25 -11L15 -6L12 15H7L5 1H-8L-14 15H-19L-17 0M-18 -7Q-28 -10 -23 -19'],
    ['头面','M-17 1L-21 -18L-8 -11Q0 -16 8 -11L21 -18L17 1Q16 11 0 20Q-16 11 -17 1ZM-12 0L-6 3M6 3L12 0M-3 9H3L0 12Z'],
    ['眼耳口','M-23 0Q0 -29 23 0Q0 29 -23 0ZM-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0M0 -15V-20M-12 -13L-15 -18M12 -13L15 -18'],
    ['肢翼','M-16 15Q-22 -7 19 -19Q15 20 -16 15ZM-21 20L12 -12M-8 6L-7 -4M-8 6H2M0 -2H8'],
    ['尾部','M-22 16C28 20 32 -19 5 -19C-22 -19 -18 8 1 4C14 0 6 -11 1 -6C-2 -3 2 -1 3 -2M-22 16Q-3 13 1 4'],
    ['纹色与体表','M-23 -8Q-11 -29 0 -8Q11 -29 23 -8V16Q11 -4 0 16Q-11 -4 -23 16ZM-23 4Q-11 -17 0 4Q11 -17 23 4']
  ])
  return '<g transform="translate('+x+' '+y+')">'+path(shapes.get(name),'none',green,2.6)+'</g>'
}

function headerInk(p,width){
  if(p.motif==='book'||p.motif==='food'){
    return '<g transform="translate('+(width-209)+' 20) scale(.30)">'+(p.motif==='book'?books():steam())+'</g>'
  }
  if(!p.symbols)return ''
  return '<g transform="translate('+(width-465)+' 6)">'+
    oval(317,76,46,46,'#cb5834')+
    path('M0 149Q80 143 118 99L136 111L197 51L250 113L278 98L330 136L384 101L414 148Z','#d0c492')+
    path('M77 149L170 106L185 115L242 58L315 138L360 115L418 149Z',green)+
    path('M117 149L243 58L212 121L248 104L288 149Z',ink)+
    path('M216 84L242 58L272 91L241 77L234 92L232 79Z',cream)+
    path('M50 91H160M75 101H132M277 65H379M307 57H351','none',gold,2)+
    path('M118 52q9 -4 15 6q1 -10 14 -12M150 37q8 -4 12 5q3 -9 13 -11','none',ink,2.5)+'</g>'
}

function drawCross(p,art){
  const step=p.cols.length<=3?256:216
  const x=345,width=500+step*p.cols.length
  const top=334,h=top+72*p.groups.length+182
  const descriptions={matrix:'色阶矩阵',barcell:'格内条形',dots:'单位点阵'}
  const outline=(x,y,w)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="66" '+hitPaint+' rx="4"/>'
  const border=path('M48 155H'+(width-48)+'M48 273H'+(width-48)+'M48 '+(h-120)+'H'+(width-48),'none',ink,2)
  const short=s=>Array.from(s).length<=6?s:Array.from(s).slice(0,5).join('')+'…'
  let ill=art?headerInk(p,width):''
  let s=text(49,58,descriptions[p.layout]+'    /    '+p.total+' '+p.unit,21,rust)+
    text(47,123,p.title,49,ink,'start',true)+text(48,200,p.comparison,22,ink)+
    text(48,249,short(p.fields.group)+' × '+short(p.split),18,green)+text(width-79,249,'合计',22,ink,'middle')
  p.cols.forEach((col,j)=>{
    const cx=x+(j+.5)*step
    s+=text(cx,249,col.label,19,ink,'middle',true)
  })
  const palette=['#eae3d1','#d0e1d1','#9fc6ae','#5a9c86','#246b61','#123e3c']
  p.groups.forEach((g,i)=>{
    const y=top+i*72
    if(art&&p.symbols)ill+=emblem(g.label,80,y)
    s+='<g data-index="'+i+'">'+outline(41,y-33,295)+text(p.symbols?126:51,y+8,g.label,21,ink,'start',true)+'</g>'
    s+=path('M48 '+(y+36)+'H'+(width-48),'none','#c9c2a9')+text(width-79,y+9,g.ids.length,26,rust,'middle',true)
    p.cells[i].forEach((cell,j)=>{
      const n=cell.ids.length,a=x+step*j,level=Math.ceil(n*5/p.peak)
      const c=n===p.peak?rust:green
      let mark=''
      if(p.layout==='matrix'){
        mark='<rect x="'+(a+7)+'" y="'+(y-27)+'" width="'+(step-14)+'" height="54" rx="4" fill="'+palette[level]+'"/>'+
          text(a+step/2,y+9,n,25,level>=4?cream:ink,'middle')
      }else if(p.layout==='barcell'){
        mark=path('M'+(a+15)+' '+(y-16)+'v32','none',ink,1.5)+
          '<rect x="'+(a+15)+'" y="'+(y-10)+'" width="'+((step-91)*n/p.peak)+'" height="20" rx="2" fill="'+c+'"/>'+
          text(a+step-13,y+8,n,22,ink,'end')
      }else{
        mark=many(n,q=>oval(a+24+q%6*22,y+(n<=6?0:q<6?-11:11),8.5,8.5,c))+
          text(a+step-19,y+8,n,22,ink,'end')
      }
      s+='<g data-index="'+i+'" data-col="'+j+'">'+outline(a+3,y-33,step-6)+mark+'</g>'
    })
  })
  const base=h-151
  s+=text(49,base,'合计',23,ink,'start',true)+text(width-79,base,p.total,26,rust,'middle',true)+
    p.cols.map((col,j)=>text(x+(j+.5)*step,base,col.count,24,ink,'middle',true)).join('')+
    text(48,h-74,p.scope,21,ink)+text(48,h-34,'各格按编号去重。0 表示样本中没有匹配记录。',19,green)
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+h+'" viewBox="0 0 '+width+' '+h+'" font-family="Microsoft YaHei, SimSun, sans-serif" stroke-linecap="round" stroke-linejoin="round" aria-labelledby="title summary">'+
    '<title id="title">'+xml(p.title)+'</title><desc id="summary">'+xml(p.fields.group+' × '+p.split+'。'+p.comparison+p.cols.map(a=>a.label+' '+a.count).join('，'))+'</desc>'+
    '<rect width="100%" height="100%" fill="#fbf4e5"/>'+(ill?'<g id="illustration">'+ill+'</g>':'')+border+'<g id="marks">'+s+'</g></svg>\n'
}

export {ink,cream,rust,green,oval,text,xml,path,many,hitPaint}
