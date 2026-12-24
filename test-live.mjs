import assert from 'node:assert/strict'
import app from './index.mjs'
const origin='https://local.test',env={AI:{},ULTRON_PASSWORD:'local',GEMINI_API_KEY:'privatetestkey',GEMINI_API_KEY_2:'spare'}
const call=(assistant='ultron',key='local',o=origin)=>app.fetch(new Request(origin+'/live-token',{method:'POST',headers:{origin:o,authorization:'Bearer '+key,'content-type':'application/json','X-Language':'ta-IN'},body:JSON.stringify({assistant,emotion:'caring',model:'other',tools:['malicious']})}),env)
let count=0,code=200,body
global.fetch=async (url,opts)=>{
 assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/auth_tokens')
 body=JSON.parse(opts.body);count++
 return Response.json({name:'auth_tokens/testtoken'},{status:code})
}
assert.equal((await call('ultron','bad')).status,401)
assert.equal((await call('jarvis')).status,403)
assert.equal((await call('ultron','local','https://other.test')).status,403)
assert.equal(count,0)
const r=await call()
assert.equal(r.status,200)
assert.equal(r.headers.get('cache-control'),'no-store')
const v=await r.json()
assert.deepEqual(v.setup,body.bidiGenerateContentSetup)
assert.equal(body.uses,1);assert.equal(v.setup.model,'models/gemini-live-1')
assert.match(v.setup.systemInstruction.parts[0].text,/Tamil/)
assert.ok(!JSON.stringify(v).includes('privatetestkey')&&!v.setup.tools)
code=429;assert.equal((await call()).status,429);assert.equal(count,2)
code=403;assert.equal((await call()).status,503);assert.equal(count,4)
console.log('Session auth, token constraints, quota and spare key checks passed')
assert.equal(body.bidiGenerateContentSetup.realtimeInputConfig.automaticActivityDetection.silenceDurationMs,340)
let attempts=0
global.fetch=async(url,opts)=>{
 attempts++
 if(opts.headers['x-goog-api-key']==='privatetestkey')return Response.json({error:{message:'API key not valid'}},{status:400})
 return Response.json({name:'auth_tokens/spare-test'})
}
assert.equal((await call()).status,200)
assert.equal(attempts,2)
global.fetch=async()=>Response.json({error:{message:'Bad configuration'}},{status:400})
assert.deepEqual(await (await call()).json(),{error:'setup'})
console.log('Live timing, invalid key recovery and configuration error checks passed')
