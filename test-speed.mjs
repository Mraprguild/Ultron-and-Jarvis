import assert from 'node:assert/strict'
import app from './index.mjs'
let at=1700000000000,calls=[]
const real=Date.now
Date.now=()=>at
const env={ULTRON_PASSWORD:'test',AI:{async run(model,args){
 if(model.includes('whisper'))return {text:'Explain the water cycle'}
 calls.push(model)
 at+=calls.length===1?4100:400
 return {response:'[calm] Water moves through clouds and rain.'}
}}}
const ask=()=>app.fetch(new Request('https://local.test/voice-chat',{method:'POST',headers:{Origin:'https://local.test',authorization:'Bearer test','Content-Type':'application/json','X-Language':'en'},body:JSON.stringify({audio:'YXVkaW8gc2FtcGxlIGRhdGE=',mime:'audio/wav',assistant:'ultron'})}),env)
for(let i=0;i<3;i++)assert.equal((await ask()).status,200)
Date.now=real
assert.equal(calls.length,3)
assert.match(calls[0],/fp8-fast/)
assert.notEqual(calls[0],calls[1])
assert.equal(calls[1],calls[2])
console.log('Adaptive routing moved to the faster simulated model, one chat request per turn')
