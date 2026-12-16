'use strict';
// Netlify's edge context verifies bearer sessions; cookie sessions are checked
// against Identity itself rather than trusting claims decoded in this function.
async function ownerUser(event,context){
 const user=context?.clientContext?.user;
 if(user)return Array.isArray(user.app_metadata?.roles)&&user.app_metadata.roles.includes('owner')?user:null;
 const headers=event.headers||{},authorization=headers.authorization||headers.Authorization||'';
 const cookie=(headers.cookie||headers.Cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('nf_jwt='));
 let token=authorization.startsWith('Bearer ')?authorization.slice(7):cookie?.slice(7);
 try{token=decodeURIComponent(token||'');}catch{return null;}
 if(!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)||token.length>8192)return null;
 try{
  const response=await fetch('https://mcdmsurvey.netlify.app/.netlify/identity/user',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)});
  if(!response.ok)return null;
  const identity=await response.json();
  return Array.isArray(identity.app_metadata?.roles)&&identity.app_metadata.roles.includes('owner')?identity:null;
 }catch{return null;}
}
module.exports={ownerUser};
