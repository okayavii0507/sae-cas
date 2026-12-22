const cfg=window.SAE_CAS_CONFIG||{};
const configured=cfg.supabaseUrl&&cfg.supabaseAnonKey&&!cfg.supabaseUrl.includes("YOUR-")&&!cfg.supabaseAnonKey.includes("YOUR_");
const db=configured?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
const $=id=>document.getElementById(id);
let currentView='dashboard',currentTable='',editingId=null,items=[];
const schemas={
 notices:{title:'Notices',desc:'Publish official notices, calls for applications and club announcements.',fields:[['title','Title','text',1],['category','Category','text'],['body','Description','textarea',1],['published_at','Publish date','date'],['is_published','Published','checkbox']]},
 events:{title:'Events',desc:'Manage workshops, meetings, competitions and registrations.',fields:[['title','Event title','text',1],['date','Date','date'],['time','Time','text'],['venue','Venue','text'],['description','Description','textarea',1],['registration_url','Registration URL','url'],['is_published','Published','checkbox']]},
 projects:{title:'Projects',desc:'Showcase the club’s engineering projects and prototypes.',fields:[['title','Project name','text',1],['domain','Domain','text'],['summary','Short summary','textarea',1],['image_url','Image URL','url'],['project_url','Project / portfolio URL','url'],['status','Status','text'],['is_published','Published','checkbox']]},
 team:{title:'Team roster',desc:'Manage office bearers, faculty coordinators and domain leads.',fields:[['name','Full name','text',1],['role','Role / designation','text',1],['branch_year','Branch & year','text'],['bio','Short bio','textarea'],['photo_url','Photo URL','url'],['linkedin_url','LinkedIn URL','url'],['sort_order','Display order','number'],['is_published','Visible on website','checkbox']]},
 partners:{title:'Partners',desc:'Manage sponsors, collaborators and supporting organisations.',fields:[['name','Organisation name','text',1],['description','Description','textarea'],['logo_url','Logo URL','url'],['website_url','Website URL','url'],['sort_order','Display order','number'],['is_published','Visible on website','checkbox']]},
 domains:{title:'Domains',desc:'Edit the technical domains and their public descriptions.',fields:[['title','Domain title','text',1],['eyebrow','Short label','text'],['description','Description','textarea',1],['icon','Icon / symbol','text'],['sort_order','Display order','number'],['is_published','Visible on website','checkbox']]},
 pages:{title:'Website content',desc:'Edit the core identity, hero copy, about section and footer text.',fields:[['key','Content key (e.g. hero_title)','text',1],['value','Content value','textarea',1],['description','Internal note','text']]},
 settings:{title:'Settings & links',desc:'Maintain official club contact details, social links and global website settings.',fields:[['key','Setting key (e.g. contact_email)','text',1],['value','Value','textarea',1],['description','Internal note','text']]},
 music:{title:'Music playlist',desc:'Manage the fixed 35-track sequence. Visitors cannot select or skip tracks; they can only stop playback.',fields:[['track_number','Track number (1–35)','number',1],['title','Track title','text',1],['artist','Artist / credit','text'],['file_url','Audio file URL','url',1],['is_enabled','Include in playlist','checkbox']]}
};
function show(view){currentView=view;$('dashboardView').hidden=view!=='dashboard';$('managerView').hidden=true;$('editorView').hidden=true;$('viewTitle').textContent=view==='dashboard'?'Dashboard':schemas[view]?.title||'Dashboard';document.querySelectorAll('.admin-nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===view));if(view==='dashboard')loadStats();else openManager(view)}
function err(message){$('loginError').textContent=message}
function showLogin(message=''){ $('adminApp').hidden=true; $('loginView').hidden=false; if(message) err(message); }
async function isAuthorisedAdmin(){
  // Ask the SECURITY DEFINER function; never trust a browser-side role flag.
  const {data,error}=await db.rpc('is_sae_cas_admin');
  if(error) return {ok:false,error};
  return {ok:data===true,error:null};
}
async function checkSession(){
  showLogin();
  if(!configured){err('Setup required: add your SAE CAS Supabase URL and publishable key to config.js, then reload.');return;}
  const {data,error}=await db.auth.getSession();
  if(error){showLogin('Could not verify your session. Please sign in again.');return;}
  const session=data?.session;
  if(!session){showLogin();return;}
  const access=await isAuthorisedAdmin();
  if(access.ok){enterApp(session.user.email);return;}
  await db.auth.signOut();
  showLogin(access.error?'Could not verify administrator permissions. Please try again.':'This account is not authorised as a website administrator.');
}
function enterApp(email){$('loginView').hidden=true;$('adminApp').hidden=false;$('adminEmail').textContent=email||'Administrator';show('dashboard')}
$('loginForm').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!configured){err('Add your SAE CAS project credentials to config.js first.');return;}
  err('');
  const {data,error}=await db.auth.signInWithPassword({email:$('email').value,password:$('password').value});
  if(error){err('Sign-in failed. Check your email and password.');return;}
  const access=await isAuthorisedAdmin();
  if(!access.ok){await db.auth.signOut();showLogin(access.error?'Administrator verification failed. Check the database setup.':'This account does not have administrator access.');return;}
  enterApp(data.user.email);
});
$('logoutBtn').addEventListener('click',async()=>{await db.auth.signOut();location.reload()});
$('adminNav').addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(b)show(b.dataset.view)});
document.querySelectorAll('[data-quick]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.quick)));
async function loadStats(){if(!db)return;const tables=['notices','events','projects','team_members','partners'];const results=await Promise.all(tables.map(t=>db.from(t).select('id',{count:'exact',head:true})));const labels=['Notices','Events','Projects','Team members','Partners'];$('stats').innerHTML=results.map((r,i)=>`<div class="stat-card"><small>${labels[i]}</small><strong>${r.count??'—'}</strong></div>`).join('')}
function tableName(view){return view==='team'?'team_members':view==='pages'?'site_content':view==='settings'?'site_settings':view==='music'?'music_tracks':view}
async function openManager(view){currentTable=tableName(view);$('dashboardView').hidden=true;$('managerView').hidden=false;$('editorView').hidden=true;$('managerDescription').textContent=schemas[view].desc;$('addItemBtn').textContent='＋ Add '+(view==='team'?'member':view==='pages'?'content':view==='music'?'track':'new');$('managerList').innerHTML='<div class="manager-row">Loading…</div>';const {data,error}=await db.from(currentTable).select('*').order('created_at',{ascending:false});if(error){$('managerList').innerHTML=`<div class="manager-row"><p>Could not load ${schemas[view].title}: ${escapeHtml(error.message)}. Check that the database schema has been installed.</p></div>`;return}items=data||[];renderList(view)}
function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderList(view){const titleField=view==='settings'||view==='pages'?'key':view==='music'?'title':'title';$('managerList').innerHTML=items.length?items.map(item=>`<article class="manager-row"><div><h3>${escapeHtml(item[titleField]||item.name||'Untitled')}</h3><p>${escapeHtml(item.role||item.category||item.description||item.value||item.date||'')}</p></div><div class="row-meta"><span class="status-pill ${item.is_published===false||item.is_enabled===false?'draft':''}">${item.is_published===false||item.is_enabled===false?'HIDDEN':'ACTIVE'}</span><div class="row-actions"><button data-edit="${item.id}">Edit</button><button data-delete="${item.id}">Delete</button></div></div></article>`).join(''):'<div class="manager-row"><p>No entries yet. Use “Add new” to create the first one.</p></div>'}
$('managerList').addEventListener('click',e=>{const edit=e.target.closest('[data-edit]'),del=e.target.closest('[data-delete]');if(edit){const item=items.find(x=>String(x.id)===edit.dataset.edit);openEditor(currentView,item)}if(del)deleteItem(del.dataset.delete)});
$('addItemBtn').addEventListener('click',()=>openEditor(currentView,null));
function openEditor(view,item){editingId=item?.id??null;$('managerView').hidden=true;$('dashboardView').hidden=true;$('editorView').hidden=false;$('editorMode').textContent=editingId?'EDIT ITEM':'NEW ITEM';$('saveMessage').textContent='';const fields=schemas[view].fields;$('editorFields').innerHTML=fields.map(([key,label,type,full])=>{const val=item?.[key]??(type==='checkbox'?(key==='is_published'||key==='is_enabled'):type==='number'?0:'');let control=type==='textarea'?`<textarea name="${key}">${escapeHtml(val)}</textarea>`:type==='checkbox'?`<input name="${key}" type="checkbox" ${val?'checked':''}>`:`<input name="${key}" type="${type}" value="${escapeHtml(val)}">`;const uploadable=['file_url','image_url','logo_url','photo_url'].includes(key);const upload=uploadable?`<input name="${key}_upload" type="file" accept="${key==='file_url'?'audio/*':'image/*'}"><small class="upload-hint">Optional: upload a ${key==='file_url'?'track':'photo/logo'} directly to the SAE CAS media library.</small>`:'';return `<div class="field ${full?'full':''}"><label>${label}</label>${control}${upload}</div>`}).join('')}
$('backToList').addEventListener('click',()=>show(currentView));$('cancelEdit').addEventListener('click',()=>show(currentView));
$('itemForm').addEventListener('submit',async e=>{e.preventDefault();const payload={};for(const [key,,type] of schemas[currentView].fields){const el=e.target.elements[key];payload[key]=type==='checkbox'?el.checked:type==='number'?(el.value===''?null:Number(el.value)):el.value.trim();const upload=e.target.elements[key+'_upload'];if(upload?.files?.[0]){const file=upload.files[0];const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'-');const path=`${currentTable}/${Date.now()}-${safeName}`;const {error:uploadError}=await db.storage.from('sae-cas-media').upload(path,file,{upsert:true,contentType:file.type});if(uploadError){$('saveMessage').textContent='Upload failed: '+uploadError.message;return}payload[key]=db.storage.from('sae-cas-media').getPublicUrl(path).data.publicUrl;}}if(currentView==='notices'||currentView==='events'||currentView==='projects'||currentView==='team'||currentView==='partners'||currentView==='domains'){payload.updated_at=new Date().toISOString()}const q=editingId?db.from(currentTable).update(payload).eq('id',editingId):db.from(currentTable).insert(payload);const {error}=await q;if(error){$('saveMessage').textContent=error.message;return}show(currentView)});
async function deleteItem(id){if(!confirm('Delete this item? This cannot be undone.'))return;const {error}=await db.from(currentTable).delete().eq('id',id);if(error){alert(error.message);return}show(currentView)}
checkSession();
