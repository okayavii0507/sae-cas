const $=id=>document.getElementById(id);
const audio=$('bgAudio'), panel=$('settingsPanel'), backdrop=$('settingsBackdrop');
$('year').textContent=new Date().getFullYear();
const nav=$('mainNav');
$('menuToggle').addEventListener('click',()=>nav.classList.toggle('open'));
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));
function settings(open){panel.classList.toggle('open',open);backdrop.classList.toggle('open',open);document.body.style.overflow=open?'hidden':''}
$('settingsOpen').addEventListener('click',()=>settings(true));
$('settingsClose').addEventListener('click',()=>settings(false));
backdrop.addEventListener('click',()=>settings(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape')settings(false)});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cfg=window.SAE_CAS_CONFIG||{};
const configured=cfg.supabaseUrl&&cfg.supabaseAnonKey&&!cfg.supabaseUrl.includes('YOUR-')&&!cfg.supabaseAnonKey.includes('YOUR_');
const db=configured&&window.supabase?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
async function rows(table,order='created_at'){
 if(!db)return [];
 let q=db.from(table).select('*');
 if(order)q=q.order(order,{ascending:order!=='published_at',nullsFirst:false});
 const {data,error}=await q;
 if(error){console.warn('SAE CAS content feed:',table,error.message);return []}
 return data||[];
}
function setText(selector,value){const el=document.querySelector(selector);if(el&&value!==undefined&&value!==null&&value!=='')el.textContent=value}
async function loadPublicContent(){
 if(!db)return;
 const [notices,events,projects,team,partners,domains,copy,settings]=await Promise.all([
  rows('notices','published_at'),rows('events','date'),rows('projects','created_at'),
  rows('team_members','sort_order'),rows('partners','sort_order'),rows('domains','sort_order'),
  rows('site_content','key'),rows('site_settings','key')
 ]);
 const c=Object.fromEntries(copy.map(x=>[x.key,x.value]));
 const s=Object.fromEntries(settings.map(x=>[x.key,x.value]));
 // Website copy fields are maintained in Admin > Website content.
 if(c.hero_title)setText('.hero h1',c.hero_title);
 if(c.hero_subtitle)setText('.hero-lede',c.hero_subtitle);
 if(c.about_lead)setText('.about-text .lead',c.about_lead);
 if(c.about_body)setText('.about-text p:not(.lead)',c.about_body);
 if(c.contact_heading)setText('.contact-card h3',c.contact_heading);
 if(c.contact_city)setText('.contact-card p',c.contact_city);
 if(s.contact_email){const a=document.querySelector('.contact-link');if(a){a.href='mailto:'+s.contact_email;a.childNodes[0].textContent=s.contact_email+' ';}}
 if(s.instagram_url){const a=document.querySelector('.social-row a[aria-label="Instagram"]');if(a)a.href=s.instagram_url;}
 if(s.linkedin_url){const a=document.querySelector('.social-row a[aria-label="LinkedIn"]');if(a)a.href=s.linkedin_url;}
 if(s.club_name)setText('.brand-copy strong',s.club_name);
 if(s.desktop_background_url){document.documentElement.style.setProperty('--desktop-hero-image',`url('${s.desktop_background_url}')`);document.body.classList.add('has-desktop-hero-image');}
 if(s.announcement){const b=document.createElement('div');b.className='fx-announce';b.textContent=s.announcement;document.getElementById('top').after(b)}
 (s.hidden_sections||'').split(',').filter(Boolean).forEach(id=>{const el=document.getElementById(id);if(el)el.hidden=true;document.querySelectorAll(`a[href="#${id}"]`).forEach(a=>a.hidden=true)});
 // Domains are fully replaceable from the console.
 if(domains.length){const grid=document.querySelector('.domain-grid');grid.innerHTML=domains.map((d,i)=>`<article class="domain-card"><div class="domain-top"><span>${esc(d.eyebrow||'DOMAIN '+String(i+1).padStart(2,'0'))}</span><span>↗</span></div><div class="domain-icon">${esc(d.icon||'⌘')}</div><h3>${esc(d.title)}</h3><p>${esc(d.description)}</p><div class="domain-line"></div></article>`).join('');}
 if(notices.length){const grid=$('noticeGrid');grid.innerHTML=notices.slice(0,6).map((n,i)=>`<article class="notice-card ${i===0?'notice-main':''}"><div class="notice-meta"><span>${esc(n.category||'CLUB UPDATE')}</span><time>${esc(n.published_at||'LATEST')}</time></div><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>${n.pdf_url?`<button class="notice-pdf-open" type="button" data-pdf-url="${esc(n.pdf_url)}" data-pdf-title="${esc(n.title)}">View attached PDF ↗</button>`:''}<span class="notice-foot">SAE CAS / OFFICIAL BULLETIN</span></article>`).join('');}
 if(events.length){$('eventList').innerHTML=events.slice(0,8).map(e=>`<article class="event-item"><span class="event-date">${esc(e.date||'UPCOMING')}<br>${esc(e.time||'')}</span><div><h3>${esc(e.title)}</h3><p>${esc(e.venue||'')} ${e.venue&&e.description?' • ':''}${esc(e.description||'')}</p>${e.registration_url?`<a class="under-link" href="${esc(e.registration_url)}" target="_blank" rel="noopener">Event details ↗</a>`:''}</div><span class="event-arrow">↗</span></article>`).join('');}
 if(projects.length){const feature=projects[0];const mini=document.querySelector('.project-mini-grid');mini.innerHTML=projects.slice(1,4).map(p=>`<article><span>${esc(p.domain||'PROJECT')}</span><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></article>`).join('');const info=document.querySelector('.project-info');if(info){info.querySelector('h3').textContent=feature.title;info.querySelector('p').textContent=feature.summary||'';info.querySelector('.project-tag').textContent=feature.domain||'FEATURED PROJECT';}}
 if(team.length){const wrap=document.querySelector('.team-note');if(wrap){wrap.outerHTML=`<div class="team-public-wrap"><div class="team-public-heading"><h3>Meet the team</h3><p>Club leadership, faculty coordinators and domain teams.</p></div><div class="team-roster">${team.slice(0,12).map(m=>`<article class="member-card">${m.photo_url?`<img src="${esc(m.photo_url)}" alt="${esc(m.name)}">`:`<div class="member-placeholder">${esc((m.name||'S').slice(0,1).toUpperCase())}</div>`}<h4>${esc(m.name)}</h4><p>${esc(m.role)}${m.branch_year?' • '+esc(m.branch_year):''}</p>${m.bio?`<p class="member-bio">${esc(m.bio)}</p>`:''}${m.linkedin_url?`<a href="${esc(m.linkedin_url)}" target="_blank" rel="noopener">LinkedIn ↗</a>`:''}</article>`).join('')}</div></div>`;}}
 if(partners.length){const side=document.querySelector('.partner-side');if(side){side.innerHTML=`<div class="partner-orbit">SAE<br><b>CAS</b></div><div class="partner-logos">${partners.map(p=>p.logo_url?`<a href="${esc(p.website_url||'#')}" target="_blank" rel="noopener"><img class="partner-logo" src="${esc(p.logo_url)}" alt="${esc(p.name)}"></a>`:`<span class="partner-name">${esc(p.name)}</span>`).join('')}</div>`;}}
 // The public page's visible content now uses published Supabase records when present.
 // Starter copy remains as a graceful fallback until the first records are published.
}
loadPublicContent();
const pdfViewer=document.createElement('div');pdfViewer.className='pdf-viewer';pdfViewer.hidden=true;pdfViewer.innerHTML='<div class="pdf-viewer-panel"><div class="pdf-viewer-head"><strong id="pdfViewerTitle">Notice attachment</strong><button type="button" id="pdfViewerClose" aria-label="Close PDF">✕</button></div><iframe id="noticePdfFrame" title="Notice PDF viewer" referrerpolicy="no-referrer"></iframe></div>';document.body.append(pdfViewer);document.addEventListener('click',e=>{const b=e.target.closest('[data-pdf-url]');if(!b)return;const url=b.dataset.pdfUrl;if(!/^https:\/\//i.test(url))return;document.getElementById('pdfViewerTitle').textContent=b.dataset.pdfTitle||'Notice attachment';document.getElementById('noticePdfFrame').src=url+'#toolbar=0&navpanes=0&scrollbar=1';pdfViewer.hidden=false;document.body.style.overflow='hidden'});document.getElementById('pdfViewerClose').addEventListener('click',()=>{pdfViewer.hidden=true;document.getElementById('noticePdfFrame').src='about:blank';document.body.style.overflow=''});pdfViewer.addEventListener('click',e=>{if(e.target===pdfViewer)document.getElementById('pdfViewerClose').click()});

const revealTargets=document.querySelectorAll('.domain-card,.principles article,.project-mini-grid article,.notice-card,.team-note');
if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('in-view');observer.unobserve(entry.target)}}),{threshold:.12});revealTargets.forEach(el=>{el.classList.add('reveal');observer.observe(el)})}

const npClose=Object.assign(document.createElement('button'),{className:'np-close',textContent:'Stop Music ■'});npClose.setAttribute('aria-label','Turn music off');$('nowPlaying').append(npClose);npClose.addEventListener('click',e=>{e.stopPropagation();if(!stopped){stopped=true;audio.pause();audio.removeAttribute('src');audio.load();$('stopMusic').textContent='Play again';$('stopMusic').classList.add('play-again');$('musicStatus').textContent='Music is stopped. It will stay stopped until you press Play again.'}$('nowPlaying').classList.remove('visible')});
const npBar=document.createElement('div');npBar.className='np-progress';npBar.innerHTML='<i></i>';$('nowPlaying').insertBefore(npBar,npClose);audio.addEventListener('timeupdate',()=>{npBar.firstChild.style.width=(audio.currentTime/audio.duration*100||0)+'%'});
