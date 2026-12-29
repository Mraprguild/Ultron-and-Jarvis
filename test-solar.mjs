import app from './index.mjs'
import assert from 'node:assert/strict'
let words,calls=[],stale=false
const url='https://mraprguild-solar-system-live.vercel.app/'
const origin='https://local.test'
const env={ULTRON_PASSWORD:'test',AI:{async run(model){
 if(model.includes('whisper'))return {text:words}
 if(model.includes('aura'))return new Response('voice').body
 return {response:'Other chat'}
}}}
global.fetch=async u=>{
 calls.push(u)
 assert.ok(u.startsWith(url+'api/'))
 const timestamp=new Date(Date.now()-(stale?7200000:100)).toISOString()
 if(u.includes('/galaxies?'))return Response.json({data:{name:'M31',distanceMpc:0.78,z:-0.001}})
 if(u.includes('kind=planet'))return Response.json({source:'NASA/JPL Horizons',id:new URL(u).searchParams.get('id'),timestamp,distanceAU:1.6,speedKmS:23.6})
 return Response.json({source:'NOAA SWPC',timestamp,kp:2,speed:351,density:8})
}
async function ask(q,history=[],assistant='ultron',path='/voice-chat'){
 words=q
 const r=await app.fetch(new Request(origin+path,{method:'POST',headers:{origin,authorization:'Bearer test','content-type':'application/json'},body:JSON.stringify({assistant,controls:true,history,audio:'YXVkaW8gc2FtcGxlIGRhdGE=',mime:'audio/wav'})}),env)
 return path==='/turn'?r:r.json()
}
for(const name of ['ultron','jarvis']){
 const a=await ask('Tell me about Mars',[],name)
 assert.equal(a.sources[0].uri,url);assert.match(a.answer,/red planet/)
 const b=await ask('Full details',[a.transcript,a.answer],name)
 assert.match(b.answer,/687/);assert.match(b.answer,/23.6/);assert.equal(calls.at(-1),url+'api/live?kind=planet&id=499')
 assert.match((await ask('செவ்வாய் பற்றி சொல்லுங்கள்',[],name)).answer,/செவ்வாய்/)
 assert.equal((await ask('Open Solar System Live',[],name)).command,true)
 assert.equal((await ask('Mars speed now',[],name,'/turn')).headers.get('X-Voice-Provider'),name==='jarvis'?'Apollo':'Orion')
}
assert.match((await ask('solar wind')).answer,/351/)
assert.match((await ask('Kp index')).answer,/2 out of nine/)
assert.match((await ask('Andromeda galaxy')).answer,/million light years/)
assert.match((await ask('Full details about our solar system')).answer,/Neptune/)
assert.match((await ask('Milky Way')).answer,/spiral/)
stale=true
assert.match((await ask('Mars speed now')).answer,/could not verify/)
assert.doesNotMatch((await ask('Solar wind')).answer,/351/)
const n=calls.length
await ask('What is mercury poisoning?')
await ask('Full details',['Remember my secret about Mars','Saved'])
assert.equal(calls.length,n)
console.log('Solar catalog, follow-ups, voice, privacy and freshness checks passed')
