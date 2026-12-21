import assert from 'node:assert/strict'
import app from './index.mjs'
const origin='https://example.org'
let blocked=true,gemBlocked=false
const stages=[]
const env={ULTRON_PASSWORD:'demo',GEMINI_API_KEY:'sample',AI:{async run(m){
 if(m.includes('whisper')){
  stages.push('whisper')
  if(blocked)throw Error('4006 daily free allocation exceeded')
  return {text:'Hello'}
 }
 if(m.includes('aura')){stages.push('orion');return new Response('audio').body}
 stages.push('chat')
 return {response:'Hello!'}
}}}
globalThis.fetch=async(url,opts)=>{
 stages.push('gem')
 if(gemBlocked)return new Response('',{status:429})
 return Response.json({candidates:[{content:{parts:[{text:'Hello'}]}}]})
}
async function turn(){
 stages.length=0
 const r=await app.fetch(new Request(origin+'/turn',{method:'POST',headers:{origin,authorization:'Bearer demo','Content-Type':'application/json'},body:JSON.stringify({audio:'YXVkaW8gc2FtcGxlIGRhdGE=',mime:'audio/wav'})}),env)
 await r.arrayBuffer()
 return r
}
assert.equal((await turn()).headers.get('X-Voice-Provider'),'Orion')
assert.deepEqual(stages,['whisper','gem','chat','orion'])
await turn()
assert.deepEqual(stages,['gem','chat','orion'])
gemBlocked=true
assert.equal((await turn()).status,429)
blocked=false
assert.equal((await turn()).status,200)
assert.deepEqual(stages,['gem','gem','whisper','chat','orion'])
await turn()
assert.deepEqual(stages,['whisper','chat','orion'])
console.log('Independent quota cooldown, Gemini model failover, primary recovery passed')
