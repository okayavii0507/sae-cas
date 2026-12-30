// Home page text editing: shared by the public page and the admin console
window.PageText=(()=>{
const SKIP='#cvNow,#settingsPanel,.a11y,.menu-toggle,#mainNav .settings-trigger,.music-feature,#musicNow,.music-controls,#year,svg,script';
const own=el=>[...el.childNodes].filter(n=>!(n.nodeType===1&&/^[↗→↓]$/.test(n.textContent.trim())));
const read=el=>own(el).map(n=>n.nodeName==='BR'?'\n':n.textContent).join('').replace(/[ \t]+/g,' ').trim();
function collect(doc){
 const seen={},out=[];
 doc.querySelectorAll('body *').forEach(el=>{
  if(el.closest(SKIP))return;
  const inline=[...el.children].every(c=>/^(EM|BR)$/.test(c.tagName)||/^[↗→↓]$/.test(c.textContent.trim()));
  const loose=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
  if(!(inline||loose)||/^(EM|BR)$/.test(el.tagName))return;
  // text that sits beside other elements (e.g. the figures strip)
  let target=el;
  if(!inline){const n=[...el.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());target=doc.createElement('span');n.replaceWith(target);target.append(n)}
  const text=read(target);if(!text||/^[↗→↓✳●]$/.test(text))return;
  const area=el.closest('section[id],.hero,.stats,header,footer,.topline');
  const where=area?(area.id||area.classList[0]):'page';
  const base=where+'|'+target.tagName+'|'+text.slice(0,60);
  seen[base]=(seen[base]||0)+1;
  out.push({key:base+'|'+seen[base],where,text,el:target,link:target.tagName==='A'?target.getAttribute('href'):null});
 });
 return out;
}
const safeUrl=u=>/^(https?:|mailto:|tel:|#|\/)/i.test(u||'');
function apply(doc,items,data){
 items.forEach(it=>{const o=data.edits?.[it.key];if(!o)return;
  if(o.hidden){it.el.hidden=true;return}
  if(o.text){const arrows=[...it.el.children].filter(c=>/^[↗→↓]$/.test(c.textContent.trim()));
   const nodes=o.text.split('\n').flatMap((t,i)=>i?[doc.createElement('br'),t]:[t]);
   it.el.replaceChildren(...nodes,...(arrows.length?[' ',...arrows]:[]))}
  if(o.link&&safeUrl(o.link))it.el.setAttribute('href',o.link);
 });
 [...(data.blocks||[])].reverse().forEach(b=>{
  const add=(p,tag,t,c)=>{if(!t)return;const e=doc.createElement(tag);e.textContent=t;if(c)e.className=c;p.append(e);return e};
  const hero=b.place==='hero';const box=doc.createElement(hero?'div':'section');box.className=hero?'custom-hero':'section custom-block';
  const inner=hero?box:box.appendChild(Object.assign(doc.createElement('div'),{className:'shell'}));
  add(inner,'h2',b.title,'section-title');add(inner,'p',b.body);
  if(safeUrl(b.url)){const a=add(inner,'a',b.label||'Read more','btn');a.href=b.url}
  if(hero)doc.querySelector('.hero-copy')?.append(box);else doc.getElementById(b.place)?.after(box);
 });
}
return{collect,apply};
})();
if(!document.getElementById('adminApp')){
 const items=PageText.collect(document);
 addEventListener('load',async()=>{
  const c=window.SAE_CAS_CONFIG||{};if(!window.sbClient)return;
  await window.contentReady;
  const {data}=await window.sbClient.from('site_content').select('value').eq('key','home_page').maybeSingle();
  try{if(data?.value)PageText.apply(document,items,JSON.parse(data.value))}catch(e){console.warn('Page text',e)}
 });
}
