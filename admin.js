const cfg=window.SAE_CAS_CONFIG||{};
const configured=cfg.supabaseUrl&&cfg.supabaseAnonKey&&!cfg.supabaseUrl.includes("YOUR-")&&!cfg.supabaseAnonKey.includes("YOUR_");
const db=configured?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
const $=id=>document.getElementById(id);
let currentView='dashboard',currentTable='',editingId=null,items=[];
const schemas={
 notices:{title:'Notices',desc:'Publish official notices, calls for applications and club announcements. Optional PDFs are displayed in an on-page viewer.',fields:[['title','Title','text',1],['category','Category','text'],['body','Description','textarea',1],['pdf_url','PDF attachment (optional)','url',1],['published_at','Publish date','date'],['is_published','Published','checkbox']]},
 events:{title:'Events',desc:'Manage workshops, meetings, competitions and registrations.',fields:[['title','Event title','text',1],['date','Date','date'],['time','Time','text'],['venue','Venue','text'],['description','Description','textarea',1],['registration_url','Registration URL','url'],['is_published','Published','checkbox']]},
 projects:{title:'Projects',desc:'Showcase the club’s engineering projects and prototypes.',fields:[['title','Project name','text',1],['domain','Domain','text'],['summary','Short summary','textarea',1],['image_url','Image URL','url'],['project_url','Project / portfolio URL','url'],['status','Status','text'],['is_published','Published','checkbox']]},
 team:{title:'Team roster',desc:'Manage office bearers, faculty coordinators and domain leads.',fields:[['name','Full name','text',1],['role','Role / designation','text',1],['branch_year','Branch & year','text'],['bio','Short bio','textarea'],['photo_url','Photo URL','url'],['linkedin_url','LinkedIn URL','url'],['sort_order','Display order','number'],['is_published','Visible on website','checkbox']]},
 partners:{title:'Partners',desc:'Manage sponsors, collaborators and supporting organisations.',fields:[['name','Organisation name','text',1],['description','Description','textarea'],['logo_url','Logo URL','url'],['website_url','Website URL','url'],['sort_order','Display order','number'],['is_published','Visible on website','checkbox']]},
 domains:{title:'Domains',desc:'Edit the technical domains and their public descriptions.',fields:[['title','Domain title','text',1],['eyebrow','Short label','text'],['description','Description','textarea',1],['icon','Icon / symbol','text'],['sort_order','Display order','number'],['is_published','Visible on website','checkbox']]},
 pages:{title:'Website content',desc:'Edit the core identity, hero copy, about section and footer text.',fields:[['key','Content key (e.g. hero_title)','text',1],['value','Content value','textarea',1],['description','Internal note','text']]},
 settings:{title:'Settings & links',desc:'Maintain official club contact details, social links and global website settings.',fields:[['key','Setting key (e.g. contact_email)','text',1],['value','Value','textarea',1],['description','Internal note','text']]},
 music:{title:'Music playlist',desc:'Upload MP3/M4A files. Song title, artist, album and embedded cover art are extracted automatically. You control only the playlist order and which tracks stay in it.',fields:[]}
};
function show(view){currentView=view;$('dashboardView').hidden=view!=='dashboard';$('managerView').hidden=true;$('editorView').hidden=true;$('viewTitle').textContent=view==='dashboard'?'Dashboard':schemas[view]?.title||'Dashboard';document.querySelectorAll('.admin-nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===view));if(view==='dashboard')loadStats();else openManager(view)}
function err(message){$('loginError').textContent=message}
async function checkSession(){if(!configured){$('loginView').hidden=false;err('Setup required: add your Supabase URL and anon key to config.js, then reload.');return}const {data:{session}}=await db.auth.getSession();if(session){const {data:admin}=await db.from('admin_users').select('user_id').eq('user_id',session.user.id).maybeSingle();if(admin){enterApp(session.user.email);return}await db.auth.signOut();err('This account is not authorised as a website administrator.')} }
function enterApp(email){$('loginView').hidden=true;$('adminApp').hidden=false;$('adminEmail').textContent=email||'Administrator';show('dashboard')}
$('loginForm').addEventListener('submit',async e=>{e.preventDefault();if(!configured){err('Add your Supabase project credentials to config.js first.');return}err('');const {data,error}=await db.auth.signInWithPassword({email:$('email').value,password:$('password').value});if(error){err(error.message);return}const {data:admin,error:adminError}=await db.from('admin_users').select('user_id').eq('user_id',data.user.id).maybeSingle();if(adminError||!admin){await db.auth.signOut();err('This account does not have administrator access.');return}enterApp(data.user.email)});
$('logoutBtn').addEventListener('click',async()=>{await db.auth.signOut();location.reload()});
$('adminNav').addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(b){if(b.dataset.view==='controls')document.querySelectorAll('.admin-nav button').forEach(x=>x.classList.toggle('active',x===b));else show(b.dataset.view)}});
document.querySelectorAll('[data-quick]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.quick)));
async function loadStats(){if(!db)return;const tables=['notices','events','projects','team_members','partners'];const results=await Promise.all(tables.map(t=>db.from(t).select('id',{count:'exact',head:true})));const labels=['Notices','Events','Projects','Team members','Partners'];$('stats').innerHTML=results.map((r,i)=>`<div class="stat-card"><small>${labels[i]}</small><strong>${r.count??'—'}</strong></div>`).join('')}
function tableName(view){return view==='team'?'team_members':view==='pages'?'site_content':view==='settings'?'site_settings':view==='music'?'music_tracks':view}
async function openManager(view){currentTable=tableName(view);$('dashboardView').hidden=true;$('managerView').hidden=false;$('editorView').hidden=true;$('managerDescription').textContent=schemas[view].desc;$('addItemBtn').hidden=view==='music';$('addItemBtn').textContent='＋ Add '+(view==='team'?'member':view==='pages'?'content':'new');$('managerList').innerHTML='<div class="manager-row">Loading…</div>';let query=db.from(currentTable).select('*');const {data,error}=currentTable==='music_tracks'?await query.order('sort_order',{ascending:true}).order('track_number',{ascending:true}):await query.order('created_at',{ascending:false});if(error){$('managerList').innerHTML=`<div class="manager-row"><p>Could not load ${schemas[view].title}: ${escapeHtml(error.message)}. Check that the database schema has been installed.</p></div>`;return}items=data||[];renderList(view);$('bulkBox').hidden=view!=='music';if(view==='music'){const setting=await db.from('site_settings').select('value').eq('key','music_volume').maybeSingle();const volume=Math.max(0,Math.min(100,Math.round(Number(setting.data?.value??0.35)*100)));$('musicAdminVolume').value=volume;$('musicAdminVolumeLabel').textContent=volume+'%'}}
function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderList(view){const titleField=view==='settings'||view==='pages'?'key':'title';$('managerList').innerHTML=items.length?items.map((item,i)=>`<article class="manager-row">${view==='music'&&item.cover_url?`<img src="${escapeHtml(item.cover_url)}" alt="Album cover" style="width:64px;height:64px;object-fit:cover;margin-right:12px;border-radius:7px">`:''}<div><h3>${escapeHtml(item[titleField]||item.name||'Untitled')}</h3><p>${escapeHtml(view==='music'?[item.artist,item.album].filter(Boolean).join(' · ')||'Metadata not embedded in this file':item.role||item.category||item.description||item.value||item.date||'')}</p></div><div class="row-meta"><span class="status-pill ${item.is_published===false||item.is_enabled===false?'draft':''}">${item.is_published===false||item.is_enabled===false?'HIDDEN':'ACTIVE'}</span><div class="row-actions">${view==='music'?`<button data-preview="${item.id}">▶ Preview</button><button data-move="up" data-id="${item.id}" ${i===0?'disabled':''}>↑</button><button data-move="down" data-id="${item.id}" ${i===items.length-1?'disabled':''}>↓</button><button data-delete="${item.id}">Remove</button>`:''}${view!=='music'&&'is_published' in item?`<button data-toggle="${item.id}">${item.is_published?'Hide':'Publish'}</button>`:''}${view!=='music'?`<button data-edit="${item.id}">Edit</button><button data-delete="${item.id}">Delete</button>`:''}</div></div></article>`).join(''):'<div class="manager-row"><p>No songs yet. Upload MP3/M4A files above to build your playlist.</p></div>'}
$('managerList').addEventListener('click',e=>{const edit=e.target.closest('[data-edit]'),del=e.target.closest('[data-delete]');if(edit){const item=items.find(x=>String(x.id)===edit.dataset.edit);openEditor(currentView,item)}if(del)deleteItem(del.dataset.delete)});
$('addItemBtn').addEventListener('click',()=>openEditor(currentView,null));
let teamCropImage=null,teamCropBlob=null;
function openEditor(view,item){editingId=item?.id??null;teamCropImage=null;teamCropBlob=null;$('managerView').hidden=true;$('dashboardView').hidden=true;$('editorView').hidden=false;$('editorMode').textContent=editingId?'EDIT ITEM':'NEW ITEM';$('saveMessage').textContent='';const fields=schemas[view].fields;$('editorFields').innerHTML=fields.map(([key,label,type,full])=>{const val=item?.[key]??(key==='track_number'?nextTrack():type==='checkbox'?(key==='is_published'||key==='is_enabled'):type==='number'?0:'');let control=type==='textarea'?`<textarea name="${key}">${escapeHtml(val)}</textarea>`:type==='checkbox'?`<input name="${key}" type="checkbox" ${val?'checked':''}>`:`<input name="${key}" type="${type}" value="${escapeHtml(val)}">`;const uploadable=['file_url','image_url','logo_url','cover_url','pdf_url'].includes(key);const upload=uploadable?`<input name="${key}_upload" type="file" accept="${key==='file_url'?'audio/*':key==='pdf_url'?'application/pdf':'image/*'}"><small class="upload-hint">Optional upload: ${key==='pdf_url'?'PDF attachment':key==='photo_url'?'member photograph':key==='cover_url'?'album cover':'image or audio file'}.</small>`:'';return `<div class="field ${full?'full':''}"><label>${label}</label>${control}${upload}</div>`}).join('');
 if(view==='team'){$('editorFields').insertAdjacentHTML('beforeend',`<div class="field full"><label>Photo crop &amp; website preview</label><div class="team-crop-tools"><input id="teamPhotoFile" type="file" accept="image/*"><small>Choose a portrait. Adjust zoom and position, then save the crop.</small><div class="crop-controls"><label>Zoom <input id="cropZoom" type="range" min="1" max="3" step="0.01" value="1"></label><label>Horizontal position <input id="cropX" type="range" min="0" max="100" value="50"></label><label>Vertical position <input id="cropY" type="range" min="0" max="100" value="50"></label></div><div class="team-live-preview"><canvas id="teamCropCanvas" width="360" height="360"></canvas><div><b id="teamPreviewName">${escapeHtml(item?.name||'Team member name')}</b><span id="teamPreviewRole">${escapeHtml(item?.role||'Role / designation')}</span><small>Website card preview</small></div></div><small id="cropStatus">Upload a photo to begin cropping. Existing photo URL remains usable if no new image is selected.</small></div></div>`);$('teamPhotoFile').addEventListener('change',()=>{const f=$('teamPhotoFile').files?.[0];if(!f)return;const url=URL.createObjectURL(f),img=new Image();img.onload=()=>{teamCropImage=img;drawTeamCrop();URL.revokeObjectURL(url);$('cropStatus').textContent='Crop ready. Adjust the sliders and save.'};img.src=url});['cropZoom','cropX','cropY'].forEach(id=>$(id).addEventListener('input',drawTeamCrop));for(const key of ['name','role']){const el=eItemForm().elements[key];el?.addEventListener('input',()=>{if(key==='name')$('teamPreviewName').textContent=el.value||'Team member name';else $('teamPreviewRole').textContent=el.value||'Role / designation'})}if(item?.photo_url){const img=new Image();img.crossOrigin='anonymous';img.onload=()=>{teamCropImage=img;drawTeamCrop();$('cropStatus').textContent='Current portrait loaded. You can adjust it or choose a replacement.'};img.src=item.photo_url}}
}
function eItemForm(){return $('itemForm')}
function drawTeamCrop(){const canvas=$('teamCropCanvas');if(!canvas||!teamCropImage)return;const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,img=teamCropImage;const scale=Math.max(w/img.width,h/img.height)*Number($('cropZoom').value||1),dw=img.width*scale,dh=img.height*scale;const x=-(dw-w)*Number($('cropX').value||50)/100,y=-(dh-h)*Number($('cropY').value||50)/100;ctx.clearRect(0,0,w,h);ctx.drawImage(img,x,y,dw,dh);canvas.toBlob(blob=>{teamCropBlob=blob},'image/jpeg',.9)}
$('backToList').addEventListener('click',()=>show(currentView));$('cancelEdit').addEventListener('click',()=>show(currentView));
$('itemForm').addEventListener('submit',async e=>{e.preventDefault();const payload={};for(const [key,,type] of schemas[currentView].fields){const el=e.target.elements[key];payload[key]=type==='checkbox'?el.checked:type==='number'?(el.value===''?null:Number(el.value)):(el.value.trim()||(type==='date'||type==='url'?null:''));const upload=e.target.elements[key+'_upload'];if(upload?.files?.[0]&&!(currentView==='team'&&key==='photo_url')){const file=upload.files[0];if(key==='pdf_url'&&file.type!=='application/pdf'){$('saveMessage').textContent='Please choose a PDF file.';return}const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'-'),path=`${currentTable}/${Date.now()}-${safeName}`;const {error:uploadError}=await db.storage.from('sae-cas-media').upload(path,file,{upsert:true,contentType:file.type});if(uploadError){$('saveMessage').textContent='Upload failed: '+uploadError.message;return}payload[key]=db.storage.from('sae-cas-media').getPublicUrl(path).data.publicUrl;}}
 if(currentView==='team'&&teamCropImage){teamCropBlob=await new Promise(resolve=>$('teamCropCanvas').toBlob(resolve,'image/jpeg',.9));}
 if(currentView==='team'&&teamCropBlob){const path=`team_members/${Date.now()}-portrait.jpg`;const {error:upErr}=await db.storage.from('sae-cas-media').upload(path,teamCropBlob,{upsert:true,contentType:'image/jpeg'});if(upErr){$('saveMessage').textContent='Photo upload failed: '+upErr.message;return}payload.photo_url=db.storage.from('sae-cas-media').getPublicUrl(path).data.publicUrl;}
 if(currentView==='music'&&!editingId)payload.sort_order=payload.track_number;if(['notices','events','projects','team','partners','domains'].includes(currentView))payload.updated_at=new Date().toISOString();const q=editingId?db.from(currentTable).update(payload).eq('id',editingId):db.from(currentTable).insert(payload);const {error}=await q;if(error){$('saveMessage').textContent=error.message;return}show(currentView)});
async function deleteItem(id){if(!confirm('Delete this item? This cannot be undone.'))return;const {error}=await db.from(currentTable).delete().eq('id',id);if(error){alert(error.message);return}show(currentView)}
checkSession();

$('managerList').addEventListener('click',async e=>{const b=e.target.closest('[data-toggle]');if(!b)return;const item=items.find(x=>String(x.id)===b.dataset.toggle);const {error}=await db.from(currentTable).update({is_published:!item.is_published}).eq('id',item.id);if(error)alert(error.message);else show(currentView)});
const sections=['about','domains','projects','events','notices','team','partners','contact'];
async function loadControls(){const {data}=await db.from('site_settings').select('key,value');const s=Object.fromEntries((data||[]).map(x=>[x.key,x.value]));const hidden=(s.hidden_sections||'').split(',');$('ctlAnnounce').value=s.announcement||'';$('ctlMusic').checked=s.music_enabled!=='false';$('ctlSections').innerHTML=sections.map(id=>`<label><input type="checkbox" value="${id}" ${hidden.includes(id)?'':'checked'}> Show ${id}</label>`).join('')}
$('adminNav').addEventListener('click',e=>{const v=e.target.closest('button[data-view]')?.dataset.view;$('controlsView').hidden=v!=='controls';if(v==='controls'){$('dashboardView').hidden=$('managerView').hidden=$('editorView').hidden=true;$('viewTitle').textContent='Site controls';$('ctlMsg').textContent='';loadControls()}});
$('desktopBgUpload').addEventListener('change',()=>{const f=$('desktopBgUpload').files?.[0];if(!f)return;const u=URL.createObjectURL(f);$('desktopBgPreviewImg').src=u;$('desktopBgPreview').hidden=false});
$('saveDesktopBg').addEventListener('click',async()=>{const file=$('desktopBgUpload').files?.[0];if(!file){$('desktopBgMsg').textContent='Choose an image first.';return}if(!file.type.startsWith('image/')){$('desktopBgMsg').textContent='Please choose an image file.';return}const path=`site-background/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'-')}`;const up=await db.storage.from('sae-cas-media').upload(path,file,{upsert:true,contentType:file.type});if(up.error){$('desktopBgMsg').textContent='Upload failed: '+up.error.message;return}const url=db.storage.from('sae-cas-media').getPublicUrl(path).data.publicUrl;const {error}=await db.from('site_settings').upsert({key:'desktop_background_url',value:url,description:'Desktop homepage hero background image'},{onConflict:'key'});$('desktopBgMsg').textContent=error?error.message:'Desktop background saved and published.'});
$('ctlSave').addEventListener('click',async()=>{const rows=[{key:'announcement',value:$('ctlAnnounce').value.trim()},{key:'music_enabled',value:String($('ctlMusic').checked)},{key:'hidden_sections',value:[...document.querySelectorAll('#ctlSections input:not(:checked)')].map(i=>i.value).join(',')}];const {error}=await db.from('site_settings').upsert(rows,{onConflict:'key'});$('ctlMsg').textContent=error?error.message:'Saved'});
$('adminAdd').addEventListener('click',async()=>{const user_id=$('adminUid').value.trim();if(!user_id)return;const {error}=await db.from('admin_users').insert({user_id});$('ctlMsg').textContent=error?error.message:'Administrator added'});

function nextTrack(){const used=new Set(items.map(x=>x.track_number));let n=1;while(used.has(n))n++;return n}
async function safeJson(url,ms=9000){try{const c=new AbortController(),timer=setTimeout(()=>c.abort(),ms);const r=await fetch(url,{signal:c.signal,headers:{'Accept':'application/json'}});clearTimeout(timer);if(!r.ok)return null;return await r.json()}catch(e){return null}}
function norm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function closeMatch(a,b){const x=norm(a),y=norm(b);return !!x&&!!y&&(x===y||x.includes(y)||y.includes(x))}
async function wikiSummary(query){if(!query?.trim())return null;const search=await safeJson(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&origin=*&srlimit=1`);const hit=search?.query?.search?.[0];if(!hit)return null;const d=await safeJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.title)}`);return d?{extract:d.extract||'',url:d.content_urls?.desktop?.page||`https://en.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/ /g,'_'))}`} :null}
async function researchSong(title,artist,album){
 const q=[title,artist].filter(Boolean).join(' '),sources=[],facts=[];
 const addSource=(label,url)=>{if(url&&!sources.some(x=>x.label===label))sources.push({label,url})};
 // 1) MusicBrainz: recording, artist credit and release metadata.
 const mb=await safeJson(`https://musicbrainz.org/ws/2/recording/?query=${encodeURIComponent(`recording:"${title}"${artist?` AND artist:"${artist}"`:''}`)}&fmt=json&limit=5`);
 const recordings=mb?.recordings||[];const rec=recordings.find(x=>closeMatch(x.title,title)&&(!artist||(x['artist-credit']||[]).some(a=>closeMatch(a.name||a.artist?.name,artist))))||recordings.find(x=>closeMatch(x.title,title));
 if(rec){addSource('MusicBrainz',`https://musicbrainz.org/recording/${rec.id}`);if(rec['first-release-date'])facts.push(`MusicBrainz lists the recording’s first release date as ${rec['first-release-date']}.`);const credited=(rec['artist-credit']||[]).map(x=>x.name||x.artist?.name).filter(Boolean).join('');if(credited)facts.push(`The recording is credited to ${credited}.`);if(rec.releases?.[0]?.title)facts.push(`A release associated with this recording is “${rec.releases[0].title}”.`)}
 // 2) Deezer: independent track and album catalogue.
 const dz=await safeJson(`https://api.deezer.com/search/track?q=${encodeURIComponent(`track:"${title}"${artist?` artist:"${artist}"`:''}`)}&limit=5`);
 const tracks=dz?.data||[];const track=tracks.find(x=>closeMatch(x.title,title)&&(!artist||closeMatch(x.artist?.name,artist)))||tracks.find(x=>closeMatch(x.title,title));
 if(track){addSource('Deezer',track.link||`https://www.deezer.com/search/${encodeURIComponent(q)}`);if(track.artist?.name)facts.push(`Deezer’s catalogue credits ${track.artist.name} as the artist.`);if(track.album?.title)facts.push(`Deezer lists the album as “${track.album.title}”.`);if(track.release_date)facts.push(`Deezer lists the release date as ${track.release_date}.`)}
 // 3) Apple Music / iTunes catalogue.
 const it=await safeJson(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=8`);
 const apple=(it?.results||[]).find(x=>closeMatch(x.trackName,title)&&(!artist||closeMatch(x.artistName,artist)));
 if(apple){addSource('Apple Music / iTunes',apple.trackViewUrl||apple.collectionViewUrl||`https://music.apple.com/search?term=${encodeURIComponent(q)}`);if(apple.artistName)facts.push(`Apple’s music catalogue credits ${apple.artistName} as the artist.`);if(apple.collectionName)facts.push(`Apple lists the album as “${apple.collectionName}”.`);if(apple.releaseDate)facts.push(`Apple lists the release date as ${apple.releaseDate.slice(0,10)}.`)}
 // 4) TheAudioDB: additional music catalogue cross-check.
 const adb=await safeJson(`https://www.theaudiodb.com/api/v1/json/2/searchtrack.php?s=${encodeURIComponent(artist||'')}&t=${encodeURIComponent(title)}`);
 const adbTrack=(adb?.track||[]).find(x=>closeMatch(x.strTrack,title)&&(!artist||closeMatch(x.strArtist,artist)))||(adb?.track||[]).find(x=>closeMatch(x.strTrack,title));
 if(adbTrack){addSource('TheAudioDB',`https://www.theaudiodb.com/track/${adbTrack.idTrack}`);if(adbTrack.strArtist)facts.push(`TheAudioDB credits ${adbTrack.strArtist} as the artist.`);if(adbTrack.strAlbum)facts.push(`TheAudioDB associates the track with the album “${adbTrack.strAlbum}”.`);if(adbTrack.intYearReleased)facts.push(`TheAudioDB lists ${adbTrack.intYearReleased} as the release year.`)}
 // Wikipedia is the fallback when the four music catalogues do not provide enough usable matches.
 const musicLabels=['MusicBrainz','Deezer','Apple Music / iTunes','TheAudioDB'];
 const musicMatches=sources.filter(x=>musicLabels.includes(x.label)).length;
 let songWiki=null,artistWiki=null;
 if(musicMatches<4){[songWiki,artistWiki]=await Promise.all([wikiSummary(q),wikiSummary(artist)]);}
 else if(!facts.length){[songWiki,artistWiki]=await Promise.all([wikiSummary(q),wikiSummary(artist)]);}
 if(songWiki?.url)addSource('Wikipedia (fallback)',songWiki.url);
 if(artistWiki?.url)addSource('Artist biography (Wikipedia fallback)',artistWiki.url);
 const storyParts=[];
 if(facts.length)storyParts.push(facts.join(' '));
 if(musicMatches<4&&songWiki?.extract)storyParts.push(`Wikipedia fallback: ${songWiki.extract.slice(0,1800)}`);
 if(!facts.length&&songWiki?.extract)storyParts.unshift(songWiki.extract.slice(0,1800));
 const wikiArtist=artistWiki?.extract||'';
 const musicSummary=musicMatches?`Music catalogue cross-checks found ${musicMatches} matching source(s): ${sources.filter(x=>musicLabels.includes(x.label)).map(x=>x.label).join(', ')}.`:'';
 const fallbackSummary=!musicMatches&&songWiki?.extract?'Music catalogue matches were unavailable, so the song background below uses Wikipedia as a fallback.':'';
 const fact=(facts[0]||songWiki?.extract?.slice(0,300)||musicSummary||'No sufficiently reliable song information was found in the available catalogues.');
 const story=storyParts.join('\n\n')||fallbackSummary||'No reliable background information was returned by the available sources.';
 return {song_fact:fact.slice(0,320),song_story:(musicMatches<4&&fallbackSummary?fallbackSummary+'\n\n':'')+story.slice(0,5000),artist_bio:wikiArtist.slice(0,5000),fact_source:sources.filter(x=>musicLabels.includes(x.label)||x.label==='Wikipedia (fallback)').map(x=>x.url).join('|'),artist_source:[artistWiki?.url,...sources.filter(x=>musicLabels.includes(x.label)).map(x=>x.url)].filter(Boolean).join('|')};
}
$('musicAdminVolume').addEventListener('input',e=>$('musicAdminVolumeLabel').textContent=e.target.value+'%');
$('saveMusicVolume').addEventListener('click',async()=>{const value=String(Number($('musicAdminVolume').value)/100);const {error}=await db.from('site_settings').upsert({key:'music_volume',value},{onConflict:'key'});$('musicVolumeMsg').textContent=error?'Could not save: '+error.message:'Default visitor volume saved.'});
$('refreshMusicResearch').addEventListener('click',async()=>{
 const button=$('refreshMusicResearch'),status=$('refreshMusicMsg');
 if(button.disabled)return;
 const {data:tracks,error}=await db.from('music_tracks').select('id,title,artist,album').order('sort_order',{ascending:true}).order('track_number',{ascending:true});
 if(error){status.textContent='Could not load existing songs: '+error.message;return}
 if(!tracks?.length){status.textContent='There are no uploaded songs to refresh yet.';return}
 if(!window.confirm(`Refresh music research for all ${tracks.length} existing song(s)? This updates facts, stories and source links only. Audio files, artwork and playlist order will remain unchanged.`))return;
 button.disabled=true;let updated=0,failed=0;const failures=[];
 try{
  for(let i=0;i<tracks.length;i++){
   const track=tracks[i];status.textContent=`Refreshing ${i+1} of ${tracks.length}: ${track.title||'Untitled'}…`;
   try{
    const research=await researchSong(track.title||'',track.artist||'',track.album||'');
    const {error:updateError}=await db.from('music_tracks').update(research).eq('id',track.id);
    if(updateError)throw updateError;
    updated++;
   }catch(err){failed++;failures.push(`${track.title||track.id}: ${err.message||String(err)}`)}
   if(i<tracks.length-1)await new Promise(resolve=>setTimeout(resolve,1100));
  }
  status.textContent=`Refresh complete. Updated ${updated} of ${tracks.length} song(s).${failed?` ${failed} failed: ${failures.join(' | ')}`:''}`;
  await openManager('music');
 }finally{button.disabled=false}
});
$('bulkSongs').addEventListener('change',async e=>{
 const input=e.target,files=[...input.files],msg=$('bulkMsg');if(!files.length)return;
 input.disabled=true;let done=0,problem='';const {readAudioMeta,lookupArtwork,titleFromFilename}=await import('./audio-meta.js');
 const extOf=n=>(n.split('.').pop()||'').toLowerCase();
 const mime={mp3:'audio/mpeg',m4a:'audio/mp4',mp4:'audio/mp4',aac:'audio/aac',wav:'audio/wav',ogg:'audio/ogg',oga:'audio/ogg',flac:'audio/flac',webm:'audio/webm'};
 async function uploadCover(blob,type){const ext=type==='image/png'?'png':type==='image/webp'?'webp':'jpg';const path=`music_tracks/covers/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;const up=await db.storage.from('sae-cas-media').upload(path,blob,{contentType:type});if(up.error)throw new Error(up.error.message);return db.storage.from('sae-cas-media').getPublicUrl(path).data.publicUrl}
 try{
  for(const file of files){
   const n=nextTrack();if(n>35){problem='The playlist is full (35 songs).';break}
   if(!['mp3','m4a'].includes(extOf(file.name))||file.size>25*1024*1024){problem=`${file.name}: upload an MP3 or M4A file up to 25 MB so its metadata can be extracted.`;break}
   msg.textContent=`Reading music information ${done+1} of ${files.length}…`;
   const meta=await readAudioMeta(file);
   const title=meta.title||titleFromFilename(file.name);
   const artist=meta.artist||'',album=meta.album||'';
   msg.textContent=`Uploading ${title}…`;
   const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'-');
   const path=`music_tracks/${Date.now()}-${safe}`;
   const up=await db.storage.from('sae-cas-media').upload(path,file,{contentType:mime[extOf(file.name)]||file.type});
   if(up.error){problem=up.error.message;break}
   let cover_url=null;
   if(meta.cover){try{cover_url=await uploadCover(meta.cover,meta.cover.type)}catch(err){console.warn('Embedded cover upload failed',err)}}
   let finalTitle=title,finalArtist=artist,finalAlbum=album;
   if(!cover_url){msg.textContent=`Finding album artwork for ${title}…`;const lookup=await lookupArtwork(title,artist);if(lookup){cover_url=lookup.cover_url;finalTitle=meta.title?title:lookup.title||title;finalArtist=artist||lookup.artist||'';finalAlbum=album||lookup.album||''}}
   msg.textContent=`Researching ${finalTitle}${finalArtist?' by '+finalArtist:''}…`;const research=await researchSong(finalTitle,finalArtist,finalAlbum);
   const row={track_number:n,sort_order:n,title:finalTitle,artist:finalArtist,album:finalAlbum,cover_url,file_url:db.storage.from('sae-cas-media').getPublicUrl(path).data.publicUrl,is_enabled:true,...research};
   const res=await db.from('music_tracks').insert(row);if(res.error){problem=res.error.message;break}done++;
  }
 }catch(err){problem=err.message||String(err)}
 input.value='';input.disabled=false;await openManager('music');msg.textContent=`${done} song(s) added. ${problem}`;
});
let adminPreview=null;
$('managerList').addEventListener('click',async e=>{
 const preview=e.target.closest('[data-preview]');if(preview){const track=items.find(x=>String(x.id)===preview.dataset.preview);if(!track?.file_url)return;if(adminPreview){adminPreview.pause();adminPreview=null}adminPreview=new Audio(track.file_url);adminPreview.onended=()=>{adminPreview=null};adminPreview.play().catch(err=>alert('Preview could not start: '+err.message));preview.textContent='▶ Playing preview';return}
 const b=e.target.closest('[data-move]');if(!b)return;
 const i=items.findIndex(x=>String(x.id)===b.dataset.id),j=b.dataset.move==='up'?i-1:i+1;
 if(i<0||j<0||j>=items.length)return;
 const list=[...items];[list[i],list[j]]=[list[j],list[i]];
 const updates=await Promise.all(list.map((x,k)=>db.from('music_tracks').update({sort_order:k+1}).eq('id',x.id)));
 const bad=updates.find(x=>x.error);if(bad){alert('Could not reorder playlist: '+bad.error.message);return}
 show('music');
});
