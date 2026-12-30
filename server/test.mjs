// Checks the server in Cloudflare's own runtime with a fake Google. Copy this file, src/ and schema.sql to an empty folder, then: npm i miniflare@4 && node test.mjs
import { Miniflare, Response } from 'miniflare'; import fs from 'fs'; import { createHash, randomBytes } from 'crypto';
const S=new URL('.', import.meta.url).pathname; let sub='g1', aud='cid', bad=0; const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,x)};
const b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
export const make=(port,extra={})=>new Miniflare({port,modules:true,script:fs.readFileSync(S+'src/index.js','utf8'),compatibilityDate:'2025-06-01',d1Databases:['DB'],bindings:{APP_ORIGIN:'https://princeevans.dev',APP_URL:'https://princeevans.dev/sopan-hcs-app/',MAX_USERS:'2',GOOGLE_CLIENT_ID:'cid',GOOGLE_CLIENT_SECRET:'sec',PEPPER:'p',...extra},
 outboundService:async r=>{const f=new URLSearchParams(await r.text());if(f.get('code')!=='good')return new Response('no',{status:400});return Response.json({id_token:'x.'+b({aud,iss:'https://accounts.google.com',sub,email:sub+'@example.com',exp:Date.now()/1000+600})+'.y'})}});
const mf=make(0); const db=await mf.getD1Database('DB'); for(const q of fs.readFileSync(S+'schema.sql','utf8').replace(/--.*/g,'').split(';').map(x=>x.trim()).filter(Boolean)) await db.prepare(q).run();
const U='https://s.test', f=(p,o={})=>mf.dispatchFetch(U+p,{redirect:'manual',...o,headers:{Origin:'https://princeevans.dev',...(o.headers||{})}}), J=async r=>[r.status,await r.json()];
const sha=x=>createHash('sha256').update(x).digest('base64url');
async function signin(code='good'){const v=randomBytes(32).toString('base64url');let r=await f('/login?challenge='+sha(v));const st=new URL(r.headers.get('Location')).searchParams.get('state');r=await f(`/callback?state=${st}&code=${code}`);return {v,st,back:r.headers.get('Location')}}
const A=await signin(), one=A.back.split('/').pop(); ok('comes back to the app',A.back.startsWith('https://princeevans.dev/sopan-hcs-app/#/account/'));
ok('state works once',(await f(`/callback?state=${A.st}&code=good`)).headers.get('Location').endsWith('/expired'));
{const v=randomBytes(32).toString('base64url');let r=await f('/login?to=app&challenge='+sha(v));const st=new URL(r.headers.get('Location')).searchParams.get('state');r=await f(`/callback?state=${st}&code=good`);const t=await r.text(),c=/sopan:\/\/account\/([\w-]{43})/.exec(t)?.[1];const s=await f('/session',{method:'POST',body:JSON.stringify({code:c,verifier:v})});ok('desktop app gets its code back',r.status===200&&s.status===200)}
const post=(o)=>f('/session',{method:'POST',body:JSON.stringify(o)});
{const X=await signin(); ok('stolen code without the app secret fails',(await post({code:X.back.split('/').pop(),verifier:randomBytes(32).toString('base64url')})).status===401)}
const [s,sess]=await J(await post({code:one,verifier:A.v})); ok('session',s===200&&sess.token.length===43&&sess.email==='g1@example.com'); ok('code works once',(await post({code:one,verifier:A.v})).status===401);
const H={Authorization:'Bearer '+sess.token};
ok('no token refused',(await f('/data')).status===401); ok('empty at first',(await J(await f('/data',{headers:H})))[1].rev===0);
ok('save',(await J(await f('/data?rev=0',{method:'PUT',body:'AAA',headers:H})))[1].rev===1); ok('old copy cannot overwrite',(await f('/data?rev=0',{method:'PUT',body:'BBB',headers:H})).status===409);
ok('next save',(await J(await f('/data?rev=1',{method:'PUT',body:'CCC',headers:H})))[1].rev===2); ok('read back',(await J(await f('/data',{headers:H})))[1].body==='CCC');
ok('1.3 MB fits',(await f('/data?rev=2',{method:'PUT',body:'x'.repeat(1300000),headers:H})).status===200); ok('too big refused',(await f('/data?rev=3',{method:'PUT',body:'x'.repeat(1500000),headers:H})).status===413);
sub='g2'; const B=await signin(), sb=(await J(await post({code:B.back.split('/').pop(),verifier:B.v})))[1], HB={Authorization:'Bearer '+sb.token}; ok('users are separate',(await J(await f('/data',{headers:HB})))[1].rev===0);
sub='g3'; ok('user limit',(await signin()).back.endsWith('/full')); sub='g1'; aud='other'; ok('token for another app refused',(await signin()).back.endsWith('/failed')); aud='cid'; ok('bad Google code refused',(await signin('bad')).back.endsWith('/failed'));
ok('other sites blocked',!(await f('/data',{headers:{...H,Origin:'https://evil.example'}})).headers.get('Access-Control-Allow-Origin'));
const dump=JSON.stringify([(await db.prepare('SELECT * FROM users').all()).results,(await db.prepare('SELECT * FROM sessions').all()).results]); ok('no email, Google number or token stored',!/"g1"|"g2"|example\.com/.test(dump)&&!dump.includes(sess.token));
await f('/logout',{method:'POST',headers:HB}); ok('signed out',(await f('/data',{headers:HB})).status===401);
await f('/account',{method:'DELETE',headers:H}); ok('account deleted',(await db.prepare('SELECT COUNT(*) n FROM data').first()).n===0&&(await db.prepare('SELECT COUNT(*) n FROM users').first()).n===1&&(await f('/data',{headers:H})).status===401);
console.log('FAILED',bad); await mf.dispose(); process.exit(0);
