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

let frame, destination=0, position=0;
function arrange(t){
  scenes.forEach((node,j)=>{
    const offset=((j-t+1.5)%3+3)%3-1.5;
    const distance=Math.abs(offset);
    const amount=Math.min(1,distance);
    const shrink=[1,.73,.81][j]-(.36*amount);
    const lateral=[495,535,525][j]*offset;
    const depth=amount*amount;
    const y=([0,38,23][j])*(1-amount)+28*amount;
    node.setAttribute('transform','translate('+(450+lateral)+' '+(300+y)+') scale('+shrink+' '+(shrink*(1+.09*depth))+') translate(-450 -300)');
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
motion.onchange=()=>playState(motion.matches);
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
  hero.querySelector('.sparks').style.translate='0 '+progress*90+'px';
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
