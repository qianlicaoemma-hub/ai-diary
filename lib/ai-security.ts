export const COOKIE='daily_ai_visitor';
export const LIMITS={visitor:5,network:20,global:100};
const encoder=new TextEncoder();
export function dayKey(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
async function hmacKey(secret:string){return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
function hex(bytes:ArrayBuffer){return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
export async function digest(secret:string,value:string){return hex(await crypto.subtle.sign('HMAC',await hmacKey(secret),encoder.encode(value)));}
export async function mintVisitor(secret:string){const id=crypto.randomUUID();const expires=Math.floor(Date.now()/1000)+172800;const payload=id+'.'+expires;return payload+'.'+await digest(secret,payload);}
export async function visitor(request:Request,secret:string){const token=request.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);if(!token)return null;
const match=token.match(/^([a-f0-9-]{36})\.(\d{10})\.([a-f0-9]{64})$/);if(!match||Number(match[2])<Date.now()/1000)return null;
const signature=new Uint8Array(match[3].match(/../g)!.map(x=>parseInt(x,16)));
const valid=await crypto.subtle.verify('HMAC',await hmacKey(secret),signature,encoder.encode(match[1]+'.'+match[2]));return valid?match[1]:null;}
export function cookieHeader(token:string,request:Request){return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=172800${new URL(request.url).protocol==='https:'?'; Secure':''}`;}
export function response(data:unknown,status=200,headers:Record<string,string>={}){return Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});}
