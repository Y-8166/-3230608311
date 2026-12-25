import {lushu} from '../05-图形创意变体/transfer/portrait.mjs'
import {path,oval,many} from '../05-图形创意变体/transfer/art.mjs'
const brass='#deae67',paper='#fcf1d6',sky='#092d36'
const f=(d,c)=>path(d,c)
const s=(d,c=brass,w=1)=>path(d,'none',c,w)
const g=(t,p)=>'<g transform="'+t+'">'+p+'</g>'
const dot=(x,y,r,c)=>oval(x,y,r,r,c)
const ring=(x,y,r,c,w=1)=>oval(x,y,r,r,'none',c,w)
const rays=(x,y,r,n)=>many(n,i=>g('translate('+x+' '+y+') rotate('+(360*i/n)+')',s('M0 '+r+'v'+(i%6===0?21:7),brass,i%6===0?2.2:1)))
function star(x,y,k){
  return g('translate('+x+' '+y+') scale('+k+')',f('M0-19Q1-2 14 0Q1 2 0 19Q-1 2-14 0Q-1-2 0-19',brass))
}
function cloud(x,y,k){
  return g('translate('+x+' '+y+') scale('+k+' '+Math.abs(k)+')',
    s('M-80 0H155Q233 0 223-42C218-66 174-72 161-50C153-35 161-22 176-26C192-31 182-46 173-39M138-6Q189-8 197-25M84-12Q95-43 129-39Q120-70 160-84Q212-103 246-57Q295-64 324-23Q343 0 393 0H480',brass,2)+
    s('M-100 11H210C235 11 251-13 248-34Q270-45 295-21Q334 13 372 11H450M-7 20H194M235 20H320M43-10H130Q146-10 155-16M129 32H293M-10 32H87M15 43H229',brass,1.5))
}
function range(peaks,base,fill,line){
  let shape='M-50 '+base
  for(const [x,y] of peaks)shape+='L'+x+' '+y
  shape+='L1850 '+base+'Z'
  let marks=''
  for(let j=1;j<peaks.length-1;j++){
    const [x,y]=peaks[j],a=peaks[j-1],b=peaks[j+1]
    if(y>a[1]||y>b[1])continue
    const dx=(b[0]-x)*.85,dy=(b[1]-y)*.95
    marks+=f('M'+x+' '+y+'l'+dx+' '+dy+' -'+dx*.64+' -'+dy*.27+' -'+dx*.13+' '+dy*.25+'Z',line)
    marks+=many(7,i=>s('M'+(x-(x-a[0])*(i+1)/10)+' '+(y+(a[1]-y)*(i+1)/10+3)+'l-'+((x-a[0])*.25+3)+' '+((a[1]-y)*.62+25),line,1.5))
  }
  return f(shape,fill)+marks
}
function sun(){
  const x=1060,y=740
  return '<defs><linearGradient id="sunset" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ffd989"/><stop offset=".68" stop-color="#ee9240"/><stop offset="1" stop-color="#c64f29"/></linearGradient></defs>'+
    dot(x,y,424,'url(#sunset)')+ring(x,y,439,brass,2)+ring(x,y,473,brass)+rays(x,y,445,192)+
    many(40,i=>{
      const yy=20+i*10,b=Math.sqrt(424*424-yy*yy)
      return s('M'+(x-b)+' '+(y+yy)+'h'+(b*2),'#b24628',1+i*.053)
    })+
    many(3,i=>ring(x,y,370+i*9,'#ffe7aa',1.1))
}
function waves(){
  return many(12,i=>{
    const dy=i*9
    return g('translate(0 '+dy+')',s('M-30 938C235 936 252 1160 669 1085S1064 942 1376 1016Q1690 1092 1860 841',i%4?'#79aaa1':brass,i%4?1:2))
  })
}
export function landscape(){
  return '<g id="landscape">'+f('M0 0H1800V1400H0Z',sky)+
    many(79,i=>dot((i*617+39)%1800,305+(i*i*17+41)%555,i%7===0?2.9:1.45,'#c8ae78'))+
    star(115,467,1.15)+star(553,340,.85)+star(1620,347,1.3)+star(1492,338,.65)+star(269,329,.62)+
    sun()+cloud(8,540,.58)+cloud(1753,441,-.71)+cloud(435,843,-1.16)+cloud(1786,787,-.86)+
    range([[-10,703],[67,635],[218,806],[319,722],[521,881],[749,793],[866,861],[948,784],[1194,899],[1361,816],[1394,828],[1541,742],[1588,773],[1714,615],[1820,724]],1230,'#29585a','#497369')+
    range([[-10,843],[74,743],[198,885],[282,849],[380,942],[500,883],[553,909],[661,861],[875,1023],[975,981],[1141,850],[1283,959],[1456,801],[1510,866],[1650,769],[1712,835],[1810,741]],1250,'#103b46','#296065')+
    range([[-20,814],[90,949],[169,899],[323,1028],[413,973],[587,1067],[810,907],[982,1023],[1148,970],[1292,1071],[1514,925],[1581,940],[1663,862],[1840,971]],1280,'#0c323b','#215052')+
    waves()+g('translate(-284 235) scale(1.95)',
      s('M642 218Q705 212 743 254L805 298L803 314L733 354Q727 386 699 388L668 389L691 361L710 355L760 305L672 288Z M535 239L514 301L413 292L368 344L365 360L329 373L339 340L353 330L391 261Q398 254 408 255L466 254Z','#f9d59b',2.8)+
      s('M342 91C388 32 447 76 478 87Q536 106 557 80M399 183Q418 244 434 265M491 294L464 362L434 372L316 406L287 427L247 423L267 400L300 393L412 342M690 288Q740 334 828 325L845 331L909 381L927 397L957 405L942 370L917 362L862 309',brass,2.8)
      +lushu(false))+
    f('M0 1060C315 1127 415 1252 830 1165C1232 1079 1289 1193 1800 969V1450H0Z','#f6ebcf')+
    many(6,i=>g('translate(0 '+(-6-i*5)+')',s('M0 1060C315 1127 415 1252 830 1165C1232 1079 1289 1193 1800 969',i===0?'#efcc8f':'#71a199',i===0?4:1.2)))+
    '</g>'
}
