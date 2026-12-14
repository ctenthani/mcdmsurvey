'use strict';
const {createHash}=require('node:crypto');
function validRequestId(requestId){return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId||'');}
async function allocate(store,requestId){
  if(!validRequestId(requestId))throw Object.assign(Error('Invalid draft identifier.'),{status:400});
  const key=createHash('sha256').update(requestId).digest('hex');
  // Counter and idempotency record change in the same conditional write.
  // The site-wide store survives deployments; clearing survey data never resets it.
  for(let attempt=0;attempt<64;attempt++){
    const prior=await store.getWithMetadata('registry-v1',{type:'json'});
    const registry=prior?.data||{last:0,codes:{}};
    if(registry.codes[key])return {code:registry.codes[key]};
    if(!Number.isSafeInteger(registry.last)||registry.last<0||registry.last>=999999999)throw Error('Respondent registry unavailable.');
    const serial=registry.last+1,code='MWPV-'+String(serial).padStart(6,'0');
    const next={last:serial,codes:{...registry.codes,[key]:code}};
    const result=await store.setJSON('registry-v1',next,prior?{onlyIfMatch:prior.etag}:{onlyIfNew:true});
    if(result.modified)return {code};
  }
  throw Object.assign(Error('The survey is busy. Please retry; your draft is unchanged.'),{status:503});
}
module.exports={allocate,validRequestId};
