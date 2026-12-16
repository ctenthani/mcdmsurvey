const {test}=require('node:test'),assert=require('node:assert/strict');
const handler=require('../netlify/functions/survey-submissions').handler;
test('selected deletion validates ownership of all records before deleting and retains unselected responses',async()=>{
 const oldFetch=global.fetch,oldToken=process.env.NETLIFY_ACCESS_TOKEN,oldSite=process.env.NETLIFY_SITE_ID;
 process.env.NETLIFY_ACCESS_TOKEN='test';process.env.NETLIFY_SITE_ID='test-site';const deleted=[];
 global.fetch=async(url,options)=>{let data;if(url.endsWith('/forms'))data=[{id:'survey',name:'ahp-survey'}];else if(options.method==='DELETE'){deleted.push(url.split('/').pop());return{ok:true,status:204};}else if(url.includes('/forms/survey/submissions?'))data=[{id:'a'},{id:'b'},{id:'unselected'}];else throw Error('Unsupported API lookup: '+url);return{ok:true,status:200,text:async()=>JSON.stringify(data)};};
 const owner={clientContext:{user:{app_metadata:{roles:['owner']}}}};
 const request=ids=>({httpMethod:'DELETE',body:JSON.stringify({ids,confirmation:'DELETE SELECTED '+ids.length})});
 try{
 assert.equal((await handler(request(['a']),{})).statusCode,403);
 assert.equal((await handler(request(['a','foreign']),owner)).statusCode,403);assert.deepEqual(deleted,[]);
 assert.equal((await handler({...request(['a']),body:JSON.stringify({ids:['a'],confirmation:'wrong'})},owner)).statusCode,400);
 const preview=await handler({...request(['a','b']),body:JSON.stringify({ids:['a','b'],confirmation:'DELETE SELECTED 2',dryRun:true})},owner);assert.equal(preview.statusCode,200);assert.equal(JSON.parse(preview.body).validated,2);assert.deepEqual(deleted,[]);
 const result=await handler(request(['a','b']),owner);assert.equal(result.statusCode,200);assert.deepEqual(deleted,['a','b']);assert.equal(JSON.parse(result.body).deleted,2);
 }finally{global.fetch=oldFetch;if(oldToken===undefined)delete process.env.NETLIFY_ACCESS_TOKEN;else process.env.NETLIFY_ACCESS_TOKEN=oldToken;if(oldSite===undefined)delete process.env.NETLIFY_SITE_ID;else process.env.NETLIFY_SITE_ID=oldSite;}
});
