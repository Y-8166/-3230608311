'use strict';
const {roles,events,acts,fan,db}=DATA,$=x=>document.getElementById(x),all=(s,el=document)=>[...el.querySelectorAll(s)],num=n=>String(n).padStart(2,'0');
const icons={
 star:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5M12 8l1.2 2.8L16 12l-2.8 1.2L12 16l-1.2-2.8L8 12l2.8-1.2Z"/>',
 fan:'<path d="M3 21l4-4M5 17C2 9 6 4 21 3c-1 15-6 19-14 16zM6 18 18 6m-7 7-1-6m5 2V5m-4 8 6 1m-2-5 4 1"/>',
 tower:'<path d="M12 1v3M3 9l3-1 6-4 6 4 3 1M5 9h14M7 9v4m10-4v4M3 14l4-1h10l4 1M6 15v4m12-4v4M2 20l4-1h12l4 1M4 22h16M10 15v4m4-4v4"/>',
 study:'<path d="M2 4q5-1 10 2 5-3 10-2v15q-6-1-10 2-4-3-10-2ZM12 6v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',info:'<circle cx="12" cy="12" r="9.5"/><path d="M11 11h1v6m-2 0h4M12 7v.6"/>',
 left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',arrow:'<path d="M2 12h19m-6-6 6 6-6 6"/>',close:'<path d="M5 5l14 14M5 19 19 5"/>',
 out:'<path d="M5 19 19 5M8 5h11v11"/>',compare:'<path d="M3 8h17l-5-5m6 13H4l5 5"/>',grid:'<path d="M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z"/>',
 hand:'<path d="M9 13V5a1.5 1.5 0 013 0v6-2a1.5 1.5 0 013 0v2a1.5 1.5 0 013 0v1a1.5 1.5 0 013 0v4l-3 6h-8l-6-8q-1-3 2-2l3 3M5 7a5.5 5.5 0 0111-2"/>',
 back:'<path d="M21 12H3m7-7-7 7 7 7"/>',bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',link:'<path d="M10 15l5-6m-4-1 4-4a4 4 0 016 6l-4 4m-4 2-4 4a4 4 0 01-6-6l4-4"/>'
};
const ic=k=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
all('[data-icon]').forEach(x=>x.outerHTML=ic(x.dataset.icon));
const views=['star','fan','tower','study'],titles=['妖魔星盘','百回妖踪','百回浮屠','专题图鉴'],topics=['','称谓矩阵','人物所求','真扇交接','失物追踪','沿途众生','脱困路径','百回浮屠','行动线索','擒僧分工','辨认真假'];
const cats=['全部',...new Set(roles.map(x=>x.cat))],$nav=$('mainnav'),stage=$('stage'),dialog=$('popup');
const counts=Array.from({length:100},(_,i)=>({ch:i+1,e:events.filter(x=>x.ch===i+1),a:acts.filter(x=>x.ch===i+1),r:roles.filter(x=>x.end===i+1),f:fan.filter(x=>+x[1]===i+1)}));
const role=x=>roles.find(r=>r.i===+x||r.key===x||r.name===x),rolelink=r=>'#star/'+r.key,chapter=(n,ev)=>'#tower/'+n+(ev?'?event='+ev:''),actionLink=a=>'#study/8?act='+encodeURIComponent(a.id),studyLink=n=>+n===3?'#fan/1':+n===7?'#tower/77':'#study/'+n;
const navdest=['#star/XY-124','#fan/1','#tower/77?event=EV83','#study/1'];
const face=(n,cls='')=>'<span class="face '+cls+'"><svg viewBox="0 0 136 136" aria-hidden="true"><use href="#face'+n+'" width="136" height="136"/></svg></span>';
const actor=s=>role(s)?'<a class="actor" href="'+rolelink(role(s))+'">'+s+'</a>':s;
const book=n=>'https://zh.wikisource.org/wiki/西遊記/第'+String(n).padStart(3,'0')+'回';
const src=(url,name='原著回目')=>'<a class="out" href="'+url+'" target="_blank" rel="noopener">'+name+ic('out')+'</a>';
const aLink=(href,v,cls='')=>'<a class="'+cls+'" href="'+href+'">'+v+'</a>';
const go=h=>{if(location.hash!==h)location.hash=h;else render()};
const navStep=(u,v)=>'<span class="arrows">'+aLink(u,ic('left')+'<span class="sr">上一项</span>')+aLink(v,ic('right')+'<span class="sr">下一项</span>')+'</span>';
const badge=(no,label,tail='')=>'<div class="eyebrow"><span class="volume">'+no+'</span><span>'+label+'</span><i></i>'+tail+'</div>';
const artSvg=(box,markup,cls,label)=>'<svg class="'+cls+'" xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" role="group" aria-label="'+label+'">'+markup+'</svg>';
const code=(n,extra='')=>'<span class="chNo">第 '+n+' 回'+extra+'</span>';
let state,oldView='',pending='';
function parse(){
 let [path,qs='']=location.hash.slice(1).replace(/^\//,'').split('?'),[v,x,y]=path.split('/'),q=new URLSearchParams(qs);
 if(v==='role')v='star';if(v==='chapter')v='tower';if(v==='compare'){v='star';q.set('with',y||'XY-122')}
 if(!views.includes(v))v='star';
 const int=(n,a,b,val)=>Number.isInteger(+n)&&+n>=a&&+n<=b?+n:val;
 let n=v==='star'?(role(x)||role(12)).i:v==='tower'?int(x,1,100,77):v==='fan'?int(x,1,5,1):int(x,1,10,1);
 if(v==='study'&&(n===3||n===7)){v=n===3?'fan':'tower';n=v==='fan'?1:77}
 return {v,n,q}
}
$('dust').innerHTML=Array.from({length:100},(_,i)=>'<i style="left:'+(i*71.71%100)+'%;top:'+(i*i*5.39%100)+'%;opacity:'+(i%7*.06+.09)+';width:'+(1+i%2)+'px"></i>').join('');
function render(){
 let prev=state,action=pending;pending='';state=parse();let {v,n,q}=state,switched=oldView!==v;
 let focus=document.activeElement,was=focus?.closest('#stage')&&(focus.getAttribute('data-cell')||focus.getAttribute('data-pick')||focus.getAttribute('data-step')||focus.getAttribute('data-layer'));
 $nav.innerHTML=views.map((s,i)=>'<a href="'+navdest[i]+'" '+(v===s?'aria-current="page"':'')+'>'+ic(s)+titles[i]+'</a>').join('');
 if(dialog.open)dialog.close();
 document.body.dataset.scene=v;stage.className=v;document.title=titles[views.indexOf(v)]+' · 西游妖魔二十录';
 const target={star:starPage,fan:fanPage,tower:towerPage,study:studyPage}[v];
 const keep=switched?null:stage.querySelector({star:'.disc',fan:'.windScene',tower:'.pagoda',study:'.noMatch'}[v]);
 const html=target(n,q,!!keep);
 if(keep){
  // Keep the interactive surface attached so that pointer capture and sliders survive a change of scene data.
  const tmp=document.createElement('template');tmp.innerHTML=html;
  if(v==='star'){
   stage.querySelector('.filters').replaceWith(tmp.content.querySelector('.filters'));
   $('profile').replaceWith(tmp.content.querySelector('#profile'))
  }else{
   tmp.content.querySelector('[data-keep]').remove()
   while(keep.nextElementSibling)keep.nextElementSibling.remove()
   stage.append(tmp.content)
  }
 }else stage.innerHTML=html;
 if(v==='star')all('[data-pick]').forEach(el=>{
  let r=role(el.dataset.pick),selected=r.i===n||r.key===q.get('with'),dim=+q.get('cat')&&cats[+q.get('cat')]!==r.cat;
  el.classList.toggle('dim',!!dim&&!selected);el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',selected)
 });
 if(v==='fan'){
  all('[data-wind]').forEach(e=>e.classList.toggle('live',+e.dataset.wind===n));
  all('[data-stop]').forEach(e=>e.classList.toggle('holding',+e.dataset.stop===n))
 }
 if(v==='tower'){
  let f=Math.floor((n-1)/10);all('.floor').forEach(el=>el.classList.remove('activeFloor')); all('.chosenLamp').forEach(el=>el.classList.remove('chosenLamp'));
  all('.floor')[f].classList.add('activeFloor');
  const mark=stage.querySelector('.ev.current')?.dataset.ev;
  if(mark)stage.querySelector('[data-event="'+mark+'"]')?.classList.add('chosenLamp')
 }
 if(switched){window.scrollTo(0,0);stage.focus({preventScroll:true})}
 else if(was){let el=stage.querySelector(v==='tower'?(focus.hasAttribute('data-layer')?'[data-layer="'+Math.floor((n-1)/10)+'"]':'[data-cell="'+n+'"]'):v==='star'?'[data-pick="'+n+'"]':'[data-step="'+n+'"]');el?.focus({preventScroll:true})}
 else if(focus?.closest&&focus!==stage&&document.activeElement===document.body){let h=focus.getAttribute('href');if(h){let el=all('a',stage).find(a=>a.getAttribute('href')===h);el?.focus({preventScroll:true})}}
 $('announce').textContent=stage.querySelector('h1')?.textContent||document.title;
 if(v==='study'&&n===8){const entries=stage.querySelector('.actEntries'),cur=entries.querySelector('.selected');if(innerWidth>990)entries.scrollTop=cur.offsetTop-entries.offsetTop-entries.clientHeight/2+cur.offsetHeight/2;else if(action==='act')stage.querySelector('.actInfo').scrollIntoView({block:'start'})}if(innerWidth<821&&!switched){
  if(v==='star'&&q.has('with')&&!prev.q.has('with'))$('profile').scrollIntoView({block:'start'});
  if(v==='tower'&&(focus?.hasAttribute('data-cell')||action==='toward'))$('readout').scrollIntoView({block:'start'});
  if(v==='study'&&n!==prev.n)scrollTo(0,0);
 }
 if(v==='star'&&action==='roster'&&innerWidth<=820)$('profile').scrollIntoView({block:'start'});oldView=v; motion.enter(switched,prev,action);
}
function eventRows(es,from=''){
 return es.map(e=>'<a class="row" href="'+chapter(e.ch,e.key)+(from?'&from='+from:'')+'">'+code(e.ch)+'<b>'+e.title+'</b>'+ic('arrow')+'</a>').join('')
}
function actionRows(as){return as.map(a=>'<a class="row" href="'+actionLink(a)+'">'+code(a.ch)+'<b>'+a.title+'</b>'+ic('arrow')+'</a>').join('')}
function starPage(n,q,keep){
 const r=role(n),cat=+q.get('cat')||0,chosen=cats[cat]===r.cat?cat:0,partner=role(q.get('with')),other=partner?.i!==n?partner:null;
 const options=roles.filter(x=>!chosen||x.cat===cats[chosen]),idx=options.indexOf(r),url=x=>rolelink(x)+(chosen?'?cat='+chosen:'');
 const evs=events.filter(e=>e.people.includes(n)),actions=acts.filter(a=>a.n===n).sort((a,b)=>a.ch-b.ch);
 const list='<div class="filters">'+cats.map((c,i)=>{const rs=roles.filter(x=>!i||x.cat===c);return aLink(rolelink(rs.includes(r)?r:rs[0])+(i?'?cat='+i:''),(i?'<i style="--cat:'+rs[0].color+'"></i>':'')+c+' <small>'+rs.length+'</small>',chosen===i?'now':'')}).join('')+'</div>';
 let figure='<section class="atlas" aria-label="二十位妖魔的去向">'+(keep?'<div data-keep></div>':'<div class="disc">'+artSvg('324 361 1452 1452',ART.dial,'wheel','拖动星盘或点击头像查看妖魔')+'<div class="sealFace"></div></div>')+'<div class="dialNote">'+ic('hand')+'拨动星盘</div><button class="auto solo" data-play><u></u><span>巡星</span></button>'+list+'</section>';
 let bar=badge('卷壹','妖魔星盘','<span class="position">'+num(n)+' <small>/ 20</small></span>'+navStep(url(options[(idx-1+options.length)%options.length]),url(options[(idx+1)%options.length])));
 if(other){
  let shared=events.filter(x=>x.people.includes(n)&&x.people.includes(other.i));
  const col=p=>'<div>'+face(p.i)+aLink(rolelink(p),p.name,'who')+'<div style="color:'+p.color+'">'+p.cat+' · 第 '+p.end+' 回</div><p>'+p.note+'</p>'+src(book(p.end),'结局原文')+'</div>';
  return figure+'<article id="profile">'+badge('卷壹','人物对照',aLink(rolelink(r),ic('back')+' 返回人物','soft'))+'<h1 class="sr">'+r.name+'与'+other.name+'</h1><div class="vs">'+col(r)+col(other)+'</div><h2>共同事件 <small>'+shared.length+'</small></h2>'+(eventRows(shared,r.key)||'<p>当前 26 件选例中没有两人共同参与的记录。</p>')+'<h2>各自的其他选例</h2>'+eventRows(events.filter(e=>e.people.some(k=>k===n||k===other.i)&&!shared.includes(e)))+'<button class="linebtn" data-do="compare">'+ic('compare')+'更换对照人物</button></article>'
 }
 const mutual=evs.find(e=>e.people.length>1),friend=mutual?role(mutual.people.find(i=>i!==n)):null;
 const alt=q.get('show')==='actions',base=url(r),sub=base+(chosen?'&':'?')+'show=actions';
 let intro='<div class="identity">'+face(n,'medallion')+'<div><h1>'+r.name+'</h1><div class="verdict"><span style="color:'+r.color+'">'+r.cat+'</span><i></i>'+r.note+'</div></div></div>';
 let detail='<div class="tabs">'+aLink(base,'选录事件 <small>'+evs.length+'</small>',!alt?'on':'')+aLink(sub,'行动线索 <small>'+actions.length+'</small>',alt?'on':'')+'</div><div class="rows">'+(alt?actionRows(actions):eventRows(evs,r.key))+'</div>';
 let compare=friend?'<a class="paired" href="'+rolelink(r)+'?with='+friend.key+'">'+face(friend.i)+'<span><small>同场人物　·　第 '+mutual.ch+' 回</small><b>'+friend.name+'</b></span><span class="linktext">对照去向 '+ic('compare')+'</span></a>':'';
 let fanCTA=[18,19].includes(n)?aLink('#fan/'+(n===18?2:1),ic('fan')+' 追踪真芭蕉扇 '+ic('arrow'),'storyLink'):'';
 return figure+'<article id="profile">'+bar+intro+'<div class="sourcebar"><span>'+ic('study')+' 结局见第 '+r.end+' 回</span>'+src(book(r.end),'读原著')+'</div>'+detail+compare+fanCTA+'<div class="profileTools"><button data-do="find">'+ic('grid')+'人物名录</button><button data-do="compare">'+ic('compare')+'选择两人对照</button></div></article>'
}
function fanPage(n,q,keep){
 let f=fan[n-1],notes=['第 59 回借来的是假扇。悟空变作牛魔王，从铁扇公主手中取得真扇。','牛魔王变作猪八戒，骗悟空把扇子交给自己。接扇的人仍是牛魔王。','牛魔王把骗回的真扇交还铁扇公主。','牛魔王被制伏后，铁扇公主献出真扇，悟空第二次拿到真扇。','悟空扇灭火焰山的烈火，把真扇还给铁扇公主。'];
 const step=(x,i)=>aLink('#fan/'+(i+1),'<span class="stepIndex">'+num(i+1)+'</span><b>'+x[4]+'</b><small>第 '+x[1]+' 回</small>',i+1===n?'row current':'row');
 return (keep?'<div data-keep></div>':'<section class="windScene">'+artSvg('0 120 1200 1050',ART.wind,'wind','火焰山与五次真扇交接')+motion.track('fan')+'<div class="windlinks">'+aLink('#study/4','04　失物追踪 '+ic('arrow'))+aLink('#study/5','05　沿途众生 '+ic('arrow'))+aLink('#study/6','06　脱困路径 '+ic('arrow'))+'</div></section>')+'<article class="fanRead">'+badge('卷贰','百回妖踪','<span class="position">'+num(n)+' <small>/ 05</small></span>')+'<h1>一柄真扇，五次易手</h1><div class="pass"><b>'+actor(f[2])+'</b><span>第 '+f[1]+' 回'+ic('arrow')+'</span><b>'+actor(f[3])+'</b></div><p>'+notes[n-1]+'</p><div class="sourcebar">'+aLink(chapter(f[1]),'查第 '+f[1]+' 回 '+ic('right'),'soft')+src(book(f[1]),'读原著')+'</div><div class="steps">'+fan.map(step).join('')+'</div><div class="twoBtns">'+(n>1?aLink('#fan/'+(n-1),ic('left')+'上一步','linebtn'):aLink('#tower/59','假扇前情','linebtn'))+aLink(n<5?'#fan/'+(n+1):'#tower/61', (n<5?'下一步':'查第 61 回')+ic('arrow'),'solid')+'</div></article>'
}

function towerPage(n,q,keep){
 const m=['all','e','a'].includes(q.get('m'))?q.get('m'):'e',layer=q.get('layer')==='1',index=Math.floor((n-1)/10),group=counts.slice(index*10,index*10+10),record=counts[n-1],{a,e,r,f}=record;
 const event=e.find(x=>x.key===q.get('event'))||e[0],from=role(q.get('from'));
 const href=(i=0)=>chapter(i||n)+'?m='+m,modeLink=k=>chapter(n)+(event?'?event='+event.key+'&':'?')+'m='+k+(layer?'&layer=1':'');
 let cells=counts.map(z=>{
 let lit=m==='a'?z.a.length:z.e.length,extra=m==='all'&&!lit&&(z.a.length+z.r.length+z.f.length);
 return '<a data-cell="'+z.ch+'" class="'+(lit?'lit':extra?'extra':'')+(m!=='a'&&z.e.length===2?' twice':'')+'" href="'+href(z.ch)+'" aria-current="'+(z.ch===n&&!layer)+'" tabindex="'+(z.ch===n?0:-1)+'" aria-label="第 '+z.ch+' 回，'+z.e.length+' 件事，'+z.a.length+' 条行动">'+z.ch+'</a>'
 }).join('');
 const title=(index*10+1)+'—'+(index*10+10)+' 回',ges=group.flatMap(z=>z.e);
 let tower=keep?'<div data-keep></div>':'<section class="pagoda">'+artSvg('0 130 418 1080',ART.tower,'towerGraphic','浮屠 · 十回一层，一灯一件')+'<div class="mobileLore"></div>'+motion.track('tower')+'</section>';
 let indexBlock='<section class="chapterGrid">'+badge('卷叁','百回浮屠')+'<h1>十层浮屠，灯照哪几回？</h1><p class="subtitle">十回一层　·　一灯一件　·　22 回共 26 盏灯</p><div class="tabs">'+[['e','塔灯',22],['a','行动',32],['all','合看',37]].map(([key,l,c])=>aLink(modeLink(key),l+' <small>'+c+'</small>',key===m?'on':'')).join('')+'</div><div class="cellGrid">'+cells+'</div><p class="legend">'+(m==='a'?'青色标出行动的主证据回次。':'青色为入塔回，金线标出同回两件事。')+(m==='all'?'棕色为仅有其他记录的回次。':'')+'</p><div class="quick">'+[27,41,55,60,61,77].map(x=>aLink(href(x),x+' 回')).join('')+'</div></section>';
 let details='';
 if(layer){
  details='<h1>第 '+title+'</h1><p>'+group.filter(z=>z.e.length).length+' 回有选例，点亮 '+ges.length+' 盏灯。</p><div class="rows">'+group.map(z=>aLink(href(z.ch),code(z.ch)+'<b>'+z.e.length+' 件事 · '+z.a.length+' 条行动</b>'+ic('right'),'row')).join('')+'</div>'
 }else{
 let relation=e.flatMap(v=>v.people).length;
 let info={77:'青狮和大鹏共同擒僧，算一件事。大鹏又任护法，所以两盏灯关联两人，共三条人物关联。',55:'塔中记蝎子精身死。沙僧转述摄僧和蝎子精施毒是同回的其他线索。',41:'三昧真火记在行动表。第 41—50 回的五盏灯来自第 42、46、48、49、50 回。',60:'这一回真扇首次易手，单独记入交接表。',61:'四次真扇交接按步骤计数，塔上两灯对应铁扇公主与牛魔王的两件事。',27:'白骨精三变和身死是同一人物的两件事。'}[n];
 details='<div class="sourcebar">'+aLink(href()+'&layer=1',ic('tower')+' 第 '+title,'soft')+src(event?.url||book(n),event?'固定版本':'读原著')+'</div><h1>第 '+n+' 回</h1><p class="subtitle">'+e.length+' 件选例　·　'+relation+' 条人物关联</p>';
 details+=e.map(x=>'<a data-ev="'+x.key+'" class="ev '+(event===x?'current':'')+'" href="'+chapter(n,x.key)+'&m='+m+(from?'&from='+from.key:'')+'"><i></i>'+x.title+ic('right')+'</a>').join('');
 if(event)details+='<div class="people">'+event.people.map(k=>aLink(rolelink(role(k)),face(k)+role(k).name,'person')).join('')+'</div>';
 if(event?.key==='EV83')details+=aLink('#star/XY-124?with=XY-122','青狮与大鹏的去向 '+ic('compare'),'soft');
 if(info||!e.length)details+='<p class="aside">'+(info||'本回没有入塔选例，仍可打开原著查阅。')+'</p>';
 if(f.length||n===59)details+=aLink('#fan/'+(n===61?2:1),ic('fan')+(f.length?'本回真扇交接 '+f.length+' 次':'追踪真芭蕉扇')+ic('arrow'),'storyLink');
 if(r.length)details+='<h3>本回去向</h3>'+r.map(p=>aLink(rolelink(p),'<b>'+p.name+'</b><span style="color:'+p.color+'">'+p.cat+'</span>'+ic('right'),'row')).join('');
 if(a.length)details+='<h3>行动线索 · '+a.length+'</h3>'+actionRows(a);
 if(n===58||db[9].some(z=>+z[0]===n))details+=aLink('#study/'+(n===58?10:9),'专题 · '+(n===58?topics[10]:topics[9])+ic('right'),'soft');
 if(from)details+=aLink(rolelink(from),ic('back')+'回到'+from.name,'linebtn')
 }
 const jump='<div class="jump"><select id="jump" aria-label="选回">'+counts.map(z=>'<option value="'+z.ch+'" '+(n===z.ch?'selected':'')+'>第 '+z.ch+' 回</option>').join('')+'</select><button data-do="toGrid" class="phoneOnly soft">百回格</button><button data-do="toTower" class="phoneOnly soft">点塔灯</button>'+navStep(href(n===1?100:n-1),href(n===100?1:n+1))+'</div>';
 return tower+indexBlock+'<article id="readout">'+jump+'<button title="展开浮屠" aria-label="展开浮屠" data-do="toTower" class="miniature">'+artSvg('0 130 418 1080',ART.tower.replaceAll('tabindex="0"','tabindex="-1"').replaceAll('role="button"','').replaceAll('data-event=','data-mini=').replaceAll('data-layer=','data-mini-layer=').replaceAll('class="floor"','class="minifloor"'),'tiny','十层浮屠')+'</button>'+details+'</article>'
}
function studyPage(n,q){
 const figures={1:'-8 -4 938 800',2:'-8 -4 1015 800',4:'25 470 476 277',5:'659 800 520 340',6:'40 1180 1120 365',9:'22 1234 590 310',10:'620 1235 553 300'};
 const doc=db[n],tabs=topics.map((v,i)=>i?aLink(studyLink(i),'<small>'+num(i)+'</small>'+v,i===n?'on':''):'').join('');
 let contents='',figure='',intro={1:'每个展板名称只计一次。点击角色查看去向。',2:'八段情节各取一项所求，未入选不代表没有动机。',4:'回次标出追查与叙述的位置，未必是失窃时间。',5:'个人、群体与全城按范围区分，图标不代表人数。',6:'按朱色虚线追踪脱身方向，图中不表示真实距离。',8:'14 条行动对应塔中 13 件事，另有 22 条未展开、5 条斗法详例。',9:'八段擒僧情节牵涉九名入选人物。说话者和实际行动者要分开看。',10:'谛听辨出却未当面说破，如来随后点明来历。'}[n];
 if(n!==8)figure='<div class="chartArt">'+artSvg(figures[n],ART.topicFigures[n],'studyGraphic',topics[n])+'</div>';
 if(n===1||n===2){
 let col=n===1?2:3;
 for(let k of new Set(doc.map(row=>row[col]))){
  let records=doc.filter(v=>v[col]===k);
  contents+='<h3>'+k+' · '+records.length+' 位</h3><div class="people">'+records.map(z=>{let r=role(z[1]);return aLink(rolelink(r),face(r.i)+z[1],'person')+(n===2?aLink(chapter(z[0]),z[0]+' 回','soft'):'')}).join('')+'</div>'
 }
 }
 const row=(x,t,u)=>'<div class="dataRow"><b>'+x+'</b><span>'+t+'</span><small>'+u+'</small></div>',ch=n=>aLink(chapter(n),n+' 回','actor');
 if(n===4)contents=doc.map(z=>row(z[0],actor(z[1])+' · '+z[2],z[3]+'　'+z[4].split('–').map(ch).join('—'))).join('');
 if(n===5)contents=doc.map(z=>row(z[1]+' · '+z[2],(z[5]==74?'据小钻风所述，':'')+z[4],actor(z[3]==='大鹏'?'金翅大鹏雕':z[3])+'　'+ch(z[5]))).join('');
 if(n===6)contents=doc.map(z=>row(z[1]+' · '+z[2],z[3]+z[4],ch(z[0]))).join('');
 if(n===9)contents=doc.map(z=>row(ch(z[0]),z[1]+' · '+z[2],z[4].split('、').map(actor).join('、')+'　'+z[3])).join('');
 if(n===10)contents=doc.map(z=>row('0'+z[0]+' '+z[2],z[3],z[4])).join('')+'<p>'+actor('六耳猕猴')+'　'+ch(58)+'　'+src(events.find(z=>z.ch===58).url,'固定版本')+'</p>';
 if(n===8){
 let a=acts.find(z=>z.id===q.get('act'))||acts[12],r=role(a.n),idx=acts.indexOf(a),filt=q.get('filter')||'all',options=[['all','全部'],['ev','对应塔灯'],['battle','斗法'],['other','其他']];
 const filtered=k=>acts.filter(x=>k==='all'||(x.battle?'battle':x.ev.startsWith('EV')?'ev':'other')===k);
 if(!filtered(filt).includes(a))filt='all';
 figure='<div class="actList"><div class="tabs">'+options.map(([k,s])=>aLink(actionLink(filtered(k)[0])+'&filter='+k,s,k===filt?'on':'')).join('')+'</div><div class="actEntries">'+filtered(filt).map(x=>aLink(actionLink(x)+'&filter='+filt,'<small>'+num(acts.indexOf(x)+1)+'</small><strong>'+role(x.n).name+'</strong><span>'+x.title+'</span>',x===a?'act selected':'act')).join('')+'</div></div>';
 const pic=db[8].findIndex(z=>z[5]===a.id);
 contents='<div class="actInfo">'+(pic>=0?artSvg((pic%3*512)+' '+(Math.floor(pic/3)*512)+' 512 512','<use href="#xy067-sheet"/>','battlePic',r.name):face(r.i,'medallion'))+'<p>线索 '+num(idx+1)+'　 /　'+actor(r.name)+'</p><h2>'+a.title+'</h2>'+(a.battle?'<p>斗法结果　'+a.battle+'</p>':'')+'<p>原著检索词「'+a.key+'」</p>'+src(a.url,'固定版本')+(a.more?'　'+src(a.more,'补读'):'')+aLink(chapter(a.ch,a.ev.startsWith('EV')?a.ev:''),'第 '+a.ch+' 回 · '+(a.ev.startsWith('EV')?'对应塔中事件':'未计入塔灯')+ic('arrow'),'storyLink')+'</div>'
 }
 return '<section class="topics">'+badge('专题','图鉴索引')+'<div class="topicnav">'+tabs+'</div><h1>'+topics[n]+'</h1><p>'+intro+'</p><div class="studyLayout '+(n===8?'actions':'')+'">'+figure+'<article>'+contents+'</article></div></section>'
}

function results(){
 const term=$('search').value.trim(),compare=dialog.dataset.mode==='compare';
 const rs=roles.filter(r=>!compare||state.n!==r.i).filter(r=>!term||[r.name,r.key,r.cat,num(r.i),r.note].some(x=>x.includes(term)));
 const no=+term.replace(/[第回\s]/g,''),jump=!compare&&Number.isInteger(no)&&no>0&&no<=100;
 let markup=(jump?aLink(chapter(no),'查第 '+no+' 回 '+ic('arrow'),'storyLink'):'')+rs.map(r=>aLink(compare?rolelink(role(state.n))+'?with='+r.key:rolelink(r),face(r.i)+'<span><b>'+r.name+'</b><small>'+num(r.i)+'　·　'+r.cat+'</small></span>','rosterItem')).join('');
 $('matches').innerHTML=markup||'<p>未找到匹配人物，请换个关键词。</p>';
}
function popup(kind){
 dialog.dataset.mode=kind;
 $('popupTitle').textContent={find:'人物与章回检索',compare:'与'+role(state.n)?.name+'对照',about:'关于《西游妖魔二十录》'}[kind];
 $('inside').innerHTML=kind==='about'?'<button id="motionSwitch" class="linebtn" aria-pressed="'+!motion.lite()+'">'+(motion.lite()?'启用完整动效':'减少动效')+'</button><p>从二十位妖魔的去向出发，沿一柄真扇追溯交接，再从浮屠查回百回本《西游记》。</p><h3>怎样读这三卷</h3><p>拨动星盘或按左右键切换人物，点头像查阅去向。点「巡星」自动轮看。触摸风带或拖动进度条控制真扇。按住浮屠上下划动，松手选层。点「巡灯」逐件看选例。点「三卷连演」连看三卷，点画面或按 Esc 退出。扬声器开关可开启音效。风带上的数字为交接次序，带宽不表示数量。浮屠一层十回、一灯一件。点层查看回段，点灯查具体事件。</p><p>百回索引有 22 回入塔，32 回含行动线索。合并人物结局和真扇交接后覆盖 37 回。未选录不代表原著没有相关情节。</p><h3>资料与署名</h3><p>作品设计　杨子杰<br>资料　《西游记》百回本选读，维基文库<br>本作仅呈现策展选样，插画为艺术演绎。</p><p>本站可离线阅读。打开原著回目、固定版本和项目仓库需要联网。</p>'+src('https://github.com/Y-8166/-3230608311/tree/xy20-course/99-信息图形设计项目/3230608311-杨子杰+二十西游记妖魔信息可视化设计','查看课程资料'):'<div class="searchBar">'+ic('search')+'<input type="search" id="search" autocomplete="off" aria-label="查找" placeholder="'+(kind==='find'?'搜索妖魔、去向，或输入 1–100 查回':'输入名字或去向')+'"></div><div class="roster" id="matches"></div>';
 if(kind!=='about'){$('search').oninput=results;results()}
 dialog.showModal();$('inside').scrollTop=0;if($('search'))$('search').focus();
}
function activate(el){
 const z=el.dataset;
 if(z.do==='toGrid'||z.do==='toTower'){stage.querySelector(z.do==='toGrid'?'.chapterGrid':'.pagoda').scrollIntoView({block:'start'});return}if(z.do){if(z.do==='close')dialog.close();else popup(z.do);return}
 if(z.pick){let r=role(z.pick),k=+state.q.get('cat');go(rolelink(r)+(k&&r.cat===cats[k]?'?cat='+k:''))}
 if(z.step)go('#fan/'+z.step);
 if(z.event){let e=events.find(x=>x.key===z.event);go(chapter(e.ch,e.key)+'&m='+(state.q.get('m')||'e'))}
 if(z.layer!=null)go('#tower/'+(+z.layer*10+1)+'?layer=1&m='+(state.q.get('m')||'e'))
}
document.addEventListener('click',e=>{
 if(e.target.closest('dialog a')){pending='roster';dialog.close()}if(e.target.closest('.act,.actList .tabs a'))pending='act';if(e.target.closest('.quick a,.cellGrid a,.jump a,.floor'))pending='toward';
 if(e.target===dialog){let b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}
 const el=e.target.closest('[data-do],[data-pick],[data-step],[data-event],[data-layer]');if(el)activate(el)
});
document.addEventListener('change',e=>{if(e.target.id==='jump')go(chapter(+e.target.value)+'?m='+(state.q.get('m')||'e'))});
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(dialog.open){if(e.key==='Enter'&&e.target.id==='search')$('matches').querySelector('a')?.click();return}
 if(e.key==='/'){e.preventDefault();popup('find');return}
 if(e.target.matches('select,input,[data-play],#showtime'))return;
 if([' ','Enter'].includes(e.key)&&e.target.matches('svg [role="button"]')){e.preventDefault();activate(e.target);return}
 let step={ArrowUp:-10,ArrowDown:10,ArrowLeft:-1,ArrowRight:1}[e.key];
 if(step&&e.target.hasAttribute('data-cell')){e.preventDefault();const z=Math.max(1,Math.min(100,state.n+step));go(chapter(z)+'?m='+(state.q.get('m')||'e'))}
 else if(Math.abs(step)===1&&['star','fan'].includes(state.v)){e.preventDefault();if(state.v==='star'){const a=all('.arrows a')[step===1?1:0];if(a)a.click();else go(rolelink(role(1+(state.n+step+19)%20)))}else go('#fan/'+Math.max(1,Math.min(5,state.n+step)))}
});
/*MOTION*/
window.addEventListener('hashchange',render);render();
