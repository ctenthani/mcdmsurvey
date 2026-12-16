'use strict';
const {createHash,randomUUID}=require('node:crypto');
const {allocate,validRequestId}=require('./respondent-codes.cjs');
const KEY='invitations-v1';
const hash=value=>createHash('sha256').update(value).digest('hex');
async function read(store){return (await store.get(KEY,{type:'json'}))||{rows:{},tokens:{}};}
async function mutate(store,change){
 for(let n=0;n<32;n++){
  const prior=await store.getWithMetadata(KEY,{type:'json'}),data=prior?.data||{rows:{},tokens:{}};
  const result=change(data);
  if((await store.setJSON(KEY,data,prior?{onlyIfMatch:prior.etag}:{onlyIfNew:true})).modified)return result;
 }
 throw Error('The invitation register is busy. Please retry.');
}
async function create(store,codeStore,input){
 const email=String(input.email||'').trim().toLowerCase(),name=String(input.name||'').trim(),organisation=String(input.organisation||'').trim();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||!name||name.length>120||organisation.length>200)throw Object.assign(Error('Enter a name and valid email address.'),{status:400});
 const id=hash(email),token=randomUUID(),code=(await allocate(codeStore,token)).code;
 return mutate(store,data=>{
  if(data.rows[id])throw Object.assign(Error('This email is already in the invitation register.'),{status:409});
  if(Object.keys(data.rows).length>=2000)throw Object.assign(Error('The invitation register has reached its 2,000-contact limit.'),{status:400});
  const row={id,name,email,organisation,token,code,createdAt:new Date().toISOString(),history:[]};
  data.rows[id]=row;data.tokens[hash(token)]=id;return row;
 });
}
async function resolve(store,token){
 if(!validRequestId(token))throw Object.assign(Error('Invalid invitation link.'),{status:400});
 const data=await read(store),row=data.rows[data.tokens[hash(token)]];
 if(!row)throw Object.assign(Error('This invitation link was not found. Please contact the researcher.'),{status:404});
 return {code:row.code};
}
function progress(row,feed){
 const matches=(feed.submissions||[]).filter(item=>item.data?.respondent_code===row.code);
 if(matches.length)return {status:'Responded',respondedAt:matches.map(r=>r.created_at).sort()[0],responseCount:matches.length};
 if(feed.truncated||feed.unavailable)return {status:'Response status unavailable'};
 return {status:row.history.some(h=>h.kind==='sent'||h.kind==='marked-sent')?'Awaiting response':'Not yet sent'};
}
function message(row,reminder=false){
 const link='https://mcdmsurvey.netlify.app/#invite='+row.token;
 return {to:row.email,subject:(reminder?'Reminder: ':'Invitation: ')+'MUBAS Solar PV PhD study',text:'Dear '+row.name+',\n\n'+(reminder?'This is a gentle reminder about the invitation below. If you have already submitted using a different link, please let me know.':'I invite you to contribute your expert views to my PhD study on the sustainability of standalone solar PV projects in Malawi.')+'\n\nThe questionnaire takes approximately 10–15 minutes. Participation is voluntary, and all collected data will be used solely for academic purposes. No prior knowledge of the Analytic Hierarchy Process (AHP) is required.\n\nYour personal questionnaire link:\n'+link+'\n\nPlease use this link so I can record that you have responded and avoid sending unnecessary reminders. Your contact details are kept in a separate invitation register; questionnaire answers are recorded under a respondent code. Please do not forward your personal link.\n\nThank you,\nChifundo Tenthani\nMalawi University of Business and Applied Sciences (MUBAS)\nctenthani@mubas.ac.mw\nPhone / WhatsApp: +265 888 381 177'};
}
module.exports={read,mutate,create,resolve,progress,message};
