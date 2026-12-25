import {ink,cream,rust,green,oval,text,xml,path,many,hitPaint} from './art.mjs'
// Original vector plate. All coordinates are local to the 1200 × 480 illustration.
export function lushu(withScenery=true){
  const dark='#102f32',jade='#205654',pale='#e9d6a7',red='#b44025',ochre='#cd8740'
  const fill=(d,c=dark)=>path(d,c)
  const stroke=(d,c=pale,w=2)=>path(d,'none',c,w)
  const haze=(x,y,k)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+
    stroke('M0 0H162 Q190-2 185-16 C181-34 148-30 153-15 C155-8 166-8 167-16 M41 9H227 M190 0H242 M7 9H31','#bd955c',1.6)+'</g>'
  const sky=oval(582,216,187,187,'#efd49c')+oval(582,216,198,198,'none','#c8a368',1.2)+
    many(9,i=>stroke('M'+(496-i*7)+' '+(71+i*7)+'h'+(172+14*i),'#e4bf7c',1))+
    haze(193,65,.61)+haze(733,54,.77)+haze(671,416,.83)+haze(320,394,.58)+
    fill('M166 438Q289 429 357 401L440 434Q521 417 632 366Q743 425 785 429L853 405Q894 433 1034 438Z','#e3d8b7')+
    fill('M212 440Q433 441 523 415L574 430L719 396L763 418L784 415L851 437Z','#a3b8a2')+
    stroke('M150 440H1042M214 448H400M689 448H965M476 459H625','#79988a',1.7)
  const tail=fill('M706 169C786 112 824 192 881 127Q929 76 975 86Q932 92 910 143C891 183 866 192 829 184C918 232 950 141 999 164C948 165 953 247 824 217C866 248 907 220 961 240C888 230 859 297 770 203L723 192Z',red)+
    fill('M749 174C834 211 895 175 923 119C897 187 824 220 757 186M789 204Q881 265 999 164Q955 232 855 228Q822 224 789 204','#762f26')+
    stroke('M750 162C887 191 869 114 941 99M790 198C897 239 944 178 965 178M821 230Q865 255 916 239','#f2a758',3)+
    stroke('M796 137C885 155 853 86 957 73M909 248Q946 224 990 250',red,2)
  const far=fill('M642 218Q705 212 743 254L805 298L803 314L733 354Q727 386 699 388L673 385L691 361L710 355L760 305L672 288Z',jade)+
    fill('M689 360L714 375L700 389L666 389Z')+
    fill('M535 239L514 301L413 292L368 344L365 360L335 367L339 340L353 330L391 261Q398 254 408 255L466 254Z',jade)+
    fill('M339 337L364 349L357 366L329 373Z')+
    stroke('M428 272L403 271L359 339M708 272L784 307L724 352','#91ab91',3)
  const mane=fill('M342 91C388 32 447 76 478 87Q536 106 557 80C537 124 490 103 457 99C496 121 548 107 591 143C553 128 536 147 491 130L513 162L421 166Z')+
    stroke('M365 81C426 55 471 126 532 98M408 87C458 127 509 111 553 132','#dba254',3)+
    stroke('M399 52C452 51 477 94 522 76',jade)
  const body=fill('M328 111Q373 49 424 100C452 128 473 151 520 150C560 151 580 177 648 153C698 134 758 143 775 186Q786 215 758 252C705 252 642 292 560 275L503 294Q459 309 428 253C404 219 420 165 354 151Z',ochre)+
    fill('M353 112Q404 78 436 126C462 175 516 201 514 248Q555 274 612 272Q569 288 503 294Q453 311 423 243L398 183Z')+
    fill('M646 214Q694 131 748 165Q785 183 775 219L751 246Q756 289 829 295Q850 291 862 309L917 362L941 371L956 403L927 396L909 380L845 331L828 325Q773 333 718 309Q683 292 664 267L616 273Z')+
    fill('M677 239Q716 178 754 185C770 206 716 221 739 265Q700 248 699 227Z',jade)+
    fill('M919 363L942 370L957 405L928 396L906 379Z',jade)+
    stroke('M723 267Q761 308 837 309L910 372M895 378L916 354','#d3a053',3)+
    fill('M430 231Q479 193 510 243L492 294L464 362L434 372L316 406L287 427L247 423L267 400L300 393L412 342L427 316Z')+
    fill('M423 245Q454 274 447 312L431 351L313 399L433 364L457 349L486 283Z',jade)+
    stroke('M462 244Q480 269 465 305L445 350L327 395M292 393L306 414','#eab662',3)+
    stroke('M372 130Q433 165 437 222Q445 243 473 250M519 260Q580 278 634 263','#efd298',3)
  const stripes=fill('M438 115Q463 156 449 185Q469 179 471 143Z M476 146L488 164L482 199L498 180L498 150Z M509 149Q520 172 508 202L527 187L534 151Z M545 155Q552 186 529 217Q561 198 566 160Z M575 161Q579 204 553 239L584 211L594 161Z M606 162L597 192L600 226L578 259Q620 228 617 205L629 159Z M646 153L631 192L637 213L651 182L681 144Z M690 144L659 178Q695 156 724 149Z M544 267L531 230L565 274Z M617 274L650 223L641 271Z')+
    stroke('M465 140C524 174 548 164 596 172M663 161Q714 140 753 172','#edc16c',2)
  const head=path('M332 89L316 49Q344 58 353 83L382 50L377 94C400 114 380 164 353 177Q338 184 321 179L278 226Q262 239 240 221L232 199L246 177L286 137L306 99Z','#fffbee',dark,4)+
    fill('M321 65L346 91L331 87Z M354 93L375 66L367 93Z M274 160L308 149L283 184L254 196Z M332 170Q378 159 375 119Q361 136 352 135Q354 157 332 170','#d9cfb0')+
    fill('M342 84Q309 69 283 102Q300 94 320 99L283 127Q315 119 339 102L329 124L365 91Z')+
    fill('M297 137Q308 120 333 124L317 128Q312 144 297 137M246 193Q245 182 256 181L260 189L255 195Z')+
    oval(308,133,2.6,2.6,cream)+stroke('M242 215Q263 218 271 204M291 153L269 173M329 149Q317 174 344 171',dark,2.7)+
    stroke('M385 112Q419 168 456 170M380 134L421 173','#dc9d4b',4)
  return (withScenery?sky:'')+tail+far+mane+body+stripes+head
}

export function drawFocus(p,art=true){
  const show=art&&p.horse,top=690,height=(show?top:223)+76*p.groups.length+133
  const axis=[536,777,1018],rule=y=>path('M52 '+y+'H1148','none','#b8b598',1.2)
  const num=i=>String(i+1).padStart(2,'0')
  const hit=(i,x,y,w,h,col)=>'<g data-index="'+i+'"'+(col===undefined?'':' data-col="'+col+'"')+'><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" '+hitPaint+'/>'
  const tag=(i,x,y)=>oval(x,y,18,18,ink)+text(x,y+6,num(i),16,cream,'middle')
  const bindings=[[57,346,191,346,316,346,459,230],[57,164,191,164,227,164,331,150],
    [1041,132,1020,132,971,132,860,182],[1041,343,1020,343,906,343,602,205]]
  let ill=''
  if(show){
    ill='<g id="illustration" transform="translate(0 135)">'+lushu()
    bindings.forEach(([x,y,u,v,b,c,tx,ty],i)=>{
      const g=p.groups[i],d='M'+u+' '+v+'L'+b+' '+c+'L'+tx+' '+ty
      ill+='<g data-source="'+xml(g.source)+'">'+path(d,'none','#fcf5e6',5)+path(d,'none',ink,1.7)+
        hit(i,tx-22,ty-22,44,44)+oval(tx,ty,8,8,rust,cream,3)+'</g>'+hit(i,x-10,y-30,133,90)+tag(i,x+15,y)+text(x+44,y+10,g.label,30,ink,'start',true)+
        text(x+2,y+46,g.quote,19,green)+'</g></g>'
    })
    ill+='</g>'
  }
  const subtitle=p.horse?'除鹿蜀外，谁也有白首的记载？':'哪些条目也记有相同的形态特征？'
  const header=text(53,48,'南山经    /    形态采录     '+p.focus,19,rust)+text(51,113,p.title,52,ink,'start',true)+
    text(1146,55,subtitle,27,ink,'end',true)+text(1146,105,p.range+'   ·   '+p.place+'     /     '+p.groups.length+' 项特征',21,green,'end')+rule(137)
  let data=text(55,top-19,'特征',20,green)+text(223,top-19,'原文定位词',20,green)+
    p.cols.map((c,j)=>text(axis[j],top-19,c.label,20,green,'middle')).join('')+rule(top)
  p.groups.forEach((g,i)=>{
    const y=top+38+76*i
    data+=hit(i,51,y-34,356,68)+tag(i,73,y)+text(114,y+8,g.label,25,ink,'start',true)+text(222,y+8,g.quote,22,ink)+'</g>'
    p.cells[i].forEach((cell,j)=>{
      const x=axis[j],own=cell.ids.includes(g.source)
      data+=hit(i,x-116,y-34,232,68,j)
      if(own)data+='<rect x="'+(x-107)+'" y="'+(y-24)+'" width="214" height="48" rx="24" fill="#f3dfc5"/>'
      data+=text(x,y+8,cell.names||'—',cell.names.length>7?19:22,own?'#87341d':ink,'middle',!!cell.names)+'</g>'
    })
    data+=rule(y+38)
  })
  const note='浅色底标出参照条目所在格。横线表示本次采录未见同征，不能推断没有该特征。'
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="'+height+'" viewBox="0 0 1200 '+height+
    '" font-family="Microsoft YaHei, SimSun, sans-serif" stroke-linejoin="round" stroke-linecap="round" aria-labelledby="plate-title plate-desc">'+
    '<title id="plate-title">'+xml(p.title)+' · 同征对照</title><desc id="plate-desc">'+xml(subtitle+note)+'</desc>'+
    '<rect width="1200" height="'+height+'" fill="#fbf4e5"/>'+header+ill+'<g id="marks" transform="translate(0 '+(show?0:-467)+')">'+
    data+'</g>'+
    text(54,height-79,note,21,ink)+text(54,height-37,'山海异形谱   /   '+p.subjects+' 个条目，'+p.sourceRows+' 条形态记录。仅比较同征，不推断瑞凶。',19,green)+
    (show?text(1146,height-37,'姿态与纹路数量为示意',18,rust,'end'):'')+'</svg>\n'
}
