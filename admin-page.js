(()=>{
const nav=document.getElementById('adminNav'),view=document.getElementById('pageView'),list=document.getElementById('pageFields'),blocks=document.getElementById('pageBlocks'),msg=document.getElementById('pageMsg'),save=document.getElementById('pageSave');
let data={edits:{},blocks:[]},items=[];
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
function field(it){
 const o=data.edits[it.key]||{};
 const t=el('textarea',{value:o.text??it.text,rows:it.text.length>70?3:1});
 const l=it.link===null?null:el('input',{value:o.link??it.link,title:'Link address'});
 const h=el('input',{type:'checkbox',checked:!!o.hidden});
 const update=()=>{const n={};if(t.value.trim()&&t.value!==it.text)n.text=t.value;if(l&&l.value!==it.link)n.link=l.value;if(h.checked||!t.value.trim())n.hidden=true;
  if(Object.keys(n).length)data.edits[it.key]=n;else delete data.edits[it.key]};
 [t,l,h].forEach(x=>x&&x.addEventListener('input',update));
 return el('div',{className:'pt-row'},t,...(l?[l]:[]),el('label',{},h,' Delete from page'));
}
function drawBlocks(){
 const places=[['hero','On the cover'],['about','After About'],['college','After Our college'],['domains','After Domains'],['projects','After Projects'],['team','After Team'],['partners','After Partners'],['contact','After Contact']];
 blocks.replaceChildren(...data.blocks.map((b,i)=>{
  const inp=(k,ph,tag='input')=>{const x=el(tag,{value:b[k]||'',placeholder:ph});x.oninput=()=>b[k]=x.value;return x};
  const s=el('select',{},...places.map(([value,textContent])=>el('option',{value,textContent})));s.value=b.place;s.onchange=()=>b.place=s.value;
  return el('div',{className:'pt-row'},s,inp('title','Heading'),inp('body','Text','textarea'),inp('label','Button text (optional)'),inp('url','Button link (optional, https://…)'),
   el('button',{type:'button',className:'admin-secondary',textContent:'Remove block',onclick:()=>{data.blocks.splice(i,1);drawBlocks()}}))}));
}
async function open(){
 save.disabled=true;msg.textContent='Loading…';list.replaceChildren();blocks.replaceChildren();
 const [html,res]=await Promise.all([fetch('/index.html',{cache:'no-store'}).then(r=>r.text()),db.from('site_content').select('value').eq('key','home_page').maybeSingle()]);
 if(res.error){msg.textContent='Could not load saved text: '+res.error.message;return}
 try{data={edits:{},blocks:[],...JSON.parse(res.data?.value||'{}')}}catch(e){msg.textContent='Saved page text is damaged, so saving is off.';return}
 items=PageText.collect(new DOMParser().parseFromString(html,'text/html'));
 const groups={};items.forEach(i=>(groups[i.where]??=[]).push(i));
 list.replaceChildren(...Object.entries(groups).map(([name,g])=>el('details',{},el('summary',{textContent:(name==='hero'?'cover':name)+' ('+g.length+')'}),...g.map(field))));
 drawBlocks();save.disabled=false;msg.textContent='';
}
document.getElementById('pageNav').onclick=()=>{document.querySelectorAll('.admin-view').forEach(v=>v.hidden=v!==view);nav.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.id==='pageNav'));document.getElementById('viewTitle').textContent='Home page text';open()};
nav.addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(b)view.hidden=true});
document.getElementById('pageAdd').onclick=()=>{data.blocks.push({place:'hero'});drawBlocks()};
save.onclick=async()=>{msg.textContent='Saving…';const {error}=await db.from('site_content').upsert({key:'home_page',value:JSON.stringify(data),description:'Used by Home page text. Do not edit here.'},{onConflict:'key'});msg.textContent=error?error.message:'Saved. Reload the website to see it.'};
})();
