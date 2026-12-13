const hero = document.querySelector('.showcase');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const scenes = hero.querySelectorAll('.scene');
const stories = hero.querySelectorAll('.story');
const buttons = hero.querySelectorAll('[aria-pressed]');
const toggle = hero.querySelector('.pause');
let current = 0, paused = motion.matches, timer;
function schedule(){
  clearTimeout(timer);
  if(!paused && !document.hidden && !hero.classList.contains("offscreen")) timer = setTimeout(()=>select((current+1)%3),6500);
}
// The far scene travels behind the active pair, fading at the midpoint.
const rail=hero.querySelector('.rail');
const lights=[...rail.querySelectorAll('.ambient')];
const heatLayers=[...rail.querySelectorAll('.heated')];
const embers=rail.querySelectorAll('.sparks');

let frame, destination=0, position=0;
function arrange(t){
  scenes.forEach((node,j)=>{
    const offset=((j-t+1.5)%3+3)%3-1.5;
    const distance=Math.abs(offset);
    const amount=Math.min(1,distance);
    const story=stories[j];
    // Keep the copy anchored while the entire optical assembly travels.
    const fade=Math.max(0,1-distance*2);
    story.style.opacity=fade*fade*(3-2*fade);
    story.style.visibility=fade>0?'visible':'hidden';
    lights[j].setAttribute('opacity',1-amount*amount*(3-2*amount));
    if(j===0){
      const edge=Math.min(1,amount*4);
      heatLayers[0].style.maskImage=edge?'linear-gradient(to bottom,transparent '+(edge*3)+'%,black '+(edge*24)+'%)':'none';
    }
    const angle=5*Math.sin(Math.PI*Math.max(-1,Math.min(1,offset)));
    const shrink=[1,.73,.81][j]-(.36*amount);
    const lateral=[495,535,525][j]*offset;
    const depth=amount*amount;
    const y=([0,38,23][j])*(1-amount)+28*amount;
    node.setAttribute('transform','translate('+(450+lateral)+' '+(300+y)+') rotate('+angle+') scale('+shrink+' '+(shrink*(1+.09*depth))+') translate(-450 -300)');
    node.setAttribute('opacity',Math.max(0,1-.49*amount-1.3*Math.max(0,distance-1)));
  });
}
function roll(i){
  const delta=(i-current+3)%3;
  destination+=delta===2?-1:delta;
  cancelAnimationFrame(frame);
  const start=position, time=performance.now();
  function advance(now){
    const portion=motion.matches?1:Math.min(1,(now-time)/850);
    const eased=portion*portion*(3-2*portion);
    position=start+(destination-start)*eased;
    arrange(position);
    if(portion<1)frame=requestAnimationFrame(advance);
  }
  if(start===destination)arrange(start);
  else frame=requestAnimationFrame(advance);
}
function select(i){
  roll(i);
  current=i;
  buttons.forEach((b,j)=>{
    b.setAttribute('aria-pressed',i===j);
    scenes[j].classList.toggle('active',i===j);
    stories[j].classList.toggle('active',i===j);
    stories[j].setAttribute('aria-hidden',i!==j);
    stories[j].inert=i!==j;
  });
  schedule();
}
function playState(stop){
  paused=stop;
  hero.classList.toggle('still',paused);
  toggle.textContent=paused?'▶':'Ⅱ';
  toggle.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');
  if(paused)shift(0,0);
  schedule();
}
buttons.forEach((b,i)=>b.onclick=()=>select(i));
hero.querySelector('.prev').onclick=()=>select((current+2)%3);
hero.querySelector('.next').onclick=()=>select((current+1)%3);
toggle.onclick=()=>playState(!paused);
hero.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    select((current+(e.key==='ArrowLeft'?2:1))%3);
    buttons[current].focus({preventScroll:true});
  }
});
hero.addEventListener('focusin',e=>{if(e.target.closest('.story'))playState(true)});
function shift(x,y){
  hero.style.setProperty('--dx',x+'px');
  hero.style.setProperty('--dy',y+'px');
}
hero.onpointermove=e=>{
  if(paused || motion.matches || e.pointerType!=='mouse')return;
  const r=hero.getBoundingClientRect();
  shift(((e.clientX-r.left)/r.width-.5)*20,((e.clientY-r.top)/r.height-1)*9);
};
hero.onpointerleave=()=>shift(0,0);
let start;
hero.ontouchstart=e=>start=e.touches[0].clientX;
hero.ontouchend=e=>{
  const dx=e.changedTouches[0].clientX-start;
  if(Math.abs(dx)>55)select((current+(dx>0?2:1))%3);
};
motion.onchange=()=>{playState(motion.matches); if(motion.matches) stopGlide()};
document.addEventListener('visibilitychange',schedule);
select(0);
playState(paused);
if (!document.body.classList.contains('mobile')){
  const narrow=matchMedia('(max-width:700px)');
  const adapt=()=>document.body.classList.toggle('mobile',narrow.matches);
  adapt();
  narrow.addEventListener('change',adapt);
}
const chapters=[...document.querySelectorAll('.showcase ~ section')];
let pending=false;
function camera(){
  pending=false;
  const view=innerHeight, rect=hero.getBoundingClientRect();
  const bounds=chapters.map(section=>section.getBoundingClientRect());
  const travel=Math.max(0,scrollY-hero.offsetTop);
  const progress=motion.matches?0:Math.min(1,travel/rect.height);
  hero.style.translate='0 '+progress*rect.height*.52+'px';
  hero.style.pointerEvents=progress>=1?'none':'';
  hero.inert=progress>=1;
  if(hero.classList.contains('offscreen')!==(progress>=1)){
    hero.classList.toggle('offscreen',progress>=1);
    schedule();
  }
  hero.querySelector('.stories').style.translate='0 '+(-progress*rect.height*.18)+'px';
  rail.style.translate='0 '+(-progress*rect.height*.07-(innerWidth>700&&innerWidth<=1100&&!document.body.classList.contains('mobile')?rail.offsetHeight/2:0))+'px';
  rail.style.scale=1-progress*.14;
  rail.style.opacity=1-progress*.57;
  embers.forEach(el=>el.style.translate='0 '+progress*90+'px');
  chapters.forEach((section,index)=>{
    const box=bounds[index];
    const phase=motion.matches||!scrollY?0:Math.max(-1,Math.min(1,(box.top+box.height/2-view/2)/((view+box.height)/2)));
    const amount=Math.min(1,scrollY/270);
    const depth=phase*amount*(innerWidth<701?14:30);
    section.style.setProperty('--cards',depth+'px');
    section.style.setProperty('--float',(-depth*.35)+'px');
  });
}
function queueCamera(){
  if(!pending){pending=true;requestAnimationFrame(camera)}
}
addEventListener('scroll',queueCamera,{passive:true});
addEventListener('resize',queueCamera);
motion.addEventListener('change',queueCamera);
camera();

// A moving displacement field refracts existing pixels. Neutral grey gives zero displacement.
function installRefraction(){
  const svg=rail.querySelector('svg');

  const ns='http://www.w3.org/2000/svg';
  const filter=document.createElementNS(ns,'filter');
  const put=(node,attrs)=>{for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node};
  const add=(type,attrs)=>filter.appendChild(put(document.createElementNS(ns,type),attrs));
  put(filter,{id:'refract',filterUnits:'userSpaceOnUse',x:0,y:0,width:900,height:1200,'color-interpolation-filters':'sRGB'});
  const field=document.createElement('canvas');
  field.width=160;field.height=240;
  const ctx=field.getContext('2d');
  const pixels=ctx.createImageData(160,240);
  for(let y=0;y<240;y++)for(let x=0;x<160;x++){
    const at=4*(y*160+x),v=y*Math.PI/60;
    const wave=x*.65+1.7*Math.sin(v*4+x*.25)+.55*Math.sin(x*.73-v*7);
    pixels.data[at]=128+77*Math.sin(wave)+31*Math.cos(x*1.3-v*3);
    pixels.data[at+1]=128+28*Math.cos(v*6+x*.3);
    pixels.data[at+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  add('feImage',{href:field.toDataURL(),x:0,y:0,width:900,height:1200,preserveAspectRatio:'none',result:'air'});
  const offset=add('feOffset',{in:'air',dy:0,result:'moving',height:600,width:900,x:0,y:0});
  const shade=ctx.createLinearGradient(0,0,0,240);
  [[0,1],[.3,1],[.54,.67],[.72,.08],[.83,.18],[.9,1],[1,1]].forEach(([p,a])=>shade.addColorStop(p,'rgba(128,128,128,'+a+')'));
  ctx.clearRect(0,0,160,240);ctx.fillStyle=shade;ctx.fillRect(0,0,160,240);
  add('feImage',{href:field.toDataURL(),x:0,y:0,width:900,height:600,preserveAspectRatio:'none',result:'strength'});
  add('feComposite',{in:'strength',in2:'moving',operator:'over',result:'map'});
  add('feDisplacementMap',{in:'SourceGraphic',in2:'map',scale:5.5,xChannelSelector:'R',yChannelSelector:'G'});
  svg.querySelector('defs').append(filter);
  let previous=0;
  function tick(now){
    if(!paused&&!motion.matches&&!hero.classList.contains('offscreen')){
      if(now-previous>40){
        offset.setAttribute('dy',-(now*.046%600));
        heatLayers.forEach((layer,j)=>{
          const strength=Number(lights[j].getAttribute('opacity'));
          if(strength>0 && !layer.hasAttribute('filter'))layer.setAttribute('filter','url(#refract)');
          if(!strength && layer.hasAttribute('filter'))layer.removeAttribute('filter');
        });
        previous=now;
      }
    }else heatLayers.forEach(layer=>layer.removeAttribute('filter'));
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
installRefraction();

const bridge=document.querySelector('.bridge');
const ignition=bridge.querySelector('button');
const collection=document.getElementById('collection');
const products=[...collection.querySelectorAll('article')];
let journey, pendingLights=[];
function stopGlide(){cancelAnimationFrame(journey)}
for(const event of ['wheel','touchstart','keydown'])addEventListener(event,stopGlide,{passive:true});
ignition.onclick=()=>{
  stopGlide();
  pendingLights.forEach(clearTimeout);
  bridge.classList.remove('active');
  products.forEach(p=>p.classList.remove('lit'));
  void bridge.offsetWidth;
  bridge.classList.add('active');
  sendPulse();
  const initial=scrollY,target=collection.getBoundingClientRect().top+initial+collection.querySelector("small").offsetTop-document.querySelector("header").offsetHeight-34;
  const began=performance.now();
  function glide(now){
    const t=motion.matches?1:Math.max(0,Math.min(1,(now-began-180)/1150));
    window.scrollTo(0,initial+(target-initial)*(.5-.5*Math.cos(t*Math.PI)));
    if(t<1)journey=requestAnimationFrame(glide);
  }
  journey=requestAnimationFrame(glide);
  const cols=document.body.classList.contains('mobile')?2:5;
  pendingLights=products.map((product,i)=>{
    const ripple=Math.abs(i%cols-(cols-1)/2)*115+Math.floor(i/cols)*170;
    return setTimeout(()=>product.classList.add('lit'),motion.matches?0:850+ripple);
  });
};

// Route the pulse to actual card centres, including the two-column layout.
function sendPulse(){
  collection.querySelector('.pulse')?.remove();
  if(motion.matches)return;
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','pulse');
  svg.setAttribute('aria-hidden','true');
  const box=collection.getBoundingClientRect();
  const count=document.body.classList.contains('mobile')?2:5;
  const centre=box.width/2;
  const y=products[0].getBoundingClientRect().top-box.top-20;
  const bend=innerWidth<701?25:46;
  for(const product of products.slice(0,count)){
    const card=product.getBoundingClientRect();
    const x=card.left-box.left+card.width/2;
    const dir=Math.sign(x-centre);
    const path=document.createElementNS(ns,'path');
    path.setAttribute('d','M'+centre+' 84 V'+(y-bend)+' l'+dir*bend+' '+bend+' H'+x+' v40');
    path.setAttribute('pathLength','1');
    path.style.animationDuration=(.72+Math.abs(x-centre)/box.width*.55)+'s';
    svg.appendChild(path);
  }
  collection.appendChild(svg);
  setTimeout(()=>svg.remove(),1700);
}
