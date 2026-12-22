(()=>{
'use strict';
const $=id=>document.getElementById(id), audio=$('bgAudio'), box=$('bgmBox');
const cfg=window.SAE_CAS_CONFIG||{}, db=window.supabase&&cfg.supabaseUrl?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
const NOTE='/assets/cas-mark.svg';
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const SHUF=svg('<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>');
const REP=svg('<path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3"/>');
const REP1=REP.replace('</svg>','<path d="M11 10h1v4"/></svg>');
let tracks=[],index=0,started=false,stopped=false,dismissed=false,shuffle=false,repeat='all',order=[],seeking=false,failed=0;
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const q=s=>box.querySelector(s), cover=q('.cover');
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function fmt(v){return Number.isFinite(v)?`${Math.floor(v/60)}:${String(Math.floor(v%60)).padStart(2,'0')}`:'0:00'}
function emit(){window.dispatchEvent(new CustomEvent('sae-music'))}
function setStatus(t){$('musicNow').textContent=t;$('musicStatus').textContent=t}
function paint(){
 q('.pp').textContent=audio.paused?'▶':'Ⅱ';
 q('.shf').classList.toggle('on',shuffle);q('.shf').innerHTML=SHUF;
 q('.rp').classList.toggle('on',repeat!=='off');q('.rp').innerHTML=repeat==='one'?REP1:REP;
 const mini=box.classList.contains('min'),full=box.classList.contains('full');
 q('.mm').textContent=mini?'□':'—';q('.ex').textContent=full?'↙':'□';
 q('.mm').title=mini?'Restore':'Minimise';q('.ex').title=full?'Restore size':'Expand';
}
function makeOrder(){
 order=tracks.map((_,i)=>i);
 if(shuffle){for(let k=order.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[order[k],order[j]]=[order[j],order[k]]}
 order.splice(order.indexOf(index),1);order.unshift(index)}
}
function step(d){return order[(order.indexOf(index)+d+order.length)%order.length]}
function showTrack(t){
 cover.src=t.cover_url||NOTE;cover.onerror=()=>{cover.onerror=null;cover.src=NOTE};
 q('.mt').textContent=t.title||'Untitled';q('.ma').textContent=[t.artist,t.album].filter(Boolean).join(' · ');q('.mn').textContent=`Track ${index+1} of ${tracks.length}`;
 $('settingsTrackCover').src=t.cover_url||NOTE;$('settingsTrackTitle').textContent=t.title||'Untitled';$('settingsTrackArtist').textContent=t.artist||'Artist information unavailable';$('settingsTrackAlbum').textContent=t.album||'';
 let n=$('cvNow');n.querySelector('img').src=t.cover_url||NOTE;n.querySelector('img').onerror=()=>n.querySelector('img').src=NOTE;
 n.querySelector('b').textContent=t.title||'Untitled';n.querySelector('span').textContent=t.artist||'';n.querySelector('.cv-album').textContent=t.album||'';n.classList.add('show');clearTimeout(window.saeNowTimer);window.saeNowTimer=setTimeout(()=>n.classList.remove('show'),6500);
 box.title=[t.title,t.artist].filter(Boolean).join(' — ');
 if('mediaSession'in navigator&&window.MediaMetadata){try{navigator.mediaSession.metadata=new MediaMetadata({title:t.title||'',artist:t.artist||'SAE CAS',album:t.album||'',artwork:t.cover_url?[{src:t.cover_url,sizes:'512x512'}]:[]})}catch(e){}}
 [...q('.list').children].forEach((b,i)=>b.classList.toggle('on',i===index));
 [...$('musicTrackList').querySelectorAll('.music-row')].forEach((r,i)=>{r.classList.toggle('on',i===index);const b=r.querySelector('button');if(b)b.textContent=i===index&&!audio.paused?'Ⅱ Pause':'▶ Play'});
}
function visibility(){box.style.display=started&&!dismissed?'':'none';if(started&&!dismissed)place()}
async function load(k,autoplay=true){
 if(!tracks.length)return;
 index=(k+tracks.length)%tracks.length;failed=0;const t=tracks[index];audio.src=t.file_url;showTrack(t);
 q('.bar').value=0;q('.cur').textContent=q('.dur').textContent='0:00';paint();
 if(autoplay){try{await audio.play();started=true;stopped=false;visibility();setStatus(`Now playing: ${t.title||'Untitled'}`)}catch(e){setStatus('Your browser blocked playback. Press Play again to start.');}}
 emit();
}
function start(){if(!tracks.length)return;stopped=false;dismissed=false;started=true;if(!audio.src)load(index,true);else audio.play().then(()=>{setStatus(`Now playing: ${tracks[index].title||'Untitled'}`);paint()}).catch(()=>setStatus('Press Play again to start the music.'));visibility()}
function stop(){stopped=true;started=false;audio.pause();audio.removeAttribute('src');audio.load();dismissed=false;visibility();setStatus('Music is stopped. It will stay stopped until you press Play again.');$('stopMusic').textContent='Play again';$('musicStop').textContent='▶ Play again';$('cvNow').classList.remove('show');paint();emit()}
function tick(){if(seeking)return;q('.cur').textContent=fmt(audio.currentTime);q('.dur').textContent=fmt(audio.duration);q('.bar').value=Number.isFinite(audio.duration)&&audio.duration>0?Math.round(audio.currentTime/audio.duration*1000):0}
function renderList(){
 $('musicTrackList').innerHTML=tracks.length?tracks.map((t,i)=>`<article class="music-row" data-track="${i}"><img src="${t.cover_url||NOTE}" alt="Album cover" onerror="this.src='${NOTE}'"><div><b>${i+1}. ${esc(t.title||'Untitled')}</b><small>${esc([t.artist,t.album].filter(Boolean).join(' · '))}</small></div><button type="button" data-play-track="${i}">▶ Play</button></article>`).join(''):'<div class="music-empty">The club soundtrack is not available right now.</div>';
 q('.list').innerHTML=tracks.map((t,i)=>`<button type="button" data-player-track="${i}">${i+1}. ${esc(t.title||'Untitled')} — ${esc(t.artist||'')}</button>`).join('');
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function init(){
 if(!db){setStatus('Music is not configured.');return}
 const off=await db.from('site_settings').select('value').eq('key','music_enabled').maybeSingle();
 if(off.data?.value==='false'){setStatus('The club has temporarily disabled music.');$('musicPlayAll').disabled=true;return}
 const {data,error}=await db.from('music_tracks').select('*').eq('is_enabled',true).order('sort_order',{ascending:true}).order('track_number',{ascending:true});
 if(error){console.warn(error);setStatus('Could not load the playlist.');return}
 tracks=(data||[]).map(t=>({file_url:t.file_url,title:t.title,artist:t.artist,album:t.album,cover_url:t.cover_url})).filter(t=>t.file_url);
 renderList();$('musicPlayAll').addEventListener('click',()=>{index=0;makeOrder();load(0,true);visibility()});
 $('musicTrackList').addEventListener('click',e=>{const b=e.target.closest('[data-play-track]');if(!b)return;const k=+b.dataset.playTrack;if(k===index&&started&&!audio.paused){audio.pause();setStatus(`Paused: ${tracks[index].title}`);paint()}else{load(k,true);visibility()}});
 $('musicStop').addEventListener('click',()=>started?stop():start());
 $('stopMusic').addEventListener('click',()=>started?stop():start());
 const savedVol=Number(get('sae-music-volume'));audio.volume=Number.isFinite(savedVol)&&savedVol>=0&&savedVol<=1?savedVol:.3;
 $('musicVolume').value=q('.vol').value=Math.round(audio.volume*100);
 const setVol=v=>{audio.volume=clamp(v,0,100)/100;put('sae-music-volume',audio.volume);$('musicVolume').value=q('.vol').value=Math.round(audio.volume*100)};
 $('musicVolume').addEventListener('input',e=>setVol(+e.target.value));q('.vol').addEventListener('input',e=>setVol(+e.target.value));
 q('.list').addEventListener('click',e=>{const b=e.target.closest('[data-player-track]');if(b)load(+b.dataset.playerTrack,true)});
 q('.pp').onclick=()=>audio.paused?start():audio.pause();
 q('.nx').onclick=()=>load(step(1),true);q('.pv').onclick=()=>load(audio.currentTime>4?index:step(-1),true);
 q('.shf').onclick=()=>{shuffle=!shuffle;put('sae-music-shuffle',shuffle?'1':'0');makeOrder();paint()};
 q('.rp').onclick=()=>{repeat={off:'all',all:'one',one:'off'}[repeat];put('sae-music-repeat',repeat);paint()};
 repeat=['off','all','one'].includes(get('sae-music-repeat'))?get('sae-music-repeat'):'all';shuffle=get('sae-music-shuffle')==='1';makeOrder();paint();
 q('.bar').addEventListener('input',()=>{seeking=true;if(Number.isFinite(audio.duration))q('.cur').textContent=fmt(q('.bar').value/1000*audio.duration)});
 q('.bar').addEventListener('change',()=>{if(Number.isFinite(audio.duration))audio.currentTime=q('.bar').value/1000*audio.duration;seeking=false;tick()});
 audio.addEventListener('timeupdate',tick);audio.addEventListener('durationchange',tick);audio.addEventListener('loadedmetadata',tick);
 audio.addEventListener('playing',()=>{$('cvNow').classList.add('show');$('stopMusic').textContent='Stop music';$('musicStop').textContent='■ Stop music';setStatus(`Now playing: ${tracks[index]?.title||'Untitled'}`);showTrack(tracks[index]);paint();emit()});
 audio.addEventListener('pause',()=>{paint();const b=$('musicTrackList').querySelector(`[data-track="${index}"] button`);if(b)b.textContent='▶ Play';emit()});
 audio.addEventListener('ended',()=>{if(repeat==='off'&&order.indexOf(index)===order.length-1){setStatus('Playlist finished. Press Play all to listen again.');started=false;paint();return}load(repeat==='one'?index:step(1),true)});
 audio.addEventListener('error',()=>{if(++failed<tracks.length){load(step(1),true)}else setStatus('The audio file could not be played. Check Admin → Music playlist.')});
 q('.ex').onclick=()=>expand(!box.classList.contains('full'));
 q('.mm').onclick=()=>{box.classList.toggle('min');paint();applySize();place();put('sae-music-min',box.classList.contains('min')?'1':'0')};
 q('.cl').onclick=()=>{dismissed=true;visibility()};
 function expand(on){box.classList.toggle('full',on);if(on)box.classList.remove('min');document.body.style.overflow=on?'hidden':'';paint();applySize();place()}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box.classList.contains('full'))expand(false)});
 // draggable + resizable window, with remembered position and size
 let pos=null,drag=null,rs=null,size=null;try{pos=JSON.parse(get('sae-music-pos'))}catch(e){}try{size=JSON.parse(get('sae-music-size'))}catch(e){}
 const MINW=300,MINH=220;
 function applySize(){if(!size||box.classList.contains('full')){box.classList.remove('sized','tall');return}const w=clamp(size.w,MINW,innerWidth-8),h=clamp(size.h,MINH,innerHeight-8);box.style.setProperty('--w',w+'px');box.style.setProperty('--h',h+'px');box.style.setProperty('--cv',Math.max(80,Math.min(w-48,h-230,440))+'px');box.classList.add('sized');box.classList.toggle('tall',h>=330)}
 function place(){if(box.classList.contains('full'))return;box.style.left=box.style.top='';box.style.right='24px';box.style.bottom='24px';if(pos){box.style.right='auto';box.style.bottom='auto';box.style.left=clamp(pos.x,0,innerWidth-box.offsetWidth)+'px';box.style.top=clamp(pos.y,0,innerHeight-box.offsetHeight)+'px'}}
 box.addEventListener('pointerdown',e=>{if(box.classList.contains('full')||e.button||e.target.closest('button,input,.rz'))return;const r=box.getBoundingClientRect();drag={dx:e.clientX-r.left,dy:e.clientY-r.top};box.setPointerCapture(e.pointerId)});
 box.addEventListener('pointermove',e=>{if(drag){pos={x:e.clientX-drag.dx,y:e.clientY-drag.dy};place()}if(rs){const dx=e.clientX-rs.x,dy=e.clientY-rs.y;let w=rs.w+(rs.d.includes('e')?dx:rs.d.includes('w')?-dx:0),h=rs.h+(rs.d.includes('s')?dy:rs.d.includes('n')?-dy:0);size={w:clamp(w,MINW,innerWidth-8),h:clamp(h,MINH,innerHeight-8)};pos={x:rs.d.includes('w')?rs.l+rs.w-size.w:rs.l,y:rs.d.includes('n')?rs.t+rs.h-size.h:rs.t};applySize();place()}});
 ['pointerup','pointercancel'].forEach(ev=>box.addEventListener(ev,()=>{if(drag){drag=null;pos={x:box.offsetLeft,y:box.offsetTop};put('sae-music-pos',JSON.stringify(pos))}if(rs){rs=null;pos={x:box.offsetLeft,y:box.offsetTop};put('sae-music-pos',JSON.stringify(pos));put('sae-music-size',JSON.stringify(size))}}));
 ['n','s','e','w','ne','nw','se','sw'].forEach(d=>{const h=document.createElement('span');h.className='rz '+d;h.dataset.d=d;box.append(h)});
 box.addEventListener('pointerdown',e=>{const h=e.target.closest('.rz');if(!h||e.button||box.classList.contains('min')||box.classList.contains('full'))return;e.preventDefault();e.stopPropagation();const r=box.getBoundingClientRect();rs={d:h.dataset.d,x:e.clientX,y:e.clientY,l:r.left,t:r.top,w:r.width,h:r.height}},true);
 window.addEventListener('resize',()=>{applySize();place()});
 applySize();place();if(get('sae-music-min')==='1')box.classList.add('min');
 if('mediaSession'in navigator){try{navigator.mediaSession.setActionHandler('play',start);navigator.mediaSession.setActionHandler('pause',()=>audio.pause());navigator.mediaSession.setActionHandler('nexttrack',()=>load(step(1),true));navigator.mediaSession.setActionHandler('previoustrack',()=>load(step(-1),true))}catch(e){}}
 emit();
}
window.addEventListener('sae-music',()=>{});
init();
})();