import assert from 'node:assert/strict'
import app from './index.mjs'
let phrase='Hello', status=200, calls=[]
const env={ULTRON_PASSWORD:'sample',NVIDIA_API_KEY:'fake',AI:{async run(m){return m.includes('whisper')?{text:phrase}:{response:'Backup.'}}}}
globalThis.fetch=async(url,opt)=>{
 const input=JSON.parse(opt.body)
 calls.push([url,opt.headers.Authorization,input])
 return Response.json({choices:[{message:{content:'[happy] Ready.'}}]},{status})
}
const origin='https://unit.invalid',audio='YXVkaW8gc2FtcGxlIGRhdGE='
async function send(assistant='ultron',photo='',path='/voice-chat',auth='Bearer sample',nvConsent=true){
 calls=[]
 const r=await app.fetch(new Request(origin+path,{method:'POST',headers:{origin,'X-Language':'en',authorization:auth,'Content-Type':'application/json'},body:JSON.stringify({assistant,nvConsent,history:['hidden note','hidden reply'],photo,audio,mime:'audio/wav'})}),env)
 return r.json()
}
for(const [q,img,model] of [['Hello','','nemotron-3-nano'],['Read the sign',audio,'nemotron-3.5-super'],['Qubit calibration',audio,'ising-calibration'],['Translate French to English bonjour','','riva-translate'],['Translate Tamil to English vanakkam','','nemotron-3-nano']]){
 phrase=(img?'Ask NVIDIA with this frame ':'Ask NVIDIA ')+q
 const r=await send('ultron',img)
 assert.match(r.provider,/NVIDIA/)
 assert.equal(calls.length,1)
 const [url,auth,input]=calls[0]
 assert.equal(url,'https://integrate.api.nvidia.com/v1/chat/completions')
 assert.equal(auth,'Bearer fake')
 assert.ok(!JSON.stringify(input).includes('hidden'))
 assert.ok(input.model.startsWith('nvidia/'+model))
 if(model==='riva-translate')assert.equal(input.messages[0].content,'fr-en')
 assert.ok(!JSON.stringify(r).includes('fake'))
}
phrase='Hello'
await send('ultron',audio)
assert.equal(calls.length,0)
phrase='Ask NVIDIA hello'
await send('ultron',audio)
assert.ok(!JSON.stringify(calls).includes('image_url'))
await send('ultron',audio,'/voice-chat','Bearer sample',false)
assert.equal(calls.length,0)
await send('jarvis',audio)
assert.equal(calls.length,0)
await send('jarvis')
assert.equal(calls.length,0)
await send('jarvis','','/check-ultron')
assert.equal(calls.length,0)
await send('ultron','','/check-ultron','')
assert.equal(calls.length,0)
assert.equal((await send('ultron','','/check-ultron')).status,'Nano Omni responded')
status=429
assert.equal((await send()).answer,'Backup.')
delete env.NVIDIA_API_KEY
assert.equal((await send()).answer,'Backup.')
assert.equal(calls.length,0)
console.log('NVIDIA routes, authentication, fallback, Jarvis isolation passed')
