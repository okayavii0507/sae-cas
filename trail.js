(()=>{
if(!matchMedia('(pointer:fine)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const c=document.body.appendChild(document.createElement('canvas'));c.id='fxTrail';c.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:98';
const x=c.getContext('2d');let pts=[],run=false;
const size=()=>{c.width=innerWidth;c.height=innerHeight};size();addEventListener('resize',size);
function draw(){const now=performance.now();pts=pts.filter(p=>now-p.t<450);x.clearRect(0,0,c.width,c.height);x.lineCap='round';x.shadowColor='#f0b33d';x.shadowBlur=10;
for(let i=1;i<pts.length;i++){const a=1-(now-pts[i].t)/450;x.strokeStyle=`rgba(240,179,61,${a})`;x.lineWidth=5*a+.5;x.beginPath();x.moveTo(pts[i-1].x,pts[i-1].y);x.lineTo(pts[i].x,pts[i].y);x.stroke()}
run=pts.length>0;if(run)requestAnimationFrame(draw)}
addEventListener('pointermove',e=>{pts.push({x:e.clientX,y:e.clientY,t:performance.now()});if(!run){run=true;requestAnimationFrame(draw)}},{passive:true});
})();
