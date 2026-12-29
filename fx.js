(()=>{
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cards='.domain-card,.principles article,.project-mini-grid article,.notice-card,.event-item,.member-card';
const bar=document.body.appendChild(Object.assign(document.createElement('div'),{className:'fx-bar'}));
const links=[...document.querySelectorAll('#mainNav a[href^="#"]')];
addEventListener('scroll',()=>{
 bar.style.transform=`scaleX(${scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)})`;
 let here;links.forEach(a=>{const s=document.querySelector(a.getAttribute('href'));if(s&&s.getBoundingClientRect().top<innerHeight*.4)here=a});
 links.forEach(a=>a.classList.toggle('fx-here',a===here));
},{passive:true});
function light(e){const c=e.target.closest(cards);if(!c)return;c.classList.add('fx-card');const r=c.getBoundingClientRect();c.style.setProperty('--x',e.clientX-r.left+'px');c.style.setProperty('--y',e.clientY-r.top+'px')}
addEventListener('pointermove',light,{passive:true});
addEventListener('pointerdown',e=>{
 light(e);if(calm)return;
 for(let i=0;i<7;i++){const s=document.body.appendChild(Object.assign(document.createElement('i'),{className:'fx-spark'}));
  s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';const a=i*51+Math.random()*25;
  s.animate([{transform:`rotate(${a}deg) translateY(0)`,opacity:1},{transform:`rotate(${a}deg) translateY(-34px) scaleY(.3)`,opacity:0}],{duration:480,easing:'ease-out'}).onfinish=()=>s.remove();}
},{passive:true});
const d=document.body.appendChild(document.createElement('dialog'));d.className='fx-notice';
d.innerHTML='<h3></h3><p></p><button data-share>Share notice</button><button data-x>Close</button>';
addEventListener('click',e=>{const n=e.target.closest('.notice-card');if(!n||e.target.closest('a,button'))return;d.querySelector('h3').textContent=n.querySelector('h3')?.textContent||'';d.querySelector('p').textContent=n.querySelector('p')?.textContent||'';d.querySelector('[data-share]').textContent='Share notice';d.showModal()});
d.addEventListener('click',async e=>{
 if(e.target===d||e.target.matches('[data-x]'))return d.close();
 if(!e.target.matches('[data-share]'))return;
 const text=d.querySelector('h3').textContent+'\n'+d.querySelector('p').textContent;
 try{if(navigator.share)await navigator.share({text,url:location.href});else{await navigator.clipboard.writeText(text+'\n'+location.href);e.target.textContent='Copied'}}catch{}
});
})();
