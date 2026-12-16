const {test}=require('node:test'),assert=require('node:assert/strict');
const I=require('../netlify/functions/lib/invitations.cjs');
function store(){const values=new Map();return{async get(key){return values.has(key)?structuredClone(values.get(key).data):null;},async getWithMetadata(key){return values.has(key)?structuredClone(values.get(key)):null;},async setJSON(key,data,options={}){const old=values.get(key);if(options.onlyIfNew&&old||options.onlyIfMatch&&old?.etag!==options.onlyIfMatch)return{modified:false};values.set(key,{data:structuredClone(data),etag:String(+(old?.etag||0)+1)});return{modified:true};}};}
test('personal invitation allocates a serial code and resolves without exposing contact details',async()=>{
 const invitations=store(),codes=store(),r=await I.create(invitations,codes,{name:'Expert One',email:'EXPERT@example.com'});
 assert.equal(r.code,'MWPV-000001');assert.equal(r.email,'expert@example.com');assert.deepEqual(await I.resolve(invitations,r.token),{code:r.code});
 await assert.rejects(I.create(invitations,codes,{name:'Same expert',email:'expert@example.com'}),e=>e.status===409);
 await assert.rejects(I.resolve(invitations,'bad'),e=>e.status===400);
 await assert.rejects(I.resolve(invitations,require('node:crypto').randomUUID()),e=>e.status===404);
});
test('only a matching verified response marks an invited expert as responded; unknown status is not reminder eligible',()=>{
 const r={code:'MWPV-000003',history:[]};assert.equal(I.progress(r,{submissions:[]}).status,'Not yet sent');r.history.push({kind:'prepared'});assert.equal(I.progress(r,{submissions:[]}).status,'Not yet sent');r.history.push({kind:'marked-sent'});assert.equal(I.progress(r,{submissions:[]}).status,'Awaiting response');
 const feed={submissions:[{created_at:'2026-12-16',data:{respondent_code:'MWPV-000004'}}]};assert.equal(I.progress(r,feed).status,'Awaiting response');assert.equal(I.progress(r,{...feed,truncated:true}).status,'Response status unavailable');assert.equal(I.progress(r,{unavailable:true}).status,'Response status unavailable');feed.submissions.push({created_at:'2026-12-17',data:{respondent_code:r.code}});assert.equal(I.progress(r,feed).status,'Responded');
});
test('invitation email includes the unique link, voluntary participation and researcher contact',()=>{
 const row={name:'Expert',email:'expert@example.com',token:require('node:crypto').randomUUID()},m=I.message(row);assert(m.text.includes('#invite='+row.token));assert(m.text.includes('voluntary'));assert.equal(m.subject,'Invitation to contribute to a study on solar PV sustainability in Malawi');assert(m.text.includes('PhD research at the Malawi University of Business and Applied Sciences'));assert(m.html.includes('<strong>Chifundo Tenthani</strong>'));assert(m.text.includes('select one or more sections'));assert(I.message(row,true).subject.startsWith('Reminder:'));
});
test('anonymous users cannot retrieve contacts or send survey invitations',async()=>{const h=require('../netlify/functions/survey-invitations').handler;for(const httpMethod of ['GET','POST'])assert.equal((await h({httpMethod},{})).statusCode,403);});
