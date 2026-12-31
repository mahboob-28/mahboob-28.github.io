'use strict';
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));
const clamp = value => Math.max(0,Math.min(1,value));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width:52rem)');
const bar = $('.bar'), menu = $('#menu'), reel = $('.reel'), pin = $('.pin'), image = $('.panorama');
const flip = $('#flip'), track = $('.tracking');
const nav = $$('nav a').map(a => [a,$(a.hash)]);
const setMenu = open => {
  bar.classList.toggle('opened',open);
  menu.setAttribute('aria-expanded',open);
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
menu.addEventListener('click',()=>{
  setMenu(!bar.classList.contains('opened'));
  if(bar.classList.contains('opened'))$('nav a').focus({preventScroll:true});
});
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && bar.classList.contains('opened')){setMenu(false);menu.focus()}
});
document.addEventListener('focusin',e=>{if(!bar.contains(e.target))setMenu(false)});
mobile.addEventListener('change',()=>setMenu(false));
function localTime(){
  $('.localtime').textContent = new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(new Date());
}
localTime();setInterval(localTime,30000);
$('#year').textContent=new Date().getFullYear();

// Native scroll adaptation of the Componentry scroll-split-card sequence.
// Motion phases, three panel layout and kinetic entrance, MIT (assets/componentry-LICENSE.txt).
let rest=0, travel=0, progress=-1, queued=false, lastActive=-2;
function fit(){
  rest=Math.max(bar.offsetHeight+14,Math.min((innerHeight-pin.offsetHeight+bar.offsetHeight)*.44,innerHeight*.24));
  reel.style.setProperty('--rest',rest+'px');
  travel = Math.max(1,reel.offsetHeight-pin.offsetHeight);
  progress=-1; update();
}
function update(){
  queued=false;
  const p=clamp((rest-reel.getBoundingClientRect().top)/travel);
  const limit=bar.offsetHeight+innerHeight*.28;
  let active=-1;
  nav.forEach(([,node],i)=>{if(node.getBoundingClientRect().top<limit)active=i});
  if(scrollY+innerHeight >= document.documentElement.scrollHeight-4) active=nav.length-1;
  if(active!==lastActive){
    nav.forEach(([a],i)=>i===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
    lastActive=active;
  }
  if(p===progress||reduce.matches)return;
  progress=p;
  const spread=clamp(p/.4), rotation=clamp((p-.4)/.4), settle=clamp((p-.8)/.2);
  const m=mobile.matches;
  const props={'--gap':((spread*48-rotation*24)*(m?.4:1)*Math.min(1,image.clientWidth/900+.2))+'px',
    '--shrink':1-.1*spread+.045*settle,'--turn':rotation*180+'deg',
    '--tilt':(rotation-settle)*6+'deg','--radius':spread*14+'px',
    '--lift':-settle*(m?7:16)+'px','--progress':p};
  for(const [key,v] of Object.entries(props))reel.style.setProperty(key,v);
  image.classList.toggle('moving',p>.01);
  image.classList.toggle('settled',p>.994);
  const label=p>=.6?'Return to landscape':m?'Reveal research':'Scroll to reveal research';
  if($('span',flip).textContent!==label)$('span',flip).textContent=label;
}
window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(update)}},{passive:true});
window.addEventListener('resize',fit);
new ResizeObserver(fit).observe(pin);
document.fonts.ready.then(fit);
reduce.addEventListener('change',fit);
flip.addEventListener('click',()=>{
  const top=scrollY+reel.getBoundingClientRect().top-rest;
  window.scrollTo({top:Math.max(0,top+(progress>=.6?0:travel)),behavior:reduce.matches?'instant':'smooth'});
});
track.addEventListener('click',()=>{
  const on=track.getAttribute('aria-pressed')!=='true';
  track.setAttribute('aria-pressed',on);
  $('.overlay').hidden=!on;
  track.title=on?'Hide illustrated tracking marks':'Show illustrated tracking marks';
  $('span',track).textContent=on?'Hide tracking':'Show tracking';
});
fit();

const items=$$('.item');
function selectProject(item,scroll){
  const button=$('h3 button',item), prev=button.getBoundingClientRect().top;
  const collapse=item.classList.contains('active')&&scroll;
  for(const el of items){
    const live=el===item&&!collapse;
    el.classList.toggle('active',live);
    $('h3 button',el).setAttribute('aria-expanded',live);
    $('.projectbody',el).hidden=!live;
  }
  $('.showcase').classList.toggle('closed',collapse);
  if(scroll){
    const now=button.getBoundingClientRect().top;
    if(now<bar.offsetHeight || (mobile.matches && !collapse && prev>innerHeight*.25)){
      button.scrollIntoView({block:'start',behavior:'instant'});
    } else if(!mobile.matches && !collapse && $('.showcase').getBoundingClientRect().top<bar.offsetHeight){
      $('.showcase').scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
    }
  }
}
items.forEach(item=>$('h3 button',item).addEventListener('click',()=>selectProject(item,true)));
function deepLink(){
  const item=items.find(i=>i.id===location.hash.slice(1));
  if(item){selectProject(item,false);item.scrollIntoView({block:'start',behavior:'instant'})}
}
deepLink();window.addEventListener('hashchange',deepLink);

// Twenty training epochs from the archived U-Net validation history.
const dice=[0.5485019087791443,0.7039923667907715,0.7126278281211853,0.7882900834083557,0.7997482419013977,0.8190727829933167,0.8340134024620056,0.83966463804245,0.8475661873817444,0.8623319268226624,0.860874354839325,0.856146514415741,0.8703767657279968,0.8725659251213074,0.8730562329292297,0.8661847114562988,0.8698088526725769,0.876157820224762,0.859552800655365,0.8754727244377136];
const x=i=>56+532*i/19,y=v=>228-209*(v-.5)/.4;
const points=dice.map((v,i)=>x(i)+','+y(v));
$('#chart').innerHTML=[.9,.8,.7,.6,.5].map(v=>'<text x="0" y="'+(y(v)+6)+'">'+v.toFixed(1)+'</text><path d="M56 '+y(v)+'H588" stroke="#52544e" stroke-dasharray="4 5"/>').join('')+
 '<polyline points="'+points.join(' ')+'" fill="none" stroke="#989e91" stroke-width="1.7"/><polyline id="curve" fill="none" stroke="#ff744b" stroke-width="4" stroke-linejoin="round"/><g id="cursor"><path stroke="#faf9f5" stroke-dasharray="4 4" d="M0 15V228"/><circle id="value" r="7" stroke="#20221f" stroke-width="3" fill="#ff805a"/></g>';
const epoch=$('#epoch');
function chart(){
 const i=Number(epoch.value)-1;
 $('#curve').setAttribute('points',points.slice(0,i+1).join(' '));
 $('#cursor').setAttribute('transform','translate('+x(i)+' 0)');
 $('#value').setAttribute('cy',y(dice[i]));
 $('#reading').value=dice[i].toFixed(3);
 $('#epochno').textContent=i+1;
 epoch.setAttribute('aria-valuetext','Epoch '+(i+1)+', validation Dice '+dice[i].toFixed(3));
}
epoch.addEventListener('input',chart); chart();
$('#chart').addEventListener('click',e=>{
 const rect=e.currentTarget.getBoundingClientRect();
 epoch.value=1+Math.round(clamp(((e.clientX-rect.left)*600/rect.width-56)/532)*19);chart();
});

// A schematic of inputs, five model families and seven outputs.
let network='';
for(let i=0;i<1981;i++){
 const r=98*Math.sqrt(i/1981),a=i*2.399963;
 network+='<circle cx="'+(107+Math.cos(a)*r).toFixed(1)+'" cy="'+(132+Math.sin(a)*r).toFixed(1)+'" r="1.24" fill="#f5f1e1"/>';
}
for(let j=0;j<5;j++){
 let midY=32+j*50;
 for(let k=0;k<7;k++){
   let end=15+k*39;
   network+='<path d="M188 '+(82+k*17)+' Q238 '+midY+' 332 '+midY+' C420 '+midY+' 463 '+end+' 566 '+end+'" stroke="#b9c1ba" opacity=".44" stroke-width="1" fill="none"/>';
 }
 network+='<rect x="321" y="'+(midY-11)+'" width="22" height="22" rx="4" fill="#ff7245"/>';
}
for(let i=0;i<7;i++)network+='<circle cx="569" cy="'+(15+i*39)+'" r="9" stroke="#f7f3e8" stroke-width="2" fill="#20221f"/>';
$('.net').innerHTML=network;
const scenarios=[
 ['campus','Willow Hospital','0.61 km away'],
 ['park','Riverbend Hospital','1.40 km away'],
 ['valley','No match','Within 10 km']
];
const places=$$('.toggles button');
places.forEach((b,i)=>b.addEventListener('click',()=>{
 places.forEach((t,j)=>t.setAttribute('aria-pressed',j===i));
 const [src,name,dist]=scenarios[i];
 $('.phone img').src='assets/'+src+'.png';
 $('.phone img').alt='WeCare emulator at '+src+'. '+name+'. '+dist+'.';
 $('#hospital').textContent=name;$('#distance').textContent=dist;
}));
const zoom=$('#zoom');
const cbitViews=[
  ['cbit.png?v=2','CBIT Stack Overflow question board with search, topic filters and answer counts.'],
  ['cbit-thread.png','Discussion with a React question, a clarifying comment and a formatted code solution.'],
  ['cbit-mobile.png','Mobile view of the CBIT question board with a search box and filters.']
];
const cbitTabs=$$('.forum-tabs button');
cbitTabs.forEach((button,i)=>button.addEventListener('click',()=>{
  cbitTabs.forEach((other,j)=>other.setAttribute('aria-pressed',String(i===j)));
  $('.preview').dataset.view=i;
  zoom.classList.toggle('mobile-shot',i===2);
  for(const img of $$('.preview img,#zoom img')){
    img.src='assets/'+cbitViews[i][0];
    img.alt=cbitViews[i][1];
  }
}));
if(mobile.matches)cbitTabs[2].click();
[$('#enlarge'),$('.preview')].forEach(el=>el.addEventListener('click',()=>{zoom.showModal();zoom.scrollTop=0}));
zoom.addEventListener('click',ev=>{if(ev.target===zoom)zoom.close()});
let timer;
$('#copyMail').addEventListener('click',async()=>{
  const node=$('.mail a'), status=$('#copied');
  try{await navigator.clipboard.writeText(node.textContent);status.textContent='Email address copied.'}
  catch{const range=new Range(); range.selectNodeContents(node);getSelection().removeAllRanges();getSelection().addRange(range);status.textContent='Email selected. Copy it to your clipboard.'}
  clearTimeout(timer);timer=setTimeout(()=>status.textContent='',3200);
});
