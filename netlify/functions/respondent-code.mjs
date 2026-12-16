import {getStore} from '@netlify/blobs';
import codes from './lib/respondent-codes.cjs';
import invitations from './lib/invitations.cjs';
export default async function(request){
  const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
  if(request.method!=='POST')return reply(405,{error:'Method not allowed.'});
  const origin=request.headers.get('origin');
  if(origin&&origin!==new URL(request.url).origin)return reply(403,{error:'Open the questionnaire to obtain your code.'});
  try{
    const body=await request.text();if(body.length>200)return reply(413,{error:'Request too large.'});
    let data;try{data=JSON.parse(body);}catch{return reply(400,{error:'Invalid request.'});}
    if(data?.invitationToken){
      const result=await invitations.resolve(getStore({name:'mcdm-invitations',consistency:'strong'}),data.invitationToken);
      return reply(200,result);
    }
    if(!codes.validRequestId(data?.requestId))return reply(400,{error:'Invalid draft identifier.'});
    const result=await codes.allocate(getStore({name:'mcdm-respondent-codes',consistency:'strong'}),data?.requestId);
    return reply(200,result);
  }catch(error){return reply(error.status||503,{error:error.status?error.message:'Automatic numbering is temporarily unavailable. Please retry.'});}
}
