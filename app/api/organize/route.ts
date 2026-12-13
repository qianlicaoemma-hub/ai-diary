import {CHAT_PROMPT,readReply} from '../../../shared/chat';
import{importedScore}from'../../../lib/batch-diary';
import{quotaReady,reserveQuota}from'../../../lib/quota';
export const runtime='nodejs';
export const maxDuration=60;
import{z}from'zod';
import{contentSchema,dateSchema}from'../../../shared/diary';
import{visitor,response,LIMITS}from'../../../lib/ai-security';
import{PROMPT,parseResult}from'../../../lib/organizer';
const inputSchema=z.object({wantsReply:z.boolean().optional(),conversation:z.array(z.object({role:z.enum(['user','assistant']),text:z.string().max(600)})).max(6).optional(),date:dateSchema,existing:contentSchema,pendingMessages:z.array(z.object({text:z.string().trim().min(1).max(2000),batchScore:z.number().min(0).max(10).nullable().optional()})).max(12)}).refine(value=>value.pendingMessages.length>0||value.existing.events.some(event=>event.trim()),'没有可整理的内容');
async function limitedBody(request:Request){const reader=request.body?.getReader();if(!reader)throw new Error('empty');let size=0;const chunks:Uint8Array[]=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>24000){await reader.cancel();throw new Error('large');}chunks.push(value);}const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}return JSON.parse(new TextDecoder().decode(bytes));}
export async function POST(request:Request){
 const allowed=new URL(request.url).origin;if(request.headers.get('origin')!==allowed||!request.headers.get('content-type')?.startsWith('application/json'))return response({error:'请从日常网站重新发起整理。'},403);
 const config=process.env;
 if(!config.AI_API_KEY||!config.AI_SESSION_SECRET||!quotaReady())return response({error:'AI 整理尚未开通。原话已保存在浏览器，可以直接编辑。'},503);
 try{
 const id=await visitor(request,config.AI_SESSION_SECRET);if(!id)return response({error:'体验会话已过期，请刷新页面后重试。原话已保留。'},401);
 let body:unknown;try{body=await limitedBody(request);}catch{return response({error:'这一天的内容较长，请分段记录或直接编辑整理结果。'},413);}
 const parsed=inputSchema.safeParse(body);if(!parsed.success)return response({error:'本次待整理内容过长或格式不完整。原话已保存，可以直接编辑。'},400);
 const input=parsed.data;if(JSON.stringify(input).length>10000)return response({error:'这一天的内容较长，请直接编辑，或减少待整理原话。'},413);
 const network=request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-forwarded-for')||'shared-network';
 const quota=await reserveQuota(config.AI_SESSION_SECRET,id,network);
 if(quota.status===-1)return response({error:'今天的 5 次 AI 体验已用完，明天可继续。记录和手动编辑不受影响。'},429);
 if(quota.status===-2)return response({error:'当前网络今天的 AI 体验次数已用完。记录和编辑仍可使用。'},429);
 if(quota.status===-3)return response({error:'今天全站的 AI 体验额度已用完，明天再来。原话已保存。'},429);
 const visitorCount=quota.count;
 const upstream=await fetch('https://api.deepseek.com/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.AI_API_KEY},redirect:'manual',signal:AbortSignal.timeout(45000),body:JSON.stringify({model:'deepseek-flash',thinking:{type:'disabled'},temperature:0.2,max_tokens:2200,response_format:{type:'json_object'},messages:[{role:'system',content:PROMPT+'\n'+CHAT_PROMPT},{role:'user',content:JSON.stringify(input)}]})});
 if(!upstream.ok){await upstream.body?.cancel();return response({error:'AI 服务暂时不可用，原话已保存，请稍后重试或直接编辑。'},502);}
 const data:any=await upstream.json();const choice=data.choices?.[0];if(choice?.finish_reason==='length'||typeof choice?.message?.content!=='string')return response({error:'AI 整理结果不完整，原话已保存，可以直接编辑。'},502);
 if(input.wantsReply&&!readReply(JSON.parse(choice.message.content.replace(/^```(?:json)?\s*|\s*```$/g,'')).reply))return response({error:'原话已保存，AI 这次没有回复，请重试。'},502);
 return response({...(input.wantsReply?{reply:readReply(JSON.parse(choice.message.content.replace(/^```(?:json)?\s*|\s*```$/g,'')).reply)}:{}),content:importedScore(parseResult(choice.message.content,input.existing),input.existing,input.pendingMessages),remaining:LIMITS.visitor-visitorCount});
 }catch{return response({error:'整理暂时未完成，原话已保存在你的浏览器，请稍后重试。'},502);}
}
