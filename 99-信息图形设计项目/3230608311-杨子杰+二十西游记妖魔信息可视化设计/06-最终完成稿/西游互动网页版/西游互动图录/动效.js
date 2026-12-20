const motion = (()=>{
 const canvas=$('aura'), ctx=canvas.getContext('2d',{alpha:true}), tip=$('tip'), wipe=$('wipe'), seekAll=$('showtime')
 const TAU=Math.PI*2, {sin,cos,abs,atan2,hypot,min,max,round,pow,floor,exp,sqrt}=Math
 const $q=(s,el=stage)=>el.querySelector(s), mod=(a,n)=>((a%n)+n)%n
 const clamp=(x,a=0,b=1)=>min(b,max(a,x)), mix=(a,b,t)=>a+(b-a)*t
 const ease=x=>1-(1-clamp(x))**3,smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
 const envelope=(t,d,r=.14)=>clamp(t/r)*clamp((d-t)/(.34*d))
 const noise=i=>mod(sin(i*78.23+22.46)*38143.765,1)
 const clock=()=>performance.now()/1000
 const center=el=>{if(!el)return null;const b=el.getBoundingClientRect();return {x:b.left+b.width*.5,y:b.top+b.height*.5,w:b.width,h:b.height}}
 const svgPoint=(el,x,y)=>{const b=el.getScreenCTM();return {x:b.a*x+b.c*y+b.e,y:b.d*y+b.b*x+b.f,k:hypot(b.a,b.b)}}
 const prefs=matchMedia('(prefers-reduced-motion:reduce)')
 let quiet=prefs.matches,T=clock(),start=T,birth=T,W=0,H=0,ratio=1,dirty=1,frame=0,last=0,scene='',view={},geo={},drag,over=null,block=0,lastHover=0,auto=null,tour=null,cut=null,swallow=0,accents=[],request=0
 const colors={gold:[255,160,43],cyan:[27,215,203],fire:[255,74,12],cream:[255,214,137]}
 const sprites={}
 for(let [key,c] of Object.entries(colors)){
  let s=document.createElement('canvas');s.width=s.height=128
  let g=s.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64)
  for(let [at,a] of [[0,1],[.09,.84],[.23,.47],[.48,.19],[.75,.05],[1,0]])grad.addColorStop(at,`rgba(${c},${a})`)
  g.fillStyle=grad;g.fillRect(0,0,128,128);sprites[key]=s
 }
 function light(x,y,r,c='gold',a=1){
  if(r<=0||a<=0)return
  ctx.globalAlpha=min(1,a);ctx.drawImage(sprites[c],x-r,y-r,r*2,r*2)
 }
 function arc(x,y,r,start,end,w,col,alpha=1){
  if(alpha<=0||r<=0)return
  ctx.globalAlpha=min(1,alpha);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,start,end);ctx.stroke()
 }
 function glint(x,y,r,a=1,angle=0,c='gold'){
  if(a<=0||r<=0)return
  light(x,y,r*1.9,c,.72*a)
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=min(a,1)
  ctx.fillStyle=c==='cyan'?'#bcfff9':'#fff1bf'
  ctx.beginPath();ctx.moveTo(-r,0);ctx.quadraticCurveTo(-.09*r,-r*.035,0,-r*.63);ctx.quadraticCurveTo(.09*r,-r*.035,r,0);ctx.quadraticCurveTo(.09*r,r*.035,0,r*.63);ctx.quadraticCurveTo(-.09*r,r*.035,-r,0);ctx.fill();ctx.restore()
 }
 function stroke(ps,w,col,a=1){
  if(a<=0||ps.length<2)return
  ctx.globalAlpha=min(a,1);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(ps[0].x,ps[0].y)
  for(let i=1;i<ps.length;i++)ctx.lineTo(ps[i].x,ps[i].y)
  ctx.stroke()
 }
 function goldSeal(x,y,r,turn,a,c='gold'){
  if(r<1||a<=0)return
  let tint=c==='cyan'?'#8cfff1':'#ffcd72'
  arc(x,y,r,0,TAU,1.3,tint,.8*a)
  arc(x,y,r*1.1,0,TAU,.64,tint,.64*a)
  for(let i=0;i<4;i++){
   let u=turn+TAU*i/4
   arc(x,y,r*1.05,u+.17,u+1.4,1.9,tint,.88*a)
   glint(x+r*1.05*cos(u),y+r*1.05*sin(u),max(3,r*.21),a,u,c)
  }
 }
 function wave(x,y,r,t,amt=1,tint='gold'){
  if(t<0||t>=1||r<1)return
  let size=r*(.47+ease(t)*.86),a=(1-t)**1.5*amt
  light(x,y,size,tint,a*.8)
  for(let j=0;j<3;j++)arc(x,y,size*(1-.09*j),j*2+t,j*2+4.9+t,j===0?1.7:.8,tint==='cyan'?'#70fadd':'#ffd076',a*(1-j*.25))
  ctx.fillStyle=tint==='cyan'?'#9cfff4':'#fff1ab'
  for(let i=0;i<58;i++){
   const rot=i*2.419,tick=t*(.5+noise(i)*.7),d=r*(.36+tick*(.73+1.1*noise(i+17))),v=rot+.18*tick
   ctx.globalAlpha=clamp(a*(.45+noise(i+3)))
   let X=x+d*cos(v),Y=y+d*sin(v)+28*t*t,s=1+noise(i+81)*2
   if(i%11===0)glint(X,Y,6,a,v,tint)
   else{ctx.save();ctx.translate(X,Y);ctx.rotate(v);ctx.fillRect(0,0,s*(1+(1-t)*2),s*.55);ctx.restore()}
  }
 }
 // Bundles of luminous strokes, each evaluated along an actual route.
 function stream(at,head,tail,spread,intensity,hue='gold',rays=7){
  if(head-tail<.001||intensity<=.005)return
  const aqua=hue==='cyan',palette=aqua?['#4ae2d7','#8dfff1','#ffe799']:['#f99e33','#ffe09c','#fff7cb']
  let route=[],l=max(15,Math.ceil((head-tail)*42))
  for(let i=0;i<=l;i++){
   let p=at(mix(tail,head,i/l))
   route.push(p)
  }
  for(let i=0;i<=l;i++){
   let p=route[i],p0=route[max(0,i-1)],p1=route[min(l,i+1)],dx=p1.x-p0.x,dy=p1.y-p0.y,k=hypot(dx,dy)||1
   p.nx=-dy/k;p.ny=dx/k
   if(i%3===0)light(p.x,p.y,spread*1.32+5,hue,intensity*(.027+.105*i/l))
  }
  for(let j=0;j<rays;j++){
   let path=[]
   for(let i=0;i<=l;i++){
    const u=i/l,p=route[i],d=j===0?0:spread*(.3+noise(j)*.8)*sin(u*Math.PI)*sin(j*4.36+u*(j%3+1)*2.1-T*3)
    path.push({x:p.x+d*p.nx,y:p.y+d*p.ny})
   }
   stroke(path,j===0?1.85:(j%3?.7:1.25),palette[j%3],intensity*(j===0?.88:.47))
  }
  for(let j=0;j<30;j++){
   let u=mod(noise(j)+T*.43,1),p=route[floor(l*u)],d=(noise(57+j)-.5)*spread*3.1*(1-u*.93)
   let x=p.x+p.nx*d,y=p.y+p.ny*d
   ctx.fillStyle=palette[j%3];ctx.globalAlpha=clamp(u*intensity);ctx.fillRect(x,y,1.6,1.6)
  }
  let p=route[l]
  glint(p.x,p.y,(spread*.84+7),intensity,0,hue)
 }
 function ribbon(a,b,bow=0){
  return t=>({x:mix(a.x,b.x,t)+sin(Math.PI*t)*(a.x-b.x)*.09,y:mix(a.y,b.y,smooth(t))+sin(Math.PI*t)*bow})
 }
 function dust(){
  for(let i=0;i<78;i++){
   let x=mod(noise(i)*W+sin(T*.29+i)*26,W),y=mod(noise(i*17)*H-T*(3+noise(i*8)*13),H),a=(.54+.44*sin(i*11+T*1.9))*.67
   if(i%11===0)glint(x,y,3.7,a,.28)
   else{ctx.globalAlpha=a;ctx.fillStyle=i%4?'#ffc46f':'#70e1d8';ctx.fillRect(x,y,1.2,1.3);if(i%2)light(x,y,6,'gold',a*.38)}
  }
 }
 function tooltip(x,y,title,extra=''){
  tip.innerHTML='<i></i>'+title+(extra?'<small>'+extra+'</small>':'')
  const b=tip.getBoundingClientRect()
  tip.style.transform='translate('+clamp(x-b.width/2,8,W-b.width-8)+'px,'+(y<b.height+90?y+32:y-b.height-18)+'px)'
  tip.style.visibility='visible'
 }
 function noTip(){tip.style.visibility='hidden'}
 function animate(el,k,d=550,delay=0,easing='cubic-bezier(.18,.77,.19,1)'){
  if(quiet||!el)return
  return el.animate(k,{duration:d,delay,fill:'backwards',easing})
 }
 function reveal(el,i=0,side=15){
  animate(el,[{opacity:.08,transform:'translate('+side+'px,7px)'},{opacity:1,transform:'translate(0,0)'}],510,42*i)
 }
 // A small pentatonic plucked-string and bell synthesizer. Off until requested.
 // 三卷共用 D 羽五声。只在用户打开声音后创建音频图。
 let sound,master,room,bus,air,onAir=false,ringAt=-2,windAt=-2
 const scale=[146.832,174.614,195.998,220,261.626,293.665,349.228,391.995,440,523.251]
 function initVoice(){
  const AC=window.AudioContext||window.webkitAudioContext
  if(!AC)return false
  sound=new AC()
  const s=sound,sr=s.sampleRate
  master=s.createGain();master.gain.value=0;master.connect(s.destination)
  bus=s.createGain();bus.connect(master)
  // 早期反射与渐隐的双声道尾音，保留干声的方向。
  let impulse=s.createBuffer(2,Math.ceil(sr*2.65),sr)
  for(let c=0;c<2;c++){
   let a=impulse.getChannelData(c),z=0
   for(let i=0;i<a.length;i++){
    let t=i/sr;z=.78*z+.22*(Math.random()*2-1)
    a[i]=z*exp(-2.75*t)*clamp((t-.024)*38)
   }
  }
  room=s.createConvolver();room.buffer=impulse
  const wet=s.createGain();wet.gain.value=.32
  bus.connect(room);room.connect(wet);wet.connect(master)
  air=s.createBuffer(1,Math.ceil(sr*2.6),sr)
  let buf=air.getChannelData(0)
  for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1
  return true
 }
 function outlet(pan){
  if(!sound.createStereoPanner)return bus
  const p=sound.createStereoPanner();p.pan.value=pan;p.connect(bus);return p
 }
 function partial(out,t,f,v,attack,life,bend=0,hold=0){
  const o=sound.createOscillator(),amp=sound.createGain(),g=amp.gain
  o.frequency.setValueAtTime(f*(1+bend),t)
  o.frequency.exponentialRampToValueAtTime(f,t+min(.13,life*.23))
  if(hold){
   for(let j=1;j<=24;j++){
    let u=.14+j*.036
    if(u<life)o.detune.linearRampToValueAtTime(4*sin(30*u)*clamp((u-.18)*3),t+u)
   }
  }
  g.setValueAtTime(0,t);g.linearRampToValueAtTime(v,t+attack)
  if(hold)g.linearRampToValueAtTime(v*.78,t+attack+hold)
  g.exponentialRampToValueAtTime(.00001,t+life)
  o.connect(amp);amp.connect(out);o.start(t);o.stop(t+life+.02)
 }
 function silk(t,f,v,pan=0){
  const out=outlet(pan)
  ;[1,.38,.105,.045,.014,.006].forEach((a,j)=>{
   partial(out,t+j*.0006,f*(j+1)*(1+j*j*.00014),v*a,.052+j*.004,2.85/(1+j*.48),.003)
  })
  partial(out,t,f*2.003,v*.12,.085,1.92)

 }
 function temple(t,f,v){
  const out=outlet(.08)
  ;[1,1.003,2.002,2.68,3.94,5.36].forEach((m,j)=>{
   partial(out,t,f*m,v*[.77,.14,.46,.046,.021,.008][j],.155, [4.6,3.1,2.7,1.9,1.1,.6][j])
  })

  partial(out,t,f*3.005,v*.13,.145,2.7)
 }
 function bamboo(t,f,v){
  const out=outlet(-.16)
  const breath=sound.createBufferSource(),filter=sound.createBiquadFilter(),amp=sound.createGain()
  breath.buffer=air;filter.type='bandpass';filter.frequency.value=f*2.4;filter.Q.value=1.1
  amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(v*.29,t+.22);amp.gain.linearRampToValueAtTime(v*.18,t+.38);amp.gain.exponentialRampToValueAtTime(.0001,t+.95)
  breath.connect(filter);filter.connect(amp);amp.connect(out);breath.start(t);breath.stop(t+1)
  partial(out,t,f,v,.255,1.74,-.009,.19)
  partial(out,t,f*2,v*.078,.205,1.28,-.008,.16)
  partial(out,t,f*3,v*.012,.17,.92,-.004,.12)
 }
 function ring(i=0,gain=.28,bell=false,delay=0,light=false){
  if(!onAir||document.hidden)return
  const t=sound.currentTime+delay,small=gain<.12
  if((small&&tour)||!delay&&t-ringAt<(small ? .28 : .36))return
  if(!delay)ringAt=t
  const v=min(.23,gain)*.52
  if(small){
   partial(bus,t,scale[mod(i,5)+2]*1.5,.044,.007,.32,.05)
   partial(bus,t,492,.017,.003,.083,.12);return
  }
  if(scene==='fan'){
   const k=mod(i-3,5)
   if(!bell)bamboo(t,scale[[3,5,7,5,3][k]],v*.79)
   else silk(t,scale[[3,2,0,2,3][k]],v*.56,.1)
  }else if(scene==='tower'){
   const n=mod(i,5)
   // 点灯以星盘同款木音起声，钟声稍后淡入。
   if(bell && light){
    partial(bus,t,scale[n+2]*1.5,.036,.007,.32,.05)
    partial(bus,t,492,.014,.003,.083,.12)
   }
   temple(t+.055,scale[[0,3,2,0,3][n]],v*.54)

  }else{
   const n=mod(i,5)
   silk(t,scale[n],v,-.14)
   if(tour&&n===0)silk(t+.31,scale[3],v*.27,.12)
  }
 }
 function fadeVoice(){
  if(!sound)return
  const t=sound.currentTime,g=master.gain
  g.cancelScheduledValues(t);g.setTargetAtTime((onAir && !document.hidden) ? .65 : 0,t,.018)
 }
 document.addEventListener('visibilitychange',fadeVoice)
 $('sound').onclick=()=>{
  if(!sound&&!initVoice())return
  onAir=!onAir
  if(onAir)sound.resume()
  fadeVoice()
  $('sound').setAttribute('aria-pressed',String(onAir))
  $('sound').setAttribute('aria-label',$('sound').title=onAir?'关闭音效':'开启音效')
  if(onAir){ringAt=-2;ring(0,.16)}
 }
 function measure(){
  // Draw in viewport CSS pixels. The canvas can be narrower than innerWidth
  // when a scrollbar is present, or rounded independently on each axis.
  const box=canvas.getBoundingClientRect()
  W=box.width;H=box.height;ratio=min(devicePixelRatio||1,1.65)
  if(!W||!H)return
  const width=max(1,round(W*ratio)),height=max(1,round(H*ratio))
  if(canvas.width!==width)canvas.width=width
  if(canvas.height!==height)canvas.height=height
  const sx=width/W,sy=height/H
  ctx.setTransform(sx,0,0,sy,-box.left*sx,-box.top*sy)
  ctx.lineCap='round';ctx.lineJoin='round'
  dirty=0
  syncGeometry()
 }
 function syncGeometry(){
  // Never keep positions measured during a reveal or a slide across frames.
  if(!view.svg)return
  if(scene==='star'){
   const p=svgPoint(view.svg,1050,1087)
   geo={...p,r:p.k*693,goal:center(view.primary),other:center(view.partner)}
  }else if(scene==='fan'){
   geo=svgPoint(view.svg,0,0)
  }else if(scene==='tower'){
   const mobile=matchMedia('(max-width:820px)').matches
   geo={...svgPoint(view.svg,0,0),mobile,detail:center(view.detail),mini:mobile?center(view.mini):null,story:center(view.story),cells:[],rows:[]}
   for(const e of view.lights)e.pos=svgPoint(e.el,0,0)
  }
 }


 // I. One mechanically linked ring. Counter-rotate figures and type about their own axes.
 let spin=0,target=0,from=0,dur=0,since=0,spinAt=0,prevTick=0,transit=0
 const pickAt=a=>mod(round(4.5-a/18),20)+1
 const pickTurn=n=>(5.5-n)*18,near=(a,b)=>a+mod(b-a+180,360)-180
 function mountStar(){
  const svg=$q('.wheel'),dial=$q('#celestial-dial'),faces=all('.orbitPerson',svg),ns=svg.namespaceURI
  const group=()=>document.createElementNS(ns,'g'),rotor=group()
  rotor.id='rosette'
  const central=$q('#central-illustration',dial)
  const spokes=[...dial.children].filter(el=>el.tagName==='path'||el.tagName==='g'&&el!==central)
  rotor.append(...spokes,...faces);svg.append(rotor)
  const upright=faces.map((el,i)=>{
   $q('title',el)?.remove()
   let faceGroup=group(),numGroup=group(),dot=$q('.chosen',el),number=$q('text',el)
   let x=+dot.getAttribute('cx'),y=+dot.getAttribute('cy'),nx=+number.getAttribute('x'),ny=+number.getAttribute('y')-10
   faceGroup.append(...all(':scope > circle,:scope > g',el))
   let zoom=group();zoom.append(...faceGroup.children);faceGroup.append(zoom)
   el.append(faceGroup,numGroup);numGroup.append(number)
   faceGroup.setAttribute('class','cameo')
   return {x,y,nx,ny,faceGroup,numGroup,el,zoom,dot}
  })
  view={svg,rotor,upright,seal:$q('.sealFace'),lastA:undefined,preview:0}
 }
 function rotate(a){
  if(view.lastA===a)return
  view.lastA=a;view.rotor.setAttribute('transform',`rotate(${a} 1050 1087)`)
  for(let {faceGroup,numGroup,x,y,nx,ny} of view.upright){
   faceGroup.setAttribute('transform',`rotate(${-a} ${x} ${y})`)
   numGroup.setAttribute('transform',`rotate(${-a} ${nx} ${ny})`)
  }
 }
 function showFace(n){
  if(!n){view.seal.classList.remove('peek');view.preview=0;return}
  if(view.preview===n)return
  view.preview=n
  let r=role(n)
  view.seal.innerHTML=face(n)+'<b>'+r.name+'</b><small>第 '+r.end+' 回　·　'+r.cat+'</small>'
  view.seal.classList.add('peek')
  animate($q('.face',view.seal),[{transform:'scale(.78)'},{transform:'scale(1)'}],245)
 }
 function selectStar(initial,prev,action){
  if(initial)mountStar()
  let n=state.n
  if(state.q.has('with'))showFace(0)
  if(initial||prev.n!==n||action==='spin'||action==='encore'||action==='demo'){
   noTip()
   const rel=action==='spin'
   if(initial)spin=pickTurn(n)+(quiet?0:216)
   from=spin;target=near(spin,pickTurn(n))
   if(initial&&!quiet)target=pickTurn(n)
   if(rel&&view.throwTo!=null)target=near(view.throwTo,pickTurn(n))
   dur=quiet?0:initial?1.6:rel?.55:min(1.22,.52+abs(from-target)*.0035)
   since=start;spinAt=since+dur;prevTick=pickAt(spin);transit=since+(initial?1.05:dur*.46)
   view.throwTo=null
   if(quiet)spin=target
   rotate(spin)
   if(!rel)showFace(0)
   if(!quiet&&!state.q.has('with')&&(rel||!initial)){
    showFace(n)
    view.hideAt=start+max(1.1,dur+.45)
   }
   block=clock()+dur+.08
   if(!initial)ring(n,.21)
  }
  view.primary=$q('#profile .identity .face, #profile .vs>div:first-child .face')
  view.partner=$q('#profile .vs>div+div .face')
  const identity=$q('.identity')
  if(identity&&(initial||prev.n!==n||action==='spin'||prev.q.has('with'))){
   let heading=$q('h1',identity)
   heading.innerHTML=[...role(n).name].map((v,i)=>'<span style="display:inline-block">'+v+'</span>').join('')
   all('span',heading).forEach((s,i)=>animate(s,[{opacity:0,transform:'translateY(15px) scale(1.23)'},{opacity:1,transform:'none'}],505,58*i))
   animate($q('.medallion'),[{opacity:.18,transform:'scale(.73)'},{opacity:1,transform:'scale(1.07)',offset:.7},{transform:'none'}],625)
   animate($q('.medallion svg'),[{transform:'rotate(-21deg)'},{transform:'rotate(3deg)',offset:.7},{transform:'none'}],625)
   reveal($q('.verdict'),2)
  }
  all('.vs>div,.rows>.row,.paired,.storyLink').forEach((el,i)=>reveal(el,i+1))
 }
 function starPoint(i){
  const {dot,x,y}=view.upright[i-1]
  return svgPoint(dot,x,y)
 }
 function paintStar(){
  let {x,y,k,r,goal,other}=geo
  if(y+r<0||y-r>H)return
  const t=T-since,dt=T-spinAt
  if(!drag){
   const u=dur?clamp(t/dur):1
   spin=u===1?target:mix(from,target,1-(1-u)**3*cos(u*2.93))
   if(view.preview&&T>view.hideAt&&u>.8)showFace(0)
   if(view.lastA!==spin)rotate(spin)
  }
  const tick=pickAt(spin),active=drag?.moved?tick:state.n,p=starPoint(active)
  if(prevTick!==tick){ring(tick,.095);prevTick=tick}
  const power=quiet?0:drag?.95:clamp(abs(target-spin)*.023)+.46*clamp(1-dt*2)
  const ref=quiet?0:T
  // The outside alidade: two independently moving graduated scales and gilded pivot.
  ctx.save();ctx.translate(x,y);ctx.scale(k,k)
  for(let h=0;h<2;h++){
   let dir=h===1?1:-1,offset=ref*dir*.065+spin*dir*.013
   for(let i=0;i<6;i++){
    let a=i*TAU/6+offset
    arc(0,0,696+h*17,a+.06,a+.99,h?.95:2,h?'#f8c676':'#ffa842',.48+power*.36)
    if(h===0){
     let v=a+.025
     glint(704*cos(v),704*sin(v),i%2?9:16,.9,v,'gold')
    }
   }
  }
  let size=quiet?0:.45+.35*sin(2*T)
  // Pointed lacquer-gold cursor, aligned with the portrait column.
  ctx.save();ctx.translate(694,0)
  for(let side of [-1,1]){
   ctx.save();ctx.scale(1,side)
   stroke([{x:26,y:0},{x:12,y:-52},{x:-8,y:-84},{x:-23,y:-98}],2.2,'#ffd282',.9)
   stroke([{x:8,y:-28},{x:-8,y:-66},{x:-25,y:-80}],1.6,'#ffe69f',.9)
   ctx.restore()
  }
  ctx.fillStyle='#ffc55c';ctx.globalAlpha=1;ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(14,-18);ctx.lineTo(46,0);ctx.lineTo(14,18);ctx.closePath();ctx.fill()
  ctx.fillStyle='#6a2809';ctx.save();ctx.translate(13,0);ctx.rotate(Math.PI*.25);ctx.fillRect(-9,-9,18,18);ctx.restore()
  glint(15,0,22+size*6,1);ctx.restore()
  for(let i=0;i<3;i++){
   let a=ref*(.22+i*.065)+i*2.09+spin*.021
   arc(0,0,465,a-.57,a,3,'#ffe685',.84)
   glint(cos(a)*465,sin(a)*465,15,.86,a)
  }
  ctx.restore()
  // A phosphor trail follows the detents as they pass the pointer.
  if(power>.02){
   for(let i=0;i<3;i++){
    const sign=i===2?-1:1
    const path=u=>{
     let a=(spin*.018+ref*1.86)*sign+i*2.12+u*sign*1.74
     let len=(i===2?453:695+sin(5*a)*15)*k
     return {x:x+len*cos(a),y:y+len*sin(a)}
    }
    stream(path,1,0,25*k,power*.93,i===1?'cyan':'gold',6)
   }
  }
  goldSeal(p.x,p.y,80*p.k,ref*.59,.96)
  if(!quiet&&!drag&&dt>=0&&dt<.84)wave(p.x,p.y,p.k*103,dt/.84)
  if(over?.kind==='star'&&over.n!==active&&over.n!==role(state.q.get('with'))?.i&&!drag&&T>block&&!tour){
   const pt=starPoint(over.n)
   goldSeal(pt.x,pt.y,80*pt.k,-ref,.94,'cyan')
  }
  if(other&&!drag?.moved){
   const mate=role(state.q.get('with')),b=starPoint(mate.i)
   const bend=t=>({x:p.x*(1-t)**2+x*2*t*(1-t)+b.x*t*t,y:p.y*(1-t)**2+y*2*t*(1-t)+b.y*t*t})
   goldSeal(b.x,b.y,80*b.k,-ref*.5,1,'cyan')
   let u=quiet?1:ease((T-start)/.71)
   stroke(Array.from({length:61},(_,i)=>bend(u*i/60)),1.8,'#ffe89a',.93)
   if(!quiet){let v=mod((T-start)*.6,1);stream(bend,v,max(0,v-.35),10,.78,'cyan',4)}
  }
  if(goal&&!drag&&goal.y>0&&goal.y<H){
   goldSeal(goal.x,goal.y,goal.w*.55,ref*.33,.55)
   if(other)goldSeal(other.x,other.y,other.w*.55,-ref*.33,.55,'cyan')
   const u=(T-transit)/.64
   if(!quiet&&u>0&&u<1.91){
    const arcPath=ribbon(starPoint(state.n),goal,-min(95,W*.07))
    if(u<1)stream(arcPath,smooth(u),smooth(max(0,u-.59)),22,envelope(u,1,.08),'gold',11)
    if(u>.83)wave(goal.x,goal.y,goal.w*.69,(u-.83)/1.08,.9)
   }
  }
 }


 // II. The fan and the wake share the same arc-length parameter.
 let phase=0,leg=0,flight=0,land=0,halt=false
 const fanArt=()=>{
  let ribs=''
  for(let i=0;i<10;i++){
   let x=-26+i*9.5,h=10+23*sin(Math.PI*(i+.6)/11)
   ribs+=`<path d="M${x-8} 0 Q${x+5} -3 ${x+11} ${-h} M${x-8} 0 Q${x+4} 6 ${x+12} ${h}" fill="none" stroke="#facc75" stroke-width="1.35"/>`
  }
  return `<defs>
   <linearGradient id="jade" x1="0" y1="0" x2="0.2" y2="1"><stop stop-color="#c2dc64"/><stop offset=".26" stop-color="#469359"/><stop offset=".53" stop-color="#006c57"/><stop offset=".88" stop-color="#104c3f"/><stop offset="1" stop-color="#62cfa6"/></linearGradient>
   <path id="banana" d="M-36 0 C-47 -14 -27 -24 -16 -23 Q0 -41 17 -33 Q32 -40 49 -27 Q64 -28 76 -16 L104 0 Q90 5 75 18 Q63 30 50 27 Q36 39 18 33 Q-1 39 -15 24 Q-43 20 -36 0Z"/>
   <clipPath id="leafCut"><use href="#banana"/></clipPath></defs>
   <g class="treasure" pointer-events="none">
   <path d="M-85 -3 L-19 -6V6L-85 3Z" stroke="#ffda80" stroke-width="3" fill="#852814"/>
   <circle cx="-87" cy="0" r="6" fill="#dc572c" stroke="#ffdc84" stroke-width="3"/>
   <use href="#banana" fill="url(#jade)" stroke="#593f11" stroke-width="6"/>
   <use href="#banana" fill="none" stroke="#ffe384" stroke-width="3.5"/>
   <g clip-path="url(#leafCut)">${ribs}</g>
   <path d="M-49 0 Q6 -4 98 0 Q16 2 -49 4Z" fill="#fdd26f"/>
   <path d="M-53 0 Q-38 -21 -24 -12 T-16 -3 Q-22 -1 -23 -8 M-53 0 Q-38 21 -24 12 T-16 3 Q-22 1 -23 8" fill="none" stroke="#ffd56c" stroke-width="4"/>
   <path d="M-58 -8 L-44 -4 L-37 -11 L-27 0 L-37 11 L-44 4 L-58 8Z" stroke="#ffdd80" stroke-width="2.5" fill="#ac5619"/>
   <circle cx="-37" cy="0" r="4.8" fill="#e3ff91"/></g>`
 }
 function mountFan(){
  const svg=$q('.wind'),tracks=all('[data-wind]',svg)
  let groups=tracks.map(el=>{
   let l=el.getTotalLength(),pts=[]
   for(let j=0;j<=140;j++){let pt=el.getPointAtLength(l*j/140);pts.push({x:pt.x,y:pt.y})}
   return pts
  })
  let content='<g class="weather" pointer-events="none"><defs><radialGradient id="rain" cx=".49" cy=".35" r=".6"><stop stop-color="#075461" stop-opacity=".87"/><stop offset=".51" stop-color="#104350" stop-opacity=".5"/><stop offset="1" stop-color="#083247" stop-opacity="0"/></radialGradient></defs><rect x="310" y="120" width="702" height="311" fill="url(#rain)"/></g>'
  svg.children[1].insertAdjacentHTML('afterend',content)
  $q('.windpick').insertAdjacentHTML('beforebegin',ART.tracks.map(d=>`<path class="river" fill="none" d="${d}" stroke="transparent" stroke-width="84"/>`).join(''))
  svg.insertAdjacentHTML('beforeend',fanArt())
  all('.windpick',svg).forEach(el=>el.setAttribute('aria-label',el.getAttribute('aria-label')+'，点击重演'))
  view={svg,groups,stops:all('.windpick circle:first-child',svg),leaf:$q('.treasure'),mist:$q('.weather'),previous:-1}
 }
 function windStop(n){
  const node=view.stops[n]
  return svgPoint(node,node.cx.baseVal.value,node.cy.baseVal.value)
 }
 function fanPos(z){
  z=clamp(z,0,5)
  let j=min(4,floor(z)),u=(z-j)*140,i=min(139,floor(u)),a=view.groups[j][i],b=view.groups[j][i+1]
  return {x:mix(a.x,b.x,u-i),y:mix(a.y,b.y,u-i)}
 }
 function fanXY(z){
  let p=fanPos(z)
  return {x:geo.x+p.x*geo.k,y:geo.y+p.y*geo.k}
 }
 function onFan(initial,prev,action){
  if(initial)mountFan()
  view.dyn=$q('.steps .current')
  if(action!=='scrub'){
   leg=state.n-1;phase=quiet?state.n:leg;flight=start+(initial?.19:0);land=flight+(quiet?0:tour?1.19:1.39)
   halt=quiet
   view.landed=quiet
   ring(leg+3,.18);breathe(state.n)
  }
  if(initial||prev.n!==state.n||action!=='scrub'){
   all('.pass b').forEach((el,i)=>reveal(el,i*3,i?25:-25));reveal($q('.fanRead>p'),2)
   animate($q('.pass span'),[{transform:'scaleX(.3)',opacity:.1},{transform:'scaleX(1)',opacity:1}],470)
   animate(view.dyn,[{boxShadow:'inset 145px 0 #d68c3844'},{boxShadow:'inset 3px 0 #ecc181'}],720)
  }
 }
 function drawWind(){
  const {x,y,k}=geo
  if(y+1170*k<0||y+120*k>H)return
  let r=quiet?0:T
  if(!halt){
   let u=clamp((T-flight)/(land-flight))
   phase=leg+mix(smooth(u),u,.4)
   if(phase>=leg+1&&!view.landed){view.landed=true;ring(leg+5,.23,true)}
  }
  const u=clamp(phase-(state.n-1)),cool=smooth((phase-4.02)/.94)
  if(view.previous!==phase){
   seekPosition(phase);view.dyn.style.setProperty('--done',100*u+'%')
   view.mist.style.opacity=cool
   view.previous=phase
  }
  const a=fanPos(phase),b=fanPos(phase+.012),c=fanPos(phase-.012),lift=sin(u*Math.PI)
  let dir=atan2(b.y-c.y,b.x-c.x)*180/Math.PI
  let mark=windStop(state.n)
  const pick=phase<state.n-.04?phase:state.n
  let head=fanXY(pick)
  let move=abs(lift),side=state.n===1?-1:1
  let settled=1-smooth(move*2.4),fixed=state.n===1?-38:state.n===4?34:-37
  let angle=dir+mod(fixed-dir+540,360)*settled-180*settled+sin(u*TAU*1.42)*lift*17
  let size=.38+move*.68+sin(r*3.1)*.015
  let tx=a.x+(state.n===1||state.n===2?-1:1)*48*settled,ty=a.y-45*settled-sin(r*3)*3
  view.leaf.setAttribute('transform',`translate(${tx} ${ty}) rotate(${angle}) scale(${size})`)
  // A slow current of sparks moves through the full succession, behind the active bell.
  if(!quiet){
   ctx.save();ctx.translate(x,y);ctx.scale(k,k)
   for(let i=0;i<104;i++){
    const v=mod(r*(.18+.43*noise(i))+noise(i*5),1),x0=340+noise(i+20)*545,y0=260+86*cos(x0*.012)
    let x1=x0+v*77+sin(i+r*3)*9,y1=max(121,y0-154*v)
    if(y1<126)continue
    let alpha=(1-cool)*sin(Math.PI*v)*.88
    ctx.globalAlpha=alpha;ctx.fillStyle=i%3?'#ffb340':'#f96224';ctx.fillRect(x1,y1,i%2?3:2,i%2?4:6)
    if(i%3===0)light(x1,y1,15,'fire',alpha)
   }
   for(let i=0;i<6;i++){
    light(480+i*60,226+33*sin(i*4),103,'fire',(.23+sin(i+r*3)*.12)*(1-cool))
   }
   if(cool>.02){
    for(let i=0;i<17;i++){
     let z=mod(i*.129+T*.61,1)
     const gust=t=>({x:232+827*t,y:170+10*i+47*sin(i*.119+t*6+r)})
     stroke(Array.from({length:31},(_,j)=>gust(z*.79+j*.0065)),i%2?2:1,'#b5fcf4',cool*sin(z*Math.PI)*.64)
    }
   }
   ctx.restore()
   for(let i=0;i<89;i++){
    let t=mod(noise(i)*5+r*(.12+.19*noise(100+i)),5),p=fanXY(t)
    let ds=sin(i*3.8+r*2.7)*k*(8+noise(1+i)*30)
    if(abs(t-round(t))<.16)continue
    ctx.globalAlpha=.72;ctx.fillStyle=i%3?'#b7ffe8':'#ffbd58'
    ctx.fillRect(p.x+ds*.28,p.y+ds,2,1.5)
    if(i%13===1)glint(p.x,p.y+ds,6,.84,0,'cyan')
   }
  }
  // Play the transfer along its source-defined path; never interpolate across the diagram.
  const track=z=>fanXY(state.n-1+z)
  if(!quiet&&move>.02){
   let tail=max(0,u-.115*move)
   stream(track,tail,max(0,u-.82),54*k,.92,'cyan',10)
   stream(track,tail,max(0,u-.58),24*k,.72,'gold',6)
   light(head.x,head.y,115*k,'cyan',.19*move)
   glint(x+(tx-48*cos(angle*Math.PI/180))*k,y+(ty-48*sin(angle*Math.PI/180))*k,22*k,.87,r)
  }
  if(!quiet&&u>.99&&!halt){
   let m=mod((r-land)*.48,1)
   stream(track,m,max(0,m-.38),17*k,.84*sin(Math.PI*m),'cyan',4)
  }
  let source=windStop(state.n-1)
  if(over?.n!==state.n-1)goldSeal(source.x,source.y,source.k*62,r*.48,.46*(1-u)+.12,'cyan')
  goldSeal(mark.x,mark.y,mark.k*66,-r*.71,.74+.26*u)
  if(!quiet&&!halt&&T-land<1)wave(mark.x,mark.y,k*102,(T-land)/.95,1,state.n===5?'cyan':'gold')
  if(!quiet&&state.n===5&&!halt){
   let t=T-flight
   for(let j=0;j<3;j++){
    let v=clamp((t-.13*j)/1.42)
    if(v<=0||v>=1)continue
    const sweep=z=>({x:x+(280+z*671)*k,y:y+(343-z*177+j*35-66*sin(Math.PI*2*z))*k})
    stream(sweep,v,max(0,v-.61),52*k,sin(v*Math.PI)*.82,'cyan',8)
   }
  }
  if(over?.kind==='fan'&&!drag&&over.n!==state.n){
   let z=over.n
   const point=windStop(z);goldSeal(point.x,point.y,point.k*68,r*.8,.87,'cyan')
  }
 }


 // III. Each lamp keeps the actual event id, including chapters with two events.
 const floorOf=ch=>floor((ch-1)/10),activeEvent=()=>events.find(e=>e.key===$q('.ev.current')?.dataset.ev)
 function mountTower(){
  const svg=$q('.towerGraphic'),floors=all('.floor',svg)
  const lights=all('.lantern',svg).map((el,i)=>{
   const item=events.find(e=>e.key===el.dataset.event),idx=floorOf(item.ch)
   $q('title',el)?.remove()
   const dx=el.transform.baseVal.getItem(0).matrix.e
   el.style.setProperty('--lit',(.84+noise(i)*.14).toFixed(3))
   el.style.transformOrigin=`${dx}px -22px`
   return {el,item,idx,dx}
  })
  view={svg,floors,lights,idx:-1,cells:[],preview:-1,sky:svg.firstElementChild,
   levels:floors.map(el=>$q('g[data-layer][transform]',el))}
  floors.forEach((el,i)=>{
   el.style.setProperty('--row',(304+93*i-130)+'px')
   animate(el,[{opacity:0,transform:'translateY(92px) scale(.74)'},{opacity:1,transform:'translateY(-4px) scale(1.015)',offset:.72},{transform:'none'}],690,78*(9-i)+55)
  })
  lights.forEach(({el,idx},i)=>{
   animate(el,[{opacity:.02},{opacity:.22,offset:.25},{opacity:1}],530,310+(9-idx)*78+i%4*36)
  })
  animate(svg.firstElementChild,[{opacity:.1,transform:'translateY(59px)'},{opacity:1,transform:'none'}],1520)
 }
 function towerSelect(initial,prev,action){
  if(initial)mountTower()
  const n=state.n,idx=floorOf(n),ev=activeEvent(),lv=state.q.get('layer')==='1',cellMode=state.q.get('m')||'e'
  const readings=counts.slice(idx*10,idx*10+10),lc=readings.flatMap(c=>c.e).length
  view.idx=idx;view.key=ev?.key;view.layer=lv;view.ev=ev;view.mode=cellMode
  view.cells=all('.cellGrid a')
  view.preview=-1
  if(!initial)clearTower()
  $q('.mobileLore').innerHTML='<span class="volume">卷叁</span><h2>百回浮屠</h2><p>十回一层 · 一灯一件</p><strong>'+(lv?(idx*10+1)+'—'+(idx+1)*10+' 回':'第 '+n+' 回')+'</strong><b>'+(lv?lc+' 盏灯':ev?.title||'本回无选例')+'</b><div class="people">'+(ev?ev.people.map(i=>face(i)).join(''):'')+'</div><button class="soft" id="readBelow">查看详情 '+ic('right')+'</button>'
  if(initial||view.oldMode!==cellMode){
   view.cells.forEach((el,i)=>{
    const lit=el.matches('.lit,.extra')
    if(!lit&&!initial)return
    const delay=initial?(lit?620+(9-floor(i/10))*74+i%10*13:15*floor(i/10)+i%10*18):i%10*24+floor(i/10)*20
    animate(el,lit?[{opacity:.34,transform:'scale(.83)'},{opacity:1,transform:'scale(1.12)',boxShadow:'0 0 18px #f8bd70aa',background:'#996021',offset:.36},{transform:'none'}]:[{opacity:.1},{opacity:1}],lit?660:380,delay)
   })
  }
  view.oldMode=cellMode
  view.detail=$q('.ev.current i');view.story=$q('#readout h1');view.mini=$q('.mobileLore strong')
  const chosen=view.lights.findIndex(z=>z.item===ev)
  view.at=chosen>=0?chosen:events.findIndex(e=>e.ch>=n)
  if(view.at<0)view.at=events.length-1
  seekPosition(view.at+1,chosen<0?'—':null)
  if(!initial){
   ring((idx+1)%9,.22,true,0,chosen>=0)
   if(ev)animate(view.lights[chosen].el,[{rotate:'-16deg'},{rotate:'12deg',offset:.29},{rotate:'-5deg',offset:.62},{rotate:'0deg'}],910,10,'ease-in-out')
  }
  all('#readout h1,#readout .ev,#readout .person,#readout .aside,#readout .row').slice(0,7).forEach((el,i)=>reveal(el,i,12))
  if(!quiet&&!initial)animate(view.cells[n-1],[{transform:'scale(.84)'},{transform:'scale(1.13)',offset:.4},{transform:'scale(1)'}],515)
 }
 function clearTower(){
  view.svg.classList.remove('scanning')
  view.floors.forEach(el=>el.classList.remove('preview'))
  for(let el of view.cells)el.classList.remove('traced','rowTrace')
  view.preview=-1
 }
 function highlight(ch,which,layer=false){
  const f=floorOf(ch),evt=events.find(e=>e.key===which),ars=events.filter(e=>e.ch===ch)
  if(view.preview===ch&&view.hoverKey===which&&view.hl===layer)return
  clearTower()
  view.hl=layer;view.preview=ch;view.hoverKey=which;view.svg.classList.add('scanning');view.floors[f].classList.add('preview')
  view.cells.slice(f*10,f*10+10).forEach(el=>{
   if(layer)el.classList.add('rowTrace')
   if(layer?counts[+el.dataset.cell-1].e.length:+el.dataset.cell===ch)el.classList.add('traced')
  })
  const x=over.x,y=over.y
  if(layer)tooltip(x,y,`第 ${f*10+1}—${f*10+10} 回`,events.filter(e=>floorOf(e.ch)===f).length+' 盏灯 · 松开或点按查看')
  else{
   let names=evt?[evt.title]:ars.map(e=>e.title)
   if(!names.length)names=counts[ch-1].a.slice(0,2).map(a=>a.title)
   tooltip(x,y,`第 ${ch} 回`,names.join(' · ')||'无入塔选例')
  }
 }
 function towerPos(ix){
  return geo.rows[ix]??=svgPoint(view.levels[ix],0,0)
 }
 function gridPos(ch){
  return geo.cells[ch-1]??=center(view.cells[ch-1])
 }
 function towerRay(e,alpha,frac,tint='gold',offset=0){
  const a=e.pos,mobile=geo.mobile
  if(mobile&&(view.layer?view.idx!==e.idx:view.key!==e.item.key))return
  let to=mobile?geo.mini:gridPos(e.item.ch)
  if(!to||to.y<0||to.y>H||abs(a.y-to.y)>H*.78)return
  const ex=to.x-to.w*.5,ey=to.y
  const bend=-18+offset
  let at=t=>({x:mix(a.x,ex,t),y:mix(a.y,ey,smooth(t))+bend*sin(Math.PI*t)})
  let line=Array.from({length:34},(_,i)=>at(i/33))
  stroke(line,1.14,tint==='gold'?'#ffd883':'#7fead6',alpha*.77)
  if(!quiet&&frac>0&&frac<1)stream(at,frac,max(0,frac-.54),9,alpha*sin(frac*Math.PI)**.43,tint,5)
 }
 // Tapered strokes built from a pair of offset curves, with separate hairlines along the outer edge.
 function brush(path,width,hue,a){
  if(a<.01)return
  const L=[],R=[],steps=45
  for(let j=0;j<=steps;j++){
   const u=j/steps,v=path(u),v2=path(u+.001),dx=v2.x-v.x,dy=v2.y-v.y
   const z=width*pow(sin(Math.PI*u),1.18)*(.32+.93*u)/max(.00001,hypot(dx,dy))
   L.push({x:v.x+dy*z,y:v.y-dx*z});R.push({x:v.x-dy*z,y:v.y+dx*z})
  }
  ctx.globalAlpha=a*.46;ctx.fillStyle=hue;ctx.beginPath()
  const loop=L.concat([...R].reverse())
  for(let p of loop)ctx.lineTo(p.x,p.y)
  ctx.closePath();ctx.fill()
  stroke(L,.92,'#fff4c3',a);stroke(R,.64,hue,a)
 }
 function astrolabe(){
  if(quiet)return
  const {x,y,k}=geo
  const time=T-birth,rt=T-since
  const show=view.preview
  const a=show?(drag?1:smooth(rt/.15)*smooth((view.hideAt+.17-T)/.35)):0
  const b=envelope(time,1.57,.16)
  if(!a&&!b)return
  ctx.save();ctx.translate(x,y);ctx.scale(k,k)
  const rx=show?414:210+235*ease(time/1.3)
  ctx.rotate(!show?1.3*ease(time/1.5):T*.19)
  let amount=max(b,a)
  arc(0,0,rx,0,TAU,1.4,'#ffdf82',amount)
  arc(0,0,rx-23,0,TAU,1.6,'#ffbe5c',amount)
  for(let i=0;i<120;i++){
   let d=rx-(i%5?11:22)
   ctx.rotate(TAU/120)
   ctx.beginPath();ctx.moveTo(0,-d);ctx.lineTo(0,-rx)
   ctx.strokeStyle='#ffcc73';ctx.globalAlpha=amount*(i%5?.59:.95);ctx.lineWidth=i%5?1.1:2.4;ctx.stroke()
   if(i%10===0){
    let r=rx+18
    stroke([{x:-27,y:-rx},{x:0,y:-r},{x:27,y:-rx}],1.7,'#ffb43d',.8*amount)
    glint(0,-r,13,amount)
   }
  }
  for(let sign of [-1,1]){
   let hue=sign>0?'#efa73c':'#1eccc9'
   for(let i=0;i<3;i++){
    const blade=u=>{
     const v=T*sign*2+i*2.094+u*1.46,r=(sign>0?rx*.78:rx*1.12)+sign*54*sin(u*2.4)-26
     return {x:cos(v)*r,y:sin(v)*r}
    }
    if(show){ctx.save();ctx.rotate(-T*.19);ctx.beginPath();ctx.rect(-512,-510,1024,643);ctx.clip();ctx.rotate(T*.19)}
    brush(blade,11,hue,amount*.82)
    if(show)ctx.restore()
   }
  }
  if(show){
   const badge=center(view.seal.querySelector('.face'))
   ctx.rotate(-T*.19)
   goldSeal((badge.x-x)/k,(badge.y-y)/k,badge.w*.532/k,T*.79,a*.74)
  }
  ctx.restore()
 }
 function gale(){
  if(quiet)return
  const {k,x,y}=geo
  const u=clamp(phase-state.n+1)
  const power=state.n===5?clamp(1-(T-land)*.87):sin(u*Math.PI)
  if(power<.01||halt)return
  ctx.save();ctx.translate(x,y);ctx.scale(k,k)
  // Three lengths of fan wind coil from the painted leaf toward the ridge.
  for(let j=0;j<5;j++){
   let t=clamp(u*1.47-j*.084)
   if(t<=0)continue
   const end=state.n===5?1:.78
   const plume=q=>{
    let z=(q*t*.66+t*.34)*end
    let a=-1.06+z*6.3+j*.093,r=(1-z)*245
    return {x:595+341*z+sin(a)*r*.63,y:305-106*z+j*14+sin(z*TAU-1.2)*r*.27}
   }
   const strand=j%2===0?'#80ffe9':'#ffdc84'
   brush(plume,(state.n===5?16:7)*(1-.11*j),strand,power*(.75-j*.045))
   const head=plume(1);glint(head.x,head.y,18,power*.86,.68,j%2?'gold':'cyan')
  }
  if(state.n===5){
   const head=345+u*650
   for(let i=0;i<96;i++){
    const v=mod(T*1.37+noise(i),1)
    const px=head+32*noise(i)-v*174,py=329-noise(i+93)*121-78*v
    if(py<134)continue
    ctx.globalAlpha=power*sin(v*Math.PI);ctx.fillStyle='#99f4ff';ctx.fillRect(px,py,3+5*v,1.85)
   }
  }
  ctx.restore()
 }
 // A bamboo-framed, silk sky lantern. Different sizes have different ascent velocities and wind drag.
 function silkLamp(x,y,s,phase,alpha){
  if(s<=0||alpha<.02)return
  ctx.save();ctx.translate(x,y);ctx.rotate(.18*sin(phase*1.8));ctx.scale(s,s)
  light(0,1,49,'fire',.4*alpha)
  ctx.globalAlpha=alpha
  let g=ctx.createLinearGradient(0,-16,0,18)
  g.addColorStop(0,'#ad2a16');g.addColorStop(.47,'#f76122');g.addColorStop(.88,'#ffd15e');g.addColorStop(1,'#fff9a5')
  ctx.fillStyle=g;ctx.strokeStyle='#ffda7d';ctx.lineWidth=1.1
  ctx.beginPath();ctx.moveTo(-8,13);ctx.quadraticCurveTo(-16,-7,-10,-14);ctx.quadraticCurveTo(0,-19,10,-14);ctx.quadraticCurveTo(16,-7,8,13);ctx.closePath();ctx.fill();ctx.stroke()
  for(let j of [-1,1]){
   ctx.beginPath();ctx.moveTo(j*5,13);ctx.quadraticCurveTo(j*8,-2,j*5,-15);ctx.stroke()
  }
  stroke([{x:-8,y:13},{x:0,y:18},{x:8,y:13}],1,'#fdae4f',alpha)
  stroke([{x:0,y:18},{x:2*sin(phase),y:24},{x:4*sin(phase+.6),y:31}],1.6,'#ef5d20',alpha)
  light(0,8,21,'gold',.87*alpha);ctx.restore()
 }
 function festival(){
  if(quiet)return
  const k=geo.k,age=T-birth
  if(geo.y+1200*k<0)return
  const left=geo.x+205*k
  const opening=age<3.6
  // Silk lanterns only in the margins so that they cannot be mistaken for recorded events.
  for(let i=0;i<15;i++){
   const u=mod(T*(.047+.064*noise(i+3))+noise(i+11),1),side=(i%2?1:-1)
   const dist=(166+29*sin(Math.PI*u)+noise(i+26)*37)*k
   const x=left+side*dist+9*sin(i+u*9),y=geo.y+(1145-1000*u)*k
   const life=.6*sin(Math.PI*u)
   if(abs(x-left)>218*k||side<0)silkLamp(x,y,k*(.37+.53*noise(i)),i+T*1.34,life)
  }
  if(opening){
   for(let i=0;i<16;i++){
    let d=noise(41+i),u=clamp((age-i*.061)/2.29)
    if(!u||u>=1)continue
    let s=.5+.88*d,side=i%2?-1:1
    let x=left+side*k*(154+noise(i+3)*103+sin(i*2+u*6)*32),y=geo.y+(1226-u*1132)*k
    silkLamp(x,y,k*s,T*1.8+i,sin(Math.PI*u)*.9)
   }
  }
  const sel=clamp((T-start)/1.42)
  if(sel<1&&age>1.56){
   const pos=towerPos(view.idx)
   for(let j=0;j<3;j++){
    let at=t=>{
     let m=t*3.9+6*sel+j*TAU/3,l=105+69*sel
     return {x:pos.x+l*k*cos(m),y:pos.y+k*(l*.24*sin(m)+42-85*sel)}
    }
    brush(at,5*k,j===1?'#77f9ef':'#ffbb63',sin(sel*Math.PI)*.86)
   }
  }
 }
 function drawTower(){
  let {x,y,k,detail}=geo,now=quiet?0:T,age=quiet?10:T-birth
  if(y+1200*k<0||y+130*k>H)return
  const currently=view.preview>0,sel=currently?view.preview:state.n,f=floorOf(sel),layer=currently?view.hl:view.layer,key=currently?view.hoverKey:view.key
  const t=quiet?10:T-(currently?lastHover:start),p=towerPos(f)
  const mobile=geo.mobile,gather=age<2.65
  // The red sun, rings of the finial and drifting sparks.
  ctx.save();ctx.translate(x,y);ctx.scale(k,k)
  // Locate the disc in the painted 887×1774 sky, including its entrance translation.
  const sun=svgPoint(view.sky,438.5,312.5),sunX=(sun.x-x)/k,sunY=(sun.y-y)/k
  for(let j=0;j<2;j++){
   const rad=(309+j*12)*sun.k/k
   for(let i=0;i<4;i++){
    let a=now*(j?-.082:.065)+i*1.571
    arc(sunX,sunY,rad,a,a+1.25,1.1,'#f59d50',.56)
    if(j)glint(sunX+rad*cos(a),sunY+rad*sin(a),10,.84,a)
   }
  }
  glint(205,173,21+6*sin(now*2),.91,0)
  for(let j=0;j<48;j++){
   let u=mod(noise(j+42)+now*(.04+noise(j+2)*.028),1),a=sin(j*4+u*11),d=205+(j%2?-1:1)*(126+57*noise(j)+a*17),b=1162-u*960
   let alpha=sin(Math.PI*u)*.9
   ctx.fillStyle='#ffc478';ctx.globalAlpha=alpha;ctx.fillRect(d,b,2.8,3.7)
   light(d,b,10,'gold',alpha*.64)
  }
  ctx.restore()
  if(gather){
   for(let j=0;j<2;j++){
    const v=clamp((age-.13*j)/1.57)
    let at=u=>({x:x+k*(205+(196-86*u)*cos(u*15.1+j*Math.PI)),y:y+k*(1187-1008*u+27*sin(u*15.1+j*Math.PI))})
    stream(at,v,max(0,v-.28),12,sin(v*Math.PI)**.5,j===0?'gold':'cyan',7)
   }
   wave(x+k*205,y+k*173,145*k,(age-1.43)/1.19,.98)
  }
  // Radiate each real lantern into the matching cell. Doublets trace two independent paths.
  for(let i=0;i<view.lights.length;i++){
   const e=view.lights[i],a=e.pos,ch=e.item.ch
   const lit=layer?f===e.idx:ch===sel&&(!key||key===e.item.key)
   const flicker=.81+.19*sin(now*3.8+i*11)
   let u=age-(.34+(9-e.idx)*.078+i%4*.036)
   if(u<0)continue
   light(a.x,a.y,(lit?42:24)*a.k,'fire',flicker*(lit?.97:.38))
   if(lit){
    goldSeal(a.x,a.y,12.8*a.k,now*.85,.95)
    glint(a.x,a.y,a.k*(9+flicker*4),.85)
    if(t<.96)wave(a.x,a.y,a.k*46,t/.95,.88)
    if(!gather||currently||view.mode==='a'){
     let v=mod(t/(t<1?1:2.6),1)
     towerRay(e,layer?.47:currently?.92:t<1?.8:.49,v,currently?'cyan':'gold',e.dx*.35)
    }
   }
   if(gather&&u<1.4&&(!mobile||lit)&&!currently&&view.mode!=='a'){
    const alpha=.79*sin(Math.PI*u/1.4)
    towerRay(e,.59*alpha,clamp(u/.96),i%2?'gold':'cyan',e.dx*.44)
    wave(a.x,a.y,a.k*31,u/.8,.49)
   }
  }
  if(!layer&&!mobile){
   let cell=gridPos(sel)
   if(cell&&cell.y>0&&cell.y<H){
    light(cell.x,cell.y,cell.w*.94,currently?'cyan':'gold',.44)
    const angle=now*2,w=(cell.w-1)/2,h=(cell.h-1)/2
    glint(cell.x+w*clamp(cos(angle)*1.48,-1,1),cell.y+h*clamp(sin(angle)*1.48,-1,1),9,.92)
    if(t<.96)wave(cell.x,cell.y,w*1.48,t/.96,.91)
    let dest=detail||geo.story
    if(dest&&!currently&&matchMedia('(min-width:991px)').matches&&t>.18&&t<1.21){
     let u=clamp((t-.18)/1.03)
     stream(ribbon(cell,dest,-30),smooth(u),smooth(u-.44),15,sin(u*Math.PI)*.95,'gold',7)
    }
   }
  }
  if(t<1.2&&!quiet){
   const origin=floorOf(view.prevChapter||state.n)
   const line=z=>({x:x+k*(205+135*cos(z*TAU*1.12)),y:mix(towerPos(origin).y,p.y,z)-sin(z*TAU*1.12)*13})
   let u=clamp(t/.83)
   if(!currently&&f!==origin)stream(line,u,max(0,u-.38),14,sin(Math.PI*u)*.84)
   light(p.x,p.y,140*k,'gold',.32*(1-t/1.2))
  }
 }


 function breathe(n){
  if(!onAir||quiet||document.hidden||sound.currentTime-windAt<.4)return
  const t=windAt=sound.currentTime,d=n===5?2.04:1.21
  const src=sound.createBufferSource(),f=sound.createBiquadFilter(),a=sound.createGain()
  src.buffer=air;f.type='bandpass';f.Q.value=1.28
  f.frequency.setValueAtTime(210,t);f.frequency.exponentialRampToValueAtTime(n===5?550:420,t+d*.39);f.frequency.exponentialRampToValueAtTime(145,t+d)
  a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(.115,t+d*.38);a.gain.exponentialRampToValueAtTime(.0001,t+d)
  const p=outlet(0)
  if(p.pan){p.pan.setValueAtTime(clamp(ART.pos[n-1][0]/700-.8,-.6,.6),t);p.pan.linearRampToValueAtTime(clamp(ART.pos[n][0]/700-.8,-.6,.6),t+d)}
  src.connect(f);f.connect(a);a.connect(p);src.start(t);src.stop(t+d+.01)
 }
 const playLabel={star:'巡星',fan:'五次连播',tower:'巡灯'}
 function track(v){
  const isFan=v==='fan'
  return `<div class="shuttle"><button class="auto" data-play><u></u><span>${playLabel[v]}</span></button><div class="rail"><input aria-label="${isFan?'拖动真扇':'选择塔灯'}" title="${isFan?'拖动进度，沿风带运扇':'拖动选灯，逐件看选例'}" type="range" min="${isFan?0:1}" max="${isFan?5:26}" step="${isFan?.001:1}" value="1"></div><small></small></div>`
 }
 function seekPosition(pos,empty){
  const fanMode=scene==='fan',n=fanMode?max(1,Math.ceil(pos)):round(pos),end=fanMode?5:26
  const bar=$q('.shuttle input')
  if(!bar)return
  bar.value=pos
  bar.style.setProperty('--fill',100*(fanMode?pos/end:(pos-1)/(end-1))+'%')
  bar.setAttribute('aria-valuetext',fanMode?'第 '+n+' 次交接':empty?'本回无塔灯':events[n-1].title)
  $q('.shuttle small').textContent=(empty||num(n))+' / '+num(end)
 }
 function controls(){
  let el=$q('[data-play]')
  if(el){
   const playing=!!auto||!!tour
   el.classList.toggle('playing',playing)
   el.setAttribute('aria-pressed',String(playing))
   $q('span',el).textContent=playing?(tour?'退出':'暂停'):auto?.label||playLabel[scene]
   el.title=playing?'停止演示':scene==='star'?'依次查看人物，拖动或点按随时接管':scene==='fan'?'播放五次交接，可随时拖动进度':'从当前塔灯开始，逐件查看'
  }
  seekAll.classList.toggle('playing',!!tour)
  $q('b',seekAll).textContent=tour?'退出连演':'三卷连演'
  seekAll.setAttribute('aria-label',tour?'退出连演':'三卷连演')
  if(!tour)$q('i',$('reel')).style.transform='scaleX(0)'
 }
 function jumpTo(hash,why='demo'){
  pending=why
  if(location.hash!==hash)history.replaceState(null,'',hash)
  render()
 }
 const evURL=i=>chapter(events[i].ch,events[i].key)+'&m='+(state.q.get('m')||'e')
 function scrub(z){
  z=clamp(z,0,5);halt=true;phase=z
  let n=max(1,Math.ceil(z))
  if(n!==state.n){jumpTo('#fan/'+n,'scrub');ring(n+3,.14)}
  seekPosition(z);wake()
 }
 function selectLamp(i){
  if(activeEvent()!==events[i])jumpTo(evURL(i),'scrub')
 }
 function enter(switched,prev,action){
  start=T=clock()
  if(!['demo','scrub','spin','encore'].includes(action))stop()
  if(!switched&&over)clearOver()
  noTip();over=null;dirty=1
  if(switched){
   drag=null;view={};birth=T;scene=state.v
   if(!tour)cut=null
   if(!cut)wipe.style.display='none'
   if(!tour&&prev&&onAir&&!document.hidden&&sound.currentTime-ringAt>.5)temple(sound.currentTime,110,.043)
  }
  if(scene==='star')selectStar(switched,prev,action)
  else if(scene==='fan')onFan(switched,prev,action)
  else if(scene==='tower'){
   towerSelect(switched,prev,action);view.prevChapter=prev?.v==='tower'?prev.n:state.n
  }else {
   reveal($q('.studyLayout article'))
   reveal($q('.chartArt'),1,-18)
  }
  if(switched){
   reveal($q('.eyebrow'),0,-18)
   if(scene==='fan')reveal($q('.fanRead h1'),1)
   if(scene==='tower')reveal($q('.chapterGrid h1'),1)
  }
  controls();measure();wake()
 }
 function stop(){
  if(!tour&&!auto&&!cut)return
  if(auto&&scene==='fan'&&!halt&&phase<state.n)halt=true
  tour=null;auto=null;cut=null
  wipe.style.display='none'
  controls();wake()
 }
 function play(){
  if(tour||auto){stop();return}
  noTip();clearOver()
  let now=clock()
  if(scene==='star'){
   const cat=+state.q.get('cat'),list=roles.filter(r=>!cat||r.cat===cats[cat])
   let i=(list.findIndex(z=>z.i===state.n)+1)%list.length
   auto={at:now,i,cat,list,left:list.length}
  }else if(scene==='fan'){
   if(halt&&phase<state.n&&!quiet){
    flight=now-(phase+1-state.n)*1.39;land=flight+1.39
    halt=false;view.landed=false
    auto={at:land+.82,i:state.n+1}
   }else auto={at:now,i:1}
  }else auto={at:now,i:view.at,left:26}
  controls();wake()
 }
 function advance(){
  if(!auto||T<auto.at)return
  const a=auto
  if(scene==='star'){
   if(!a.left){stop();return}
   let r=a.list[a.i]
   a.i=(a.i+1)%a.list.length;a.left--;a.at=T+1.86
   jumpTo(rolelink(r)+(a.cat?'?cat='+a.cat:''))
  }else if(scene==='fan'){
   if(a.i>5){stop();return}
   jumpTo('#fan/'+a.i++)
   a.at=land+.89
  }else{
   if(!a.left){stop();return}
   let i=a.i;a.left--;a.i=(a.i+1)%events.length;a.at=T+2.25
   jumpTo(evURL(i))
  }
 }
 // A single timed performance; every beat uses the same controls and routes as hand navigation.
 const score=[
  [0, '#star/12'],[2.16,'#star/12?with=XY-122'],[4.05,'#star/18'],[5.68,'#star/19'],
  [7.17,'!1'],[7.63,'#fan/1'],[9.62,'#fan/2'],[11.44,'#fan/3'],[13.26,'#fan/4'],[15.08,'#fan/5'],
  [17.39,'!2'],[17.85,'#tower/61?event=EV60'],[20.71,'#tower/61?event=EV65'],
  [22.24,'#tower/27?event=EV11'],[23.88,'#tower/50?event=EV42'],[25.55,'#tower/77?event=EV83'],[27.58,'#tower/77?event=EV90']
 ]
 function begin(){
  if(tour){stop();return}
  stop();clearOver()
  tour={time:clock(),at:0}
  window.scrollTo(0,0);oldView=''
  controls();wake()
  ring(0,.2,true)
 }
 function cue(num){
  if(quiet)return
  cut={time:T}
  if(!wipe.querySelector('.mandala'))wipe.insertAdjacentHTML('beforeend','<i class="mandala"></i><i class="mandala"></i>')
  all('.mandala',wipe).forEach((e,i)=>animate(e,[{transform:'scale(.22) rotate(60deg)'},{transform:'scale(1.12) rotate(0deg)'}],1160))
  wipe.style.display='flex'
  $('wSeal').textContent=['卷壹','卷贰','卷叁'][num]
  $q('b',wipe).textContent=titles[num]
  animate($q('b',wipe),[{opacity:0,transform:'translateX(55px)',letterSpacing:'.3em'},{opacity:1,transform:'none',letterSpacing:'.14em'}],540)
  animate($('wSeal'),[{opacity:.14,transform:'scale(2.4) rotate(20deg)'},{opacity:1,transform:'scale(1) rotate(-4deg)'}],380,145)
  if(onAir&&!document.hidden){const t=sound.currentTime;temple(t,110,.061)}
 }
 function conduct(){
  if(!tour)return
  let t=T-tour.time
  if(t>30){stop();return}
  $q('i',$('reel')).style.transform=`scaleX(${t/30})`
  while(tour&&tour.at<score.length&&t>=score[tour.at][0]){
   let route=score[tour.at++][1]
   if(route.startsWith('!'))cue(+route.slice(1))
   else jumpTo(route)
  }
  if(cut){
   let age=T-cut.time
   if(age>1.07){wipe.style.display='none';cut=null}
   else{
    const a=ease(age/.46)*112,b=smooth((age-.61)/.46)*112
    wipe.style.clipPath=`polygon(${b-12}% 0, ${a-12}% 0, ${a}% 100%, ${b}% 100%)`
   }
  }
 }
 function wake(){if(!request)request=requestAnimationFrame(loop)}
 function loop(){
  request=0;T=clock()
  const idle=!drag&&!tour&&!auto&&T-start>3.1&&accents.length===0&&T-lastHover>1.2
  if(T-last<(idle?.031:.012)&&!dirty&&!drag&&canvas.clientWidth===round(W)&&canvas.clientHeight===round(H)){wake();return}
  last=T;frame++
  advance();conduct()
  measure()
  ctx.save();ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.restore()
  ctx.globalCompositeOperation='lighter'
  if(!quiet)dust()
  if(scene==='star'){paintStar();astrolabe()}
  if(scene==='fan'){drawWind();gale()}
  if(scene==='tower'){drawTower();festival()}
  if(!quiet){
   for(let i=accents.length-1;i>=0;i--){
    let a=accents[i],u=(T-a.t)/.59
    if(u>1){accents.splice(i,1);continue}
    arc(a.x,a.y,24*ease(u),0,TAU,1.1,'#fdd791',1-u)
    glint(a.x,a.y,14*sqrt(1-u),1-u,.27)
   }
  }
  if(!quiet||auto||tour||drag)wake()
 }
 function clearOver(){
  if(scene==='tower'&&view.svg)clearTower()
  if(scene==='fan')all('.windpick.hovered').forEach(el=>el.classList.remove('hovered'))
  if(scene==='star'&&view.svg&&over?.kind==='star'){
   let p=view.upright[over.n-1];p.zoom.removeAttribute('transform')
  }
  over=null;noTip();if(quiet)wake()
 }
 const numStep=el=>+el.getAttribute('href').split('/')[1]
 function hover(e){
  if(!scene||dialog.open||drag||tour||auto||e.pointerType==='touch')return
  let el=e.target.closest('.orbitPerson,.windpick,.steps a,.floor .lantern,.floor,[data-cell],.ev')
  if(!el){if(over)clearOver();return}
  if(over?.el===el||scene==='star'&&clock()<block)return
  clearOver()
  const b=center(el)
  lastHover=clock()
  over={el,kind:scene,x:b.x,y:b.y-8}
  if(scene==='star'){
   over.n=+el.dataset.pick
   let p=starPoint(over.n),r=role(over.n)
   tooltip(p.x,p.y-geo.k*72,r.name,r.cat+' · 第 '+r.end+' 回')
   let {zoom,x,y}=view.upright[over.n-1]
   zoom.setAttribute('transform','translate('+x+' '+y+') scale(1.09) translate('+(-x)+' '+(-y)+')')
  }else if(scene==='fan'){
   let i=over.n=el.hasAttribute('data-stop')?+el.dataset.stop:numStep(el)
   $q(`[data-stop="${i}"]`).classList.add('hovered')
   if(el.hasAttribute('data-stop'))tooltip(b.x,b.y-geo.k*50,i?fan[i-1][4]:'铁扇公主持扇',i?fan[i-1][2]+' → '+fan[i-1][3]:'起点')
  }else if(scene==='tower'){
   let key=el.dataset.event||el.dataset.ev
   const item=events.find(x=>x.key===key)
   if(el.classList.contains('floor'))highlight(+el.dataset.index*10+1,null,true)
   else highlight(item?.ch||+el.dataset.cell,key)
  }
  wake()
 }
 const bearing=(x,y)=>atan2(y-geo.y,x-geo.x)*180/Math.PI
 function nearest(x,y){
  const px=(x-geo.x)/geo.k,py=(y-geo.y)/geo.k
  let best=Infinity,answer=0
  view.groups.forEach((g,i)=>g.forEach((p,j)=>{
   let d=(px-p.x)**2+(py-p.y)**2
   if(d<best){best=d;answer=i+j/140}
  }))
  return answer
 }
 function onDown(e){
  if(e.button!==0||e.isPrimary===false||dialog.open)return
  let el=e.target
  if(el.closest('#showtime,#sound,[data-play]'))return
  if(tour||auto)stop()
  clearOver()
  if(!quiet&&el.closest('a,button')&&!el.closest('.ev,[data-cell],.steps')){
   accents.push({x:e.clientX,y:e.clientY,t:clock()});wake()
  }
  if(!el.closest('.wheel,.windpick,.river,.towerGraphic'))return
  const x=e.clientX,y=e.clientY
  let kind=scene
  drag={id:e.pointerId,x,y,kind,moved:false,time:clock(),el}
  if(kind==='star'){
   drag.start=spin;drag.angle=bearing(x,y);drag.vel=0
   drag.center=hypot(x-geo.x,y-geo.y)<.36*geo.r
  }
 }
 function onMove(e){
  if(!drag){hover(e);return}
  if(e.pointerId!==drag.id)return
  const x=e.clientX,y=e.clientY,t=clock()
  if(!drag.moved){
   if(hypot(x-drag.x,y-drag.y)<5)return
   drag.moved=true;view.svg.setPointerCapture(e.pointerId);document.body.classList.add('dragging')
   noTip()
  }
  if(scene==='star'){
   let a=bearing(x,y),delta=drag.center?((x-drag.x)*.32+drag.start-spin):near(drag.angle,a)-drag.angle
   const dt=max(.008,t-drag.time)
   drag.vel=mix(drag.vel,clamp(delta/dt,-520,520),.45);drag.angle=a
   spin+=delta;rotate(spin)
   showFace(pickAt(spin));view.hideAt=t+.45
  }else if(scene==='fan')scrub(nearest(x,y))
  else if(scene==='tower'){
   let level=clamp(round(((y-geo.y)/geo.k-304)/93),0,9)
   if(level!==drag.level){
    ring(level,.09)
    drag.level=level;over={kind:'tower',x,y}
    highlight(1+level*10,null,true)
   }
  }
  drag.time=t;wake()
 }
 function onUp(e){
  if(!drag||drag.id!==e.pointerId)return
  let d=drag;drag=null
  document.body.classList.remove('dragging')
  if(!d.moved){
   if(scene==='fan'&&d.el.closest('.river')&&e.type==='pointerup')scrub(nearest(e.clientX,e.clientY))
   return
  }
  if(view.svg.hasPointerCapture(d.id))view.svg.releasePointerCapture(d.id)
  swallow=clock()+.27;clearOver()
  if(scene==='star'){
   let coast=clock()-d.time<.082?clamp(d.vel*.134,-75,75):0
   view.throwTo=spin+coast
   let n=pickAt(view.throwTo),c=+state.q.get('cat'),r=role(n)
   jumpTo(rolelink(r)+(c&&cats[c]===r.cat?'?cat='+c:''),'spin')
  }else if(scene==='tower'&&d.level!==undefined){
   jumpTo('#tower/'+(1+d.level*10)+'?layer=1&m='+(state.q.get('m')||'e'),'scrub')
  }
  wake()
 }
 document.addEventListener('pointerdown',onDown,true)
 document.addEventListener('pointermove',onMove,{passive:true})
 document.addEventListener('pointerup',onUp,true)
 document.addEventListener('pointercancel',onUp,true)
 document.addEventListener('input',e=>{
  if(!e.target.matches('.shuttle input'))return
  stop()
  if(scene==='fan')scrub(+e.target.value)
  if(scene==='tower')selectLamp(+e.target.value-1)
 })
 document.addEventListener('click',e=>{
  if(clock()<swallow&&e.detail>0&&e.target.closest('svg.wheel,svg.towerGraphic,svg.wind')){e.preventDefault();e.stopImmediatePropagation();swallow=0;return}
  const hit=e.target.closest('a,button,.orbitPerson,.windpick,.lantern,.floor')
  if(!hit)return
  if(hit.id==='showtime'){begin();return}
  if(hit.hasAttribute('data-play')){play();return}
  if(hit.id==='sound')return
  stop()
  if(hit.id==='motionSwitch'){setLite(!quiet);hit.textContent=quiet?'启用完整动效':'减少动效';hit.setAttribute('aria-pressed',!quiet);return}
  if(hit.id==='readBelow'){$('readout').scrollIntoView({block:'start',behavior:quiet?'instant':'smooth'});return}
  if(hit.getAttribute('href')===location.hash&&hit.closest('#stage')&&!hit.closest('.cellGrid')){
   e.preventDefault();pending='encore';render()
  }
 },true)
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!dialog.open)stop()
  if(e.target.closest('#showtime,[data-play],#sound'))return
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' ','/'].includes(e.key))stop()
 },true)
 function setLite(value){
  quiet=value;document.documentElement.classList.toggle('quiet',quiet)
  if(quiet){
   if(scene==='star'){spin=target;dur=0;rotate(spin);showFace(0)}
   if(scene==='fan'){phase=state.n;halt=true}
   document.getAnimations().forEach(a=>a.cancel())
  }
  wake()
 }
 prefs.addEventListener('change',e=>setLite(e.matches))
 window.addEventListener('resize',()=>{dirty=1;noTip();wake()})
 window.addEventListener('scroll',()=>{dirty=1;noTip();wake()},{capture:true,passive:true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else{dirty=1;wake()}})
 const observer=new ResizeObserver(()=>{dirty=1;wake()})
 observer.observe(stage)
 observer.observe(canvas)
 window.visualViewport?.addEventListener('resize',()=>{dirty=1;wake()})
 window.visualViewport?.addEventListener('scroll',()=>{dirty=1;wake()})
 document.fonts.ready.then(()=>{dirty=1;wake()})
 return {track,enter,lite:()=>quiet}

})();
