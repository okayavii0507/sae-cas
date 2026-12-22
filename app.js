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
 if(s.announcement){const b=document.createElement('div');b.className='fx-announce';b.textContent=s.announcement;document.getElementById('top').after(b)}
 (s.hidden_sections||'').split(',').filter(Boolean).forEach(id=>{const el=document.getElementById(id);if(el)el.hidden=true;document.querySelectorAll(`a[href="#${id}"]`).forEach(a=>a.hidden=true)});
 // Domains are fully replaceable from the console.
 if(domains.length){const grid=document.querySelector('.domain-grid');grid.innerHTML=domains.map((d,i)=>`<article class="domain-card"><div class="domain-top"><span>${esc(d.eyebrow||'DOMAIN '+String(i+1).padStart(2,'0'))}</span><span>↗</span></div><div class="domain-icon">${esc(d.icon||'⌘')}</div><h3>${esc(d.title)}</h3><p>${esc(d.description)}</p><div class="domain-line"></div></article>`).join('');}
 if(notices.length){const grid=$('noticeGrid');grid.innerHTML=notices.slice(0,6).map((n,i)=>`<article class="notice-card ${i===0?'notice-main':''}"><div class="notice-meta"><span>${esc(n.category||'CLUB UPDATE')}</span><time>${esc(n.published_at||'LATEST')}</time></div><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p><span class="notice-foot">SAE CAS / OFFICIAL BULLETIN</span></article>`).join('');}
 if(events.length){$('eventList').innerHTML=events.slice(0,8).map(e=>`<article class="event-item"><span class="event-date">${esc(e.date||'UPCOMING')}<br>${esc(e.time||'')}</span><div><h3>${esc(e.title)}</h3><p>${esc(e.venue||'')} ${e.venue&&e.description?' • ':''}${esc(e.description||'')}</p>${e.registration_url?`<a class="under-link" href="${esc(e.registration_url)}" target="_blank" rel="noopener">Event details ↗</a>`:''}</div><span class="event-arrow">↗</span></article>`).join('');}
 if(projects.length){const feature=projects[0];const mini=document.querySelector('.project-mini-grid');mini.innerHTML=projects.slice(1,4).map(p=>`<article><span>${esc(p.domain||'PROJECT')}</span><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></article>`).join('');const info=document.querySelector('.project-info');if(info){info.querySelector('h3').textContent=feature.title;info.querySelector('p').textContent=feature.summary||'';info.querySelector('.project-tag').textContent=feature.domain||'FEATURED PROJECT';}}
 if(team.length){const wrap=document.querySelector('.team-note');if(wrap){wrap.innerHTML=`<div><h3>Meet the team</h3><p>Club leadership and domain teams.</p></div><div class="team-roster">${team.slice(0,9).map(m=>`<article class="member-card">${m.photo_url?`<img src="${esc(m.photo_url)}" alt="${esc(m.name)}">`:''}<h4>${esc(m.name)}</h4><p>${esc(m.role)}${m.branch_year?' • '+esc(m.branch_year):''}</p>${m.linkedin_url?`<a href="${esc(m.linkedin_url)}" target="_blank" rel="noopener">LinkedIn ↗</a>`:''}</article>`).join('')}</div>`;}}
 if(partners.length){const side=document.querySelector('.partner-side');if(side){side.innerHTML=`<div class="partner-orbit">SAE<br><b>CAS</b></div><div class="partner-logos">${partners.map(p=>p.logo_url?`<a href="${esc(p.website_url||'#')}" target="_blank" rel="noopener"><img class="partner-logo" src="${esc(p.logo_url)}" alt="${esc(p.name)}"></a>`:`<span class="partner-name">${esc(p.name)}</span>`).join('')}</div>`;}}
 // The public page's visible content now uses published Supabase records when present.
 // Starter copy remains as a graceful fallback until the first records are published.
}
loadPublicContent();

// Playlist is read from the admin console in track_number order. Visitors cannot skip tracks.
let playlist=[],trackIndex=0,stopped=false,attempted=false,playbackStarted=false;
const fallbackPlaylist=Array.from({length:35},(_,i)=>({file_url:`/music/track-${String(i+1).padStart(2,'0')}.mp3`,title:`Track ${String(i+1).padStart(2,'0')}`,artist:'Artist information unavailable',album:'',cover_url:'/assets/cas-mark.svg'}));
function showTrack(t){
 const title=t.title||`Track ${String(trackIndex+1).padStart(2,'0')}`;
 const artist=t.artist||'Artist information unavailable';
 const album=t.album||'';
 const cover=t.cover_url||'/assets/cas-mark.svg';
 $('trackTitle').textContent=title;$('trackArtist').textContent=artist;$('trackAlbum').textContent=album;
 $('trackCover').src=cover;$('trackCover').alt=`${album||title} album cover`;
 $('settingsTrackTitle').textContent=title;$('settingsTrackArtist').textContent=artist;$('settingsTrackAlbum').textContent=album;
 $('settingsTrackCover').src=cover;$('settingsTrackCover').alt=`${album||title} album cover`;
 $('nowPlaying').classList.add('visible');
}
async function loadPlaylist(){
 if(db){
  const off=await db.from('site_settings').select('value').eq('key','music_enabled').maybeSingle();
  if(off.data?.value==='false'){stopped=true;$('musicStatus').textContent='Background music is disabled by the club.';$('stopMusic').textContent='Music disabled';$('stopMusic').disabled=true;return}
  const {data,error}=await db.from('music_tracks').select('*').eq('is_enabled',true).order('track_number',{ascending:true});
  if(!error&&data?.length)playlist=data.map(t=>({file_url:t.file_url,title:t.title,artist:t.artist,album:t.album,cover_url:t.cover_url}));
 }
 if(!playlist.length)playlist=fallbackPlaylist;
}
async function playCurrent(){
 if(stopped||!playlist.length)return;
 const t=playlist[trackIndex];if(!t)return;
 showTrack(t);audio.src=t.file_url;
 try{await audio.play();playbackStarted=true;$('musicStatus').textContent='Playing the club soundtrack in its published order.';$('stopMusic').textContent='Stop music';$('stopMusic').classList.remove('play-again')}
 catch(e){$('musicStatus').textContent='Your browser blocked automatic audio. Press Play again to start the soundtrack.';$('stopMusic').textContent='Play again';$('stopMusic').classList.add('play-again')}
}
audio.addEventListener('ended',()=>{if(stopped)return;trackIndex=(trackIndex+1)%playlist.length;playCurrent()});
audio.addEventListener('playing',()=>{attempted=true;playbackStarted=true;showTrack(playlist[trackIndex]);$('musicStatus').textContent='Playing the club soundtrack in its published order.';$('stopMusic').textContent='Stop music';$('stopMusic').classList.remove('play-again')});
let fails=0;
audio.addEventListener('error',()=>{if(!stopped&&++fails<playlist.length){trackIndex=(trackIndex+1)%playlist.length;setTimeout(()=>{if(!stopped)playCurrent()},350)}else if(!stopped){$('musicStatus').textContent='The audio file could not be played. Check its URL in Admin → Music playlist.'}});
function attemptStart(){if(!stopped&&!attempted&&audio.paused)playCurrent()}
loadPlaylist().then(()=>{
 if(stopped)return;
 window.addEventListener('click',attemptStart,{once:true});window.addEventListener('keydown',attemptStart,{once:true});
 window.addEventListener('load',()=>{setTimeout(()=>{if(!stopped)attemptStart()},1800)});
});
$('stopMusic').addEventListener('click',async()=>{
 if(stopped){stopped=false;fails=0;attempted=true;$('stopMusic').disabled=false;$('musicStatus').textContent='Starting the soundtrack…';await playCurrent();return;}
 stopped=true;audio.pause();audio.removeAttribute('src');audio.load();$('stopMusic').textContent='Play again';$('stopMusic').classList.add('play-again');$('musicStatus').textContent='Music is stopped. It will stay stopped until you press Play again.';$('nowPlaying').classList.remove('visible');
});
const revealTargets=document.querySelectorAll('.domain-card,.principles article,.project-mini-grid article,.notice-card,.team-note');
if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('in-view');observer.unobserve(entry.target)}}),{threshold:.12});revealTargets.forEach(el=>{el.classList.add('reveal');observer.observe(el)})}

const npClose=Object.assign(document.createElement('button'),{className:'np-close',textContent:'Stop Music ■'});npClose.setAttribute('aria-label','Turn music off');$('nowPlaying').append(npClose);npClose.addEventListener('click',e=>{e.stopPropagation();if(!stopped){stopped=true;audio.pause();audio.removeAttribute('src');audio.load();$('stopMusic').textContent='Play again';$('stopMusic').classList.add('play-again');$('musicStatus').textContent='Music is stopped. It will stay stopped until you press Play again.'}$('nowPlaying').classList.remove('visible')});
const npBar=document.createElement('div');npBar.className='np-progress';npBar.innerHTML='<i></i>';$('nowPlaying').insertBefore(npBar,npClose);audio.addEventListener('timeupdate',()=>{npBar.firstChild.style.width=(audio.currentTime/audio.duration*100||0)+'%'});
