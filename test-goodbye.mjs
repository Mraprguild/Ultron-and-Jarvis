import assert from 'node:assert/strict'
import app from './index.mjs'
let words,extra=0
const origin='https://unit.invalid'
const env={ULTRON_PASSWORD:'test',AI:{async run(model){
 if(model.includes('whisper'))return {text:words}
 extra++
 return {response:'A farewell.'}
}}}
global.fetch=async()=>{extra++;throw Error('unexpected network call')}
const call=async(assistant,path='/turn')=>(await app.fetch(new Request(origin+path,{method:'POST',headers:{origin,authorization:'Bearer test','content-type':'application/json'},body:JSON.stringify({assistant,controls:true,audio:'YXVkaW8gc2FtcGxlIGRhdGE=',mime:'audio/wav'})}),env)).json()
for(const name of ['ultron','jarvis']){
 for(const phrase of ['Good bye!', 'GOODBYE.', name+', goodbye', 'Goodbye, '+name+'.','குட் பை','பை பை']){
  words=phrase
  for(const path of ['/voice-chat','/turn'])assert.deepEqual(await call(name,path),{shutdown:true})
 }
}
assert.equal(extra,0)
for(const phrase of ['What does goodbye mean?', 'Goodbye is a song', 'Do not say goodbye']){
 words=phrase
 assert.equal((await call('jarvis','/voice-chat')).shutdown,undefined)
}
console.log('Both assistants stop before chat or TTS for a standalone farewell only')
