const hero = document.querySelector('.showcase');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const scenes = hero.querySelectorAll('.scene');
const stories = hero.querySelectorAll('.story');
const buttons = hero.querySelectorAll('[aria-pressed]');
const toggle = hero.querySelector('.pause');
let current = 0, paused = motion.matches, timer;
function schedule(){
  clearTimeout(timer);
  if(!paused && !document.hidden) timer = setTimeout(()=>select((current+1)%3),6500);
}
function select(i){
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
  schedule();
}
buttons.forEach((b,i)=>b.onclick=()=>select(i));
toggle.onclick=()=>playState(!paused);
hero.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    select((current+(e.key==='ArrowLeft'?2:1))%3);
    buttons[current].focus();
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
