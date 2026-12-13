import{visitor,mintVisitor,cookieHeader,response,LIMITS}from'../../../lib/ai-security';
import{quotaReady,usedQuota}from'../../../lib/quota';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function GET(request:Request){
 const secret=process.env.AI_SESSION_SECRET;
 if(!secret)return response({ready:false});
 try{let id=await visitor(request,secret);const headers:Record<string,string>={};if(!id){const token=await mintVisitor(secret);id=token.split('.')[0];headers['Set-Cookie']=cookieHeader(token,request);}
 const ready=quotaReady()&&!!process.env.AI_API_KEY;
 const used=ready?await usedQuota(secret,id):0;
 return response({ready,remaining:Math.max(0,LIMITS.visitor-used)},200,headers);
 }catch{return response({ready:false},503);}
}
