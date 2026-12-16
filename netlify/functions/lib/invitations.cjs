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
 const subject=(reminder?'Reminder: ':'')+'Invitation to contribute to a study on solar PV sustainability in Malawi';
 const nameParts=String(row.name||'').trim().split(/\s+/).filter(Boolean);
 while(nameParts.length&&/^(?:dr|prof|professor|mr|mrs|ms|miss|rev|eng)\.?$/i.test(nameParts[0]))nameParts.shift();
 const firstName=nameParts[0]||'colleague';
 const text=`Dear ${firstName},

I am inviting you to take part in an expert questionnaire for my PhD research at the Malawi University of Business and Applied Sciences (MUBAS). The study aims to develop a Malawi-specific framework for assessing the long-term sustainability of standalone solar photovoltaic (PV) projects.

The questionnaire uses the Analytic Hierarchy Process (AHP). You will compare two criteria at a time and indicate which you consider more important for project sustainability and by how much. All eligible respondents complete a short set of comparisons across the main sustainability dimensions. You can then select one or more sections that match your expertise. The questionnaire provides definitions, displays an estimated completion time based on your selection, and lets you review your answers before submitting.

Your responses will be combined with those of other experts to determine the relative weights of the criteria in the proposed framework. We are seeking your professional judgement; there are no right or wrong answers.

Questionnaire: ${link}

Participation is voluntary. Please read the study information and consent statement at the start of the questionnaire before deciding whether to proceed. If you have any questions about the study or the questionnaire, please reply to this email.

Thank you for considering this invitation. Your experience would help ensure that the framework reflects the conditions under which standalone solar PV projects are implemented and maintained in Malawi.

Kind regards,
Chifundo Tenthani
PhD Researcher`;
 const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const html=text.split('\n\n').map(para=>'<p>'+escape(para).replace(escape('Questionnaire: '+link),'<strong>Questionnaire:</strong> <a href="'+escape(link)+'">Open questionnaire</a>').replace('Chifundo Tenthani','<strong>Chifundo Tenthani</strong>').replace(/\n/g,'<br>')+'</p>').join('');
 return {to:row.email,subject,text,html};
}
module.exports={read,mutate,create,resolve,progress,message};
