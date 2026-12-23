import assert from 'node:assert/strict'
let app=(await import('./index.mjs')).default
const origin='https://unit.invalid'
let words,seen,fail=0,lang='en'
const env={ULTRON_PASSWORD:'local',AI:{async run(model,input){
 if(model.includes('whisper'))return {text:words,language:lang}
 seen.push(model)
 if(fail-->0)throw Error('Model temporarily unavailable')
 return {response:'Test reply.'}
}}}
async function ask(q,photo=false,assistant='ultron'){
 seen=[];words=q
 const audio='YXVkaW8gc2FtcGxlIGRhdGE='
 const res=await app.fetch(new Request(origin+'/voice-chat',{method:'POST',headers:{origin,authorization:'Bearer local','Content-Type':'application/json'},body:JSON.stringify({audio,assistant,mime:'audio/wav',photo:photo?audio:''})}),env)
 return res.json()
}
for(const [q,name] of [['Hello','llama-3.1-8b'],['debug python','coder'],['solve the equation','120b'],['tell me a story','gemma-4'],['summarize this','mistral-small'],['translate this','qwen']]){
 app=(await import("./index.mjs?case="+encodeURIComponent(q))).default
 await ask(q)
 assert.equal(seen.length,1)
 assert.ok(seen[0].includes(name),q)
}
lang='id'
await ask('Selamat siang')
assert.match(seen[0],/llama-3.1-8b/)
lang='en'
await ask('debug python',false,'jarvis')
assert.match(seen[0],/gpt-oss-20b/)
fail=1
await ask('Read this',true)
assert.equal(seen.length,2)
assert.match(seen[1],/gemma-4/)
await ask('Read this',true)
assert.equal(seen.length,1)
assert.match(seen[0],/gemma-4/)
fail=99
await ask('What is an atom?')
assert.equal(seen.length,3)
const failed=seen
await ask('What is an atom?')
assert.equal(seen.length,3)
assert.ok(seen.every(m=>!failed.includes(m)))
const health=await (await app.fetch(new Request(origin+'/health'),env)).json()
assert.deepEqual(health.ultronRouting,{chat:15,vision:4,distinct:16})
console.log('Task routing, vision retry, cooldown, bounded attempts and Jarvis isolation passed')
const page=await (await app.fetch(new Request(origin+'/'),env)).text()
assert.doesNotMatch(page,/nvCheck|aiStatus|lastProvider|backupVoice|nvStatus|Llama 4 Scout/)
assert.deepEqual([...page.matchAll(/<select id="([^"]+)"/g)].map(m=>m[1]),['language','assistantSelect','hudMotion','emotion'])
fail=0
words='Debug python'
const r=await app.fetch(new Request(origin+'/voice-chat',{method:'POST',headers:{origin,authorization:'Bearer local','Content-Type':'application/json','X-Voice-Client':'1'},body:JSON.stringify({assistant:'ultron',model:'ignored',audio:'YXVkaW8gc2FtcGxlIGRhdGE=',mime:'audio/wav'})}),env)
const d=await r.json()
assert.equal(d.keepContext,true)
assert.equal(d.provider,undefined)
assert.match(seen.at(-1),/qwen/)
console.log('Backend-only model routing and assistant controls passed')
