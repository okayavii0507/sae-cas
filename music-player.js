(()=>{
'use strict';
const $=id=>document.getElementById(id), audio=$('bgAudio');
const cfg=window.SAE_CAS_CONFIG||{}, db=window.supabase&&cfg.supabaseUrl?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
const FALLBACK='/assets/cas-mark.svg';let tracks=[],index=0,started=false,loading=false;
function status(message){$('musicNow').textContent=message;$('musicStatus').textContent=message}
function setCover(url){const img=$('musicFeatureCover');img.src=url||FALLBACK;img.onerror=()=>{img.onerror=null;img.src=FALLBACK};const toast=$('cvNow').querySelector('img');toast.src=url||FALLBACK;toast.onerror=()=>{toast.onerror=null;toast.src=FALLBACK};$('settingsTrackCover').src=url||FALLBACK}
function showTrack(track){setCover(track.cover_url);$('musicFeatureTitle').textContent=track.title||'Untitled';$('musicFeatureArtist').textContent=track.artist||'Artist information unavailable';$('musicFeatureAlbum').textContent=track.album||'';$('settingsTrackTitle').textContent=track.title||'Untitled';$('settingsTrackArtist').textContent=track.artist||'Artist information unavailable';$('settingsTrackAlbum').textContent=track.album||'';const toast=$('cvNow');toast.querySelector('b').textContent=track.title||'Untitled';toast.querySelector('span').textContent=track.artist||'';toast.querySelector('.cv-album').textContent=track.album||'';toast.classList.add('show');if('mediaSession'in navigator&&window.MediaMetadata){try{navigator.mediaSession.metadata=new MediaMetadata({title:track.title||'',artist:track.artist||'SAE CAS',album:track.album||'',artwork:track.cover_url?[{src:track.cover_url,sizes:'512x512'}]:[]})}catch(e){}}}
function updateButtons(){const label=started?'■ Stop music':'▶ Start music';$('musicPlayAll').textContent=label;$('stopMusic').textContent=started?'Stop music':'Start music';$('musicStop').textContent=started?'■ Stop music':'▶ Start music'}
async function playCurrent(){if(!tracks.length){status('The club soundtrack is not available right now.');return}loading=true;try{audio.src=tracks[index].file_url;showTrack(tracks[index]);await audio.play();started=true;status(`Now playing: ${tracks[index].title||'Untitled'}`)}catch(e){started=false;status('Your browser could not start playback. Press Start music to try again.')}finally{loading=false;updateButtons()}}
function stop(){audio.pause();audio.currentTime=0;started=false;$('cvNow').classList.remove('show');status('Music is stopped. Press Start music whenever you want to listen.');updateButtons()}
async function start(){if(started&&!audio.paused)return;if(!tracks.length)return;if(audio.src&&audio.currentTime>0){try{await audio.play();started=true;status(`Now playing: ${tracks[index].title||'Untitled'}`);updateButtons();return}catch(e){}}else if(!audio.src){index=0}await playCurrent()}
async function init(){
 $('musicPlayAll').addEventListener('click',()=>started?stop():start());$('musicStop').addEventListener('click',()=>started?stop():start());$('stopMusic').addEventListener('click',()=>started?stop():start());updateButtons();
 if(!db){status('Music is not configured yet.');return}
 const off=await db.from('site_settings').select('value').eq('key','music_enabled').maybeSingle();if(off.data?.value==='false'){$('musicPlayAll').disabled=true;$('musicStop').disabled=true;$('stopMusic').disabled=true;status('The club has temporarily disabled music.');return}
 const {data,error}=await db.from('music_tracks').select('file_url,title,artist,album,cover_url,track_number,sort_order').eq('is_enabled',true).order('sort_order',{ascending:true}).order('track_number',{ascending:true});
 if(error){console.warn(error);status('Could not load the club soundtrack.');return}
 tracks=(data||[]).filter(t=>t.file_url);if(tracks.length){showTrack(tracks[0]);$('musicFeatureTitle').textContent='Ready to play';$('musicNow').textContent=`${tracks.length} song${tracks.length===1?'':'s'} in the club soundtrack. Press Start music when you are ready.`;$('settingsTrackTitle').textContent='Ready to play';$('settingsTrackArtist').textContent='SAE CAS Club Soundtrack'}else status('The club soundtrack is not available right now.');
 audio.addEventListener('playing',()=>{started=true;showTrack(tracks[index]);status(`Now playing: ${tracks[index].title||'Untitled'}`);updateButtons()});
 audio.addEventListener('pause',()=>{if(!audio.ended&&started){started=false;updateButtons()}});
 audio.addEventListener('ended',()=>{if(!tracks.length)return;index=(index+1)%tracks.length;playCurrent()});
 audio.addEventListener('error',()=>{started=false;status('This audio track could not be played. Please contact the club administrator.');updateButtons()});
 if('mediaSession'in navigator){try{navigator.mediaSession.setActionHandler('play',start);navigator.mediaSession.setActionHandler('pause',stop);navigator.mediaSession.setActionHandler('nexttrack',null);navigator.mediaSession.setActionHandler('previoustrack',null)}catch(e){}}
}
init();
})();
