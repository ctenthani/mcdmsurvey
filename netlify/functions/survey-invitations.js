'use strict';
const {getStore}=require('@netlify/blobs');
const invites=require('./lib/invitations.cjs');
const survey=require('./survey-submissions.js');
const reply=(statusCode,data)=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':'no-store, private'},body:JSON.stringify(data)});
const {ownerUser}=require('./lib/owner-auth.cjs');
async function feed(event,context){
 const result=await survey.handler({...event,httpMethod:'GET'},context);
 return result.statusCode===200?JSON.parse(result.body):{unavailable:true};
}
exports.handler=async(event,context)=>{
 if(!await ownerUser(event,context))return reply(403,{error:'Owner access is required.'});
 if(!['GET','POST'].includes(event.httpMethod))return reply(405,{error:'Method not allowed.'});
 const sender=process.env.SURVEY_EMAIL_FROM||'';
 const emailReady=!!process.env.RESEND_API_KEY&&/^(?:[^<>]+<)?ctenthani@mubas\.ac\.mw>?$/i.test(sender.trim());
 try{
  // Explicit server credentials use the authoritative Blobs API. The legacy
  // connectLambda helper omits the uncached URL required for strong reads.
  const configuredStore=name=>getStore({name,siteID:process.env.NETLIFY_SITE_ID,token:process.env.NETLIFY_ACCESS_TOKEN,consistency:'strong'});
  const store=configuredStore('mcdm-invitations');
  if(event.httpMethod==='GET'){
   const [data,status]=await Promise.all([invites.read(store),feed(event,context)]);
   return reply(200,{emailReady,feedUnavailable:!!(status.unavailable||status.truncated),rows:Object.values(data.rows).map(row=>({...row,...invites.progress(row,status)}))});
  }
  if((event.body||'').length>3000)return reply(413,{error:'Request too large.'});
  let body;try{body=JSON.parse(event.body||'{}');}catch{return reply(400,{error:'Invalid request.'});}
  if(body.action==='create')return reply(201,{row:await invites.create(store,configuredStore('mcdm-respondent-codes'),body)});
  const data=await invites.read(store),row=data.rows[body.id];
  if(!row)return reply(404,{error:'Invitation not found.'});
  if(!['prepare','mark-sent','send'].includes(body.action))return reply(400,{error:'Unknown action.'});
  if(!['invitation','reminder'].includes(body.kind))return reply(400,{error:'Choose invitation or reminder.'});
  const current=invites.progress(row,await feed(event,context));
  if(current.status==='Responded')return reply(409,{error:'This expert has responded. No further invitation or reminder will be sent.'});
  if(current.status==='Response status unavailable')return reply(503,{error:'Response status could not be checked. Retry later before sending.'});
  const email=invites.message(row,body.kind==='reminder');
  if(body.action==='send'&&!emailReady)return reply(503,{error:'Automatic MUBAS email sending is not configured. Use Open email to send from your MUBAS account.'});
  const now=Date.now(),attempt=require('node:crypto').randomUUID();
  if(body.action==='send'){
   await invites.mutate(store,data=>{
    const live=data.rows[row.id];
    if(live.sendingUntil>now||live.history.some(h=>h.kind==='sent'&&now-Date.parse(h.at)<86400000))throw Object.assign(Error('An email was already sent within 24 hours or is being sent now.'),{status:409});
    live.sendingUntil=now+60000;live.attempt=attempt;
   });
   const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'survey-'+row.id+'-'+body.kind+'-'+new Date().toISOString().slice(0,10)},body:JSON.stringify({from:sender,to:[row.email],reply_to:'ctenthani@mubas.ac.mw',subject:email.subject,text:email.text,html:email.html})});
   const result=await response.json();
   if(!response.ok){await invites.mutate(store,data=>{if(data.rows[row.id].attempt===attempt)data.rows[row.id].sendingUntil=0;});return reply(502,{error:'The email provider did not accept this message. Verify the MUBAS sending domain and email configuration.'});}
   await invites.mutate(store,data=>{const live=data.rows[row.id];live.sendingUntil=0;live.history.push({kind:'sent',purpose:body.kind,at:new Date().toISOString(),providerId:result.id});});
   return reply(200,{message:'Email accepted by the sending provider. Inbox delivery is not yet confirmed.'});
  }
  await invites.mutate(store,data=>data.rows[row.id].history.push({kind:body.action==='prepare'?'prepared':'marked-sent',purpose:body.kind,at:new Date().toISOString()}));
  return reply(200,body.action==='prepare'?{email}:{message:'Recorded as sent by you.'});
 }catch(error){console.error('Survey invitation operation failed',error.name||'Error',error.status||503);return reply(error.status||503,{error:error.status?error.message:'The invitation register could not be updated. Please retry.'});}
};
