'use strict';
(()=>{
 let rows=[],emailReady=false,busy=false,activeEmail=null;
 const el=id=>document.getElementById(id),esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function api(data){
  const response=await fetch('/.netlify/functions/survey-invitations',data?{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{credentials:'same-origin'}),payload=await response.json().catch(()=>({error:"The invitation service is unavailable. Please retry."}));
  if(!response.ok)throw Error(payload.error||'The invitation register is unavailable.');return payload;
 }
 function render(){
  const filter=el('invitationFilter').value,visible=rows.filter(r=>filter==='all'||r.status===filter);
  el('invitationSummary').textContent=rows.length+' experts · '+rows.filter(r=>r.status==='Responded').length+' responded · '+rows.filter(r=>r.status==='Awaiting response').length+' awaiting response · '+rows.filter(r=>r.status==='Not yet sent').length+' not yet sent';
  el('invitationDirectory').innerHTML=visible.length?'<table class="coverage-table"><thead><tr><th>Expert</th><th>Code</th><th>Status</th><th>Last contact</th><th>Actions</th></tr></thead><tbody>'+visible.map(r=>{
   const contact=r.history.filter(h=>h.kind==='sent'||h.kind==='marked-sent').slice(-1)[0],responded=r.status==='Responded',unknown=r.status==='Response status unavailable';
   return '<tr><td><strong>'+esc(r.name)+'</strong><br>'+esc(r.email)+'<br>'+esc(r.organisation)+'</td><td>'+esc(r.code)+'</td><td>'+esc(r.status)+(r.respondedAt?'<br>'+esc(new Date(r.respondedAt).toLocaleString()):'')+'</td><td>'+(contact?esc(new Date(contact.at).toLocaleString())+'<br>'+esc(contact.purpose)+(contact.kind==='marked-sent'?' (recorded by you)':' (provider accepted)'):'No sent email recorded')+'<details><summary>Contact trail</summary>'+r.history.map(h=>'<p>'+esc(new Date(h.at).toLocaleString())+' · '+esc(h.purpose)+' · '+esc(h.kind)+'</p>').join('')+'</details></td><td><button type="button" class="button secondary" data-invite="'+esc(r.id)+'" data-action="copy">Copy personal link</button>'+(!responded&&!unknown?'<button type="button" class="button secondary" data-invite="'+esc(r.id)+'" data-action="prepare">Open '+(contact?'reminder':'invitation')+' email</button>'+(emailReady?'<button type="button" class="button primary" data-invite="'+esc(r.id)+'" data-action="send">Send '+(contact?'reminder':'invitation')+'</button>':''):'')+'</td></tr>';
  }).join('')+'</tbody></table>':'<p>No experts in this view.</p>';
  el('invitationDirectory').querySelectorAll('[data-invite]').forEach(button=>button.addEventListener('click',()=>act(button.dataset.invite,button.dataset.action)));
 }
 async function load(){
  try{const data=await api();rows=data.rows;emailReady=data.emailReady;el('invitationEmailStatus').textContent=emailReady?'Automatic sending from your MUBAS address is connected. Provider acceptance does not guarantee inbox delivery.':'Automatic MUBAS sending is not connected. Use Open email to send from your MUBAS email account, then Mark sent.';if(data.feedUnavailable)el('invitationStatus').textContent='Response checking is incomplete. Reminders are disabled for experts whose response status cannot be verified.';render();}
  catch(error){el('invitationStatus').textContent=error.message;}
 }
 async function act(id,action){
  if(busy)return;const row=rows.find(r=>r.id===id);if(!row)return;
  if(action==='copy'){try{await navigator.clipboard.writeText('https://mcdmsurvey.netlify.app/#invite='+row.token);el('invitationStatus').textContent='Personal link copied for '+row.name+'.';}catch{el('invitationStatus').textContent='Personal link: https://mcdmsurvey.netlify.app/#invite='+row.token;}return;}
  const kind=row.history.some(h=>h.kind==='sent'||h.kind==='marked-sent')?'reminder':'invitation';
  if(action==='send'&&!window.confirm('Send this '+kind+' to '+row.name+' ('+row.email+') from ctenthani@mubas.ac.mw?'))return;
  busy=true;el('invitationStatus').textContent='Checking response status…';
  try{const data=await api({id,action,kind});if(action==='prepare'){
   activeEmail={id,kind};el('invitationEmailTitle').textContent=(kind==='reminder'?'Reminder':'Invitation')+' for '+row.name;el('invitationEmailText').value=data.email.text;
   el('openInvitationEmail').href='mailto:'+encodeURIComponent(data.email.to)+'?subject='+encodeURIComponent(data.email.subject)+'&body='+encodeURIComponent(data.email.text);el('invitationEmail').showModal();el('invitationStatus').textContent='Email prepared; not yet marked as sent.';
  }else el('invitationStatus').textContent=data.message;
  await load();}catch(error){el('invitationStatus').textContent=error.message;}finally{busy=false;}
 }
 el('addInvite').addEventListener('submit',async event=>{
  event.preventDefault();if(busy)return;busy=true;const button=event.currentTarget.querySelector('button');button.disabled=true;
  try{const data=new FormData(event.currentTarget);await api({action:'create',name:data.get('name'),email:data.get('email'),organisation:data.get('organisation')});event.target.reset();el('invitationStatus').textContent='Expert added. Open their invitation email or copy their personal link.';await load();}catch(error){el('invitationStatus').textContent=error.message;}finally{busy=false;button.disabled=false;}
 });
 el('invitationFilter').addEventListener('change',render);el('refreshInvitations').addEventListener('click',load);
 el('closeInvitationEmail').addEventListener('click',()=>el('invitationEmail').close());
 el('markInvitationSent').addEventListener('click',async()=>{if(busy||!activeEmail)return;busy=true;try{const data=await api({...activeEmail,action:'mark-sent'});el('invitationEmail').close();el('invitationStatus').textContent=data.message;await load();}catch(error){el('invitationStatus').textContent=error.message;}finally{busy=false;}});
 el('exportInvitations').addEventListener('click',()=>{
  const data=[['Name','Email','Organisation','Respondent code','Status','Responded at','Contact trail'],...rows.map(r=>[r.name,r.email,r.organisation,r.code,r.status,r.respondedAt||'',r.history.map(h=>h.at+' '+h.purpose+' '+h.kind).join('; ')])];
  const csv=data.map(row=>row.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');const link=document.createElement('a'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));link.href=url;link.download='MUBAS_survey_invitation_trail.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 load();setInterval(()=>{if(!busy&&!el('invitationEmail').open)load();},60000);
})();
