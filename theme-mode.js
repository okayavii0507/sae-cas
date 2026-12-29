(()=>{
const root=document.documentElement,btn=document.getElementById('darkMode');
const sync=()=>{const d=root.classList.contains('dark');btn.setAttribute('aria-pressed',d);btn.textContent=d?'Light mode':'Dark mode'};
btn.onclick=()=>{const d=root.classList.toggle('dark');try{localStorage.setItem('sae-theme',d?'dark':'light')}catch(e){}sync()};sync();
// Colours are taken from the banner image
let last='';
function palette(){
 const m=getComputedStyle(document.querySelector('.hero')).backgroundImage.match(/url\("?(.*?)"?\)/);
 if(!m||m[1]===last)return;last=m[1];
 const img=new Image();img.crossOrigin='anonymous';
 img.onload=()=>{try{
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.drawImage(img,0,0,64,64);
  const p=x.getImageData(0,0,64,64).data,bins=Array(36).fill(0),vivid=Array(36).fill(0);
  for(let i=0;i<p.length;i+=4){const r=p[i]/255,g=p[i+1]/255,b=p[i+2]/255,max=Math.max(r,g,b),d=max-Math.min(r,g,b);if(d<.04)continue;
   let h=max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4;const k=Math.floor(((h*60+360)%360)/10);bins[k]+=d;if(d>.25)vivid[k]+=d*d}
  const top=a=>a.indexOf(Math.max(...a));const main=top(bins)*10+5;
  const far=vivid.map((v,k)=>Math.abs((k*10+5-main+540)%360-180)>60?v:0);
  const acc=Math.max(...far)>0?top(far)*10+5:(main+180)%360;
  root.style.setProperty('--hue',main);root.style.setProperty('--brand',`hsl(${main} 60% 24%)`);root.style.setProperty('--accent',`hsl(${acc} 85% 60%)`);
 }catch(e){}};
 img.src=m[1];
}
palette();new MutationObserver(palette).observe(root,{attributes:true,attributeFilter:['style']});
})();
