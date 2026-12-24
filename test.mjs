import assert from 'node:assert/strict'
import app from './index.mjs'
import {readFileSync} from 'node:fs'
assert.doesNotMatch(readFileSync('index.mjs','utf8'),/claude|anthropic|modelList|MiniMax/i)
const origin='https://test.invalid', body={audio:'YXVkaW8gc2FtcGxlIGRhdGE=',mime:'audio/wav'}
let text='What is two plus two?',fail=false
const env={ULTRON_PASSWORD:'demo',AI:{async run(model,input){
 if(fail)throw Error('4006 daily free allocation exceeded')
 if(model.includes('whisper'))return {text}
 if(model.includes('aura')){assert.ok(['orion','apollo'].includes(input.speaker));return new Response('audio').body}
 if(model.includes('scout'))assert.equal(input.messages.at(-1).content[0].type,'image_url')
 return {response:'Four.'}
}}}
const send=(path,data=body,authorization='Bearer demo',cookie='')=>app.fetch(new Request(origin+path,{method:'POST',headers:{origin,'Content-Type':'application/json',authorization,cookie},body:JSON.stringify(data)}),env)
assert.equal((await send('/models')).status,404)
assert.equal((await send('/turn',body,'')).status,401)
assert.equal((await send('/turn',{typed:true})).status,400)
const cookie=(await send('/session')).headers.get('Set-Cookie').split(';')[0]
const r=await send('/turn',body,'',cookie)
assert.equal(r.headers.get('X-Voice-Provider'),'Orion')
assert.equal(JSON.parse(atob(r.headers.get('X-Ultron-Turn'))).answer,'Four.')
assert.equal(await r.text(),'audio')
assert.equal((await send('/turn',{...body,photo:body.audio})).status,200)
text='set a timer for 5 minutes'
assert.ok((await (await send('/turn',{...body,controls:true})).json()).command)
text='Wikipedia Einstein'
globalThis.fetch=async()=>Response.json({query:{pages:[{title:'Albert Einstein',extract:'Physicist'}]}})
assert.equal((await (await send('/voice-chat')).json()).sources[0].title,'Albert Einstein')
fail=true
assert.equal((await send('/voice',{text:'hello'})).status,429)
assert.equal((await send('/turn')).status,429)
console.log('Cloudflare-only routes, authentication, chat, vision, Wikipedia, commands, voice, quota passed')
fail=false
text='Read this sign'
const pic={...body,photo:body.audio,history:['private','history']}
const original=env.AI.run
let frames=0,external=0
globalThis.fetch=async()=>{external++;throw Error('Unexpected external request')}
env.AI.run=async(model,input)=>{
 if(model.includes('scout')){
  frames++
  assert.equal(input.messages.at(-1).content[0].image_url.url,'data:image/jpeg;base64,'+pic.photo)
 }
 return original(model,input)
}
assert.equal((await send('/voice-chat',pic,'')).status,401)
await send('/voice-chat',body)
assert.equal(frames,0)
for(const liveFrame of [false,true]){
 const result=await (await send('/voice-chat',{...pic,liveFrame})).json()
 assert.equal(result.provider,'Cloudflare Vision')
}
assert.equal(frames,2)
assert.equal(external,0)
assert.doesNotMatch(readFileSync('index.mjs','utf8'),/google.?vision|google cloud vision|vision.googleapis.com|vision_usage/i)
console.log('Photos and live camera use only Workers AI')
text='stop camera'
const before=frames
const stop=await (await send('/voice-chat',{...pic,liveFrame:true,controls:true})).json()
assert.ok(stop.command);assert.equal(frames,before)
assert.match((await app.fetch(new Request(origin),env)).headers.get('Permissions-Policy'),/camera=\(self\)/)
const askService=async(question,extra={})=>{text=question;return (await send('/voice-chat',{...body,...extra})).json()}
assert.match((await askService("What's the weather in Chennai?")).answer,/not configured/)
assert.match((await askService("Movie information for Leo")).answer,/not configured/)
env.OPENWEATHER_API_KEY='weather-test'
env.TMDB_API_KEY='movie-test'
let urls=[],authHeaders=[]
const fakeFetch=async(url,options)=>{
 const u=new URL(url)
 urls.push(u);authHeaders.push(options.headers)
 if(u.pathname.endsWith('/direct'))return Response.json([{lat:13.08,lon:80.27,country:'IN',name:'Chennai'}])
 if(u.pathname.endsWith('/weather'))return Response.json({main:{temp:28.1,humidity:70},weather:[{description:'clear sky'}],wind:{speed:5}})
 if(u.pathname.endsWith('/forecast'))return Response.json({city:{timezone:19800},list:[{dt:Date.now()/1000+86400,main:{temp:25},pop:.4}]})
 if(u.pathname.endsWith('/search/movie'))return Response.json({results:[{id:1,title:'Leo',release_date:'2023-10-19'},{id:2,title:'Leo',release_date:'2000-01-01'}]})
 if(u.pathname.endsWith('/movie/1'))return Response.json({title:'Leo',release_date:'2023-10-19',credits:{cast:[{name:'Vijay'}],crew:[{job:'Director',name:'Lokesh'}]},vote_average:7.4,vote_count:50})
 if(u.pathname.endsWith('/now_playing'))return Response.json({results:[{title:'Sample Movie'}]})
 throw Error('unexpected request')
}
globalThis.fetch=fakeFetch
assert.match((await askService("What's the weather in Chennai?",{...pic,liveFrame:true})).answer,/28 degrees Celsius.*70 percent.*18 kilometers/)
assert.equal(urls[0].searchParams.get('q'),'Chennai')
assert.equal(urls[1].searchParams.get('appid'),'weather-test')
assert.match((await askService('Weather')).answer,/name a city/)
assert.match((await askService('Forecast tomorrow',{weatherCity:'Chennai, IN'})).answer,/tomorrow.*40 percent/)
assert.equal(urls[2].searchParams.get('q'),'Chennai, IN')
assert.match((await askService('Movie details for Leo 2023')).answer,/Lokesh.*Vijay.*7.4/)
assert.equal(urls.at(-2).searchParams.get('primary_release_year'),'2023')
assert.equal(urls.at(-2).searchParams.get('query'),'Leo')
assert.equal(urls.at(-2).searchParams.get('api_key'),'movie-test')
assert.match((await askService('Movie Leo')).answer,/multiple films/)
env.TMDB_API_KEY='eyJ.fake.token'
assert.match((await askService('Now playing movies')).answer,/Sample Movie/)
assert.equal(authHeaders.at(-1).Authorization,'Bearer eyJ.fake.token')
assert.ok(urls.every(u=>!u.href.includes('private')&&!u.href.includes('eyJ')))
globalThis.fetch=async()=>new Response('weather-test',{status:401})
assert.match((await askService('Weather in Delhi')).answer,/rejected/)
globalThis.fetch=async()=>new Response('movie-test',{status:429})
assert.match((await askService('Movie Dune')).answer,/request limit/)
const info=await (await app.fetch(new Request(origin+'/health'),env)).json()
assert.ok(info.weatherConfigured&&info.tmdbConfigured)
assert.doesNotMatch(JSON.stringify(info),/weather-test|movie-test|eyJ/)
console.log('Weather, forecast, TMDB movie lookup, provider isolation and key failures passed')
let calls=0
const askMode=async(phrase,assistant='ultron',extra={})=>{
 text=phrase
 return (await send('/voice-chat',{...body,assistant,controls:true,...extra})).json()
}
assert.equal((await askMode('Wake up Jarvis!')).switchTo,undefined)
assert.equal((await askMode('Hello','jarvis')).provider,'Cloudflare Workers AI')
env.ORCAROUTER_API_KEY='demo-orcarouter'
globalThis.fetch=async(url,opts)=>{
 calls++
 assert.equal(url,'https://api.orcarouter.ai/v1/chat/completions')
 assert.equal(opts.headers.Authorization,'Bearer demo-orcarouter')
 assert.equal(JSON.parse(opts.body).model,'orcarouter/free')
 assert.match(JSON.parse(opts.body).messages[0].content,/You are Jarvis/)
 return Response.json({choices:[{message:{content:'Ready.'}}]})
}
assert.equal((await askMode('Ultron, wake up Jarvis.')).switchTo,undefined)
assert.equal((await askMode('Tell me about Jarvis')).provider,'Cloudflare · Llama 3.1 Fast')
assert.equal((await askMode('What is in this photo?', 'jarvis',{photo:body.audio})).provider,'Cloudflare Vision')
assert.equal((await askMode('Wake up, Ultron!','jarvis')).switchTo,undefined)
assert.equal(calls,1)
assert.equal((await askMode('Hello','jarvis')).answer,'Ready.')
assert.equal(calls,2)
globalThis.fetch=async()=>new Response('secret',{status:402})
const fallback=await askMode('Hello','jarvis')
assert.match(fallback.provider,/Cloudflare.*credits/)
assert.equal(fallback.answer,'Four.')
text='Wake up Jarvis'
const switched=await send('/turn',body)
assert.equal(JSON.parse(atob(switched.headers.get('X-Ultron-Turn'))).switchTo,undefined)
console.log('Assistant switching, audio metadata, key fallback and OrcaRouter isolation passed')

for(const status of [401,403,429,500]){
 globalThis.fetch=async()=>new Response('secret',{status})
 const r=await askMode('Hello','jarvis')
 assert.match(r.provider,/Cloudflare Workers AI/)
 assert.equal(r.answer,'Four.')
}
assert.doesNotMatch(readFileSync('index.mjs','utf8'),/api[.]arena[.]ai|ARENA_API_KEY/)
env.SUPABASE_URL='https://project.supabase.co'
env.SUPABASE_SECRET_KEY='sb_secret_test'
const memories=new Map()
globalThis.fetch=async(url,options)=>{
 assert.equal(String(url),'https://project.supabase.co/rest/v1/rpc/ultron_memory_v1')
 assert.equal(options.headers.apikey,'sb_secret_test')
 const {persona,operation,fact}=JSON.parse(options.body)
 if(operation==='save')memories.set(persona,[fact])
 if(operation==='clear')memories.delete(persona)
 return Response.json(memories.get(persona)||[])
}
assert.equal((await askMode('Remember that I like jazz.')).memory,'connected')
assert.equal((await askMode('What do you remember?')).answer,'I like jazz')
assert.equal((await askMode('What do you remember?','jarvis')).answer,'I have no saved notes.')
const originalMemoryAI=env.AI.run
let sent=''
env.AI.run=async(model,input)=>{if(input.messages)sent=JSON.stringify(input.messages);return originalMemoryAI(model,input)}
await askMode('Recommend a song')
assert.match(sent,/I like jazz/)
assert.equal((await askMode('Clear memory')).cleared,true)
assert.equal(memories.size,0)
globalThis.fetch=async()=>new Response('sb_secret_test',{status:403})
const unavailable=await askMode('Remember that I like jazz')
assert.equal(unavailable.memory,'unavailable')
assert.doesNotMatch(JSON.stringify(unavailable),/sb_secret_test/)
assert.equal((await askMode('Hello')).answer,'Four.')
console.log('Supabase voice integration and failure handling passed')
Object.assign(env,{IDRIVE_E2_REGION:'ap-southeast-1',IDRIVE_E2_BUCKET:'demo-private',IDRIVE_E2_ACCESS_KEY_ID:'demo-id',IDRIVE_E2_SECRET_ACCESS_KEY:'demo-secret'})
let snapshots=[],denied=false
globalThis.fetch=async (url,init)=>{
 if(url instanceof Request){
  assert.equal(url.method,'PUT')
  assert.match(url.headers.get('authorization'),/^AWS4-HMAC-SHA256 Credential=demo-id/)
  assert.equal(init.redirect,'manual')
  const payload=await url.json()
  assert.equal(url.url,'https://s3.ap-southeast-1.idrivee2.com/demo-private/ultron-memory/project/'+payload.assistant+'.json')
  assert.deepEqual(Object.keys(payload).sort(),['assistant','notes','updatedAt','version'])
  snapshots.push(payload)
  return new Response('',{status:denied?403:200})
 }
 const {persona,operation,fact}=JSON.parse(init.body)
 if(operation==='save')memories.set(persona,[fact])
 if(operation==='clear')memories.delete(persona)
 return Response.json(memories.get(persona)||[])
}
assert.equal((await askMode('Remember that I like tea')).backup,'synced')
assert.deepEqual(snapshots.at(-1).notes,['I like tea'])
await askMode('What do you remember?')
assert.equal(snapshots.length,1)
assert.equal((await askMode('Remember that I like coffee','jarvis')).backup,'synced')
assert.equal(snapshots.at(-1).assistant,'jarvis')
assert.equal((await askMode('Clear memory')).backup,'synced')
assert.deepEqual(snapshots.at(-1).notes,[])
denied=true
assert.equal((await askMode('Remember that I like tea')).backup,'access denied')
denied=false
assert.equal((await askMode('Back up memory')).backup,'synced')
assert.deepEqual(snapshots.at(-1).notes,['I like tea'])
console.log('IDrive signing, snapshot scope, deletion, provider failure and retry passed')
const fallbackEnv={ULTRON_PASSWORD:'demo',GEMINI_API_KEY:'fake-key',AI:{run:async()=>{throw Error('4006 daily free allocation exceeded')}}}
let stages=[]
globalThis.fetch=async(url,opt)=>{
 assert.equal(opt.headers['x-goog-api-key'],'fake-key')
 assert.ok(url.startsWith('https://generativelanguage.googleapis.com/v1beta/models/'))
 const q=JSON.parse(opt.body)
 const mime=q.contents.at(-1).parts[0].inlineData?.mimeType
 const tts=url.includes('tts:')
 if(tts)assert.equal(q.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Charon')
 stages.push(tts?'speech':mime||'chat')
 const part=tts?{inlineData:{mimeType:'audio/L16;codec=pcm;rate=24000',data:'AQIDBA=='}}:{text:mime?.startsWith('audio/')?'What do you see?':'Hello.'}
 return Response.json({candidates:[{content:{parts:[part]}}]})
}
const fallbackTurn=async payload=>app.fetch(new Request(origin+'/turn',{method:'POST',headers:{origin,authorization:'Bearer demo','Content-Type':'application/json'},body:JSON.stringify(payload)}),fallbackEnv)
for(const photo of ['',body.audio]){
 const r=await fallbackTurn({...body,photo})
 assert.equal(r.headers.get('X-Voice-Provider'),'Charon')
 assert.deepEqual([...new Uint8Array(await r.arrayBuffer())],[1,2,3,4])
 assert.equal(JSON.parse(atob(r.headers.get('X-Ultron-Turn'))).provider,photo?'Gemini Vision':'Gemini')
}
assert.deepEqual(stages,['audio/wav','chat','speech','audio/wav','image/jpeg','speech'])
globalThis.fetch=async()=>new Response('fake-key',{status:429})
const limited=await (await fallbackTurn(body)).json()
assert.match(limited.error,/Gemini limit/)
assert.doesNotMatch(JSON.stringify(limited),/fake-key|Cloudflare/)
console.log('Gemini audio, chat, vision, Charon and quota errors passed')
const sampleWav=Buffer.alloc(48)
sampleWav.write('RIFF');sampleWav.write('WAVE',8)
globalThis.fetch=async()=>Response.json({candidates:[{content:{parts:[{inlineData:{mimeType:'audio/wav',data:sampleWav.toString('base64')}}]}}]})
const wavVoice=await app.fetch(new Request(origin+'/voice',{method:'POST',headers:{origin,authorization:'Bearer demo','Content-Type':'application/json'},body:JSON.stringify({text:'Ready'})}),fallbackEnv)
assert.equal(wavVoice.headers.get('Content-Type'),'audio/wav')
assert.deepEqual(Buffer.from(await wavVoice.arrayBuffer()),sampleWav)
console.log('Charon WAV passthrough passed')
fallbackEnv.GEMINI_API_KEY_2='spare-test'
const mockTurn=async statuses=>{
 const calls=[]
 globalThis.fetch=async(url,opts)=>{
  const model=url.split('/models/')[1].split(':')[0]
  calls.push([model,opts.headers['x-goog-api-key']])
  const code=statuses.shift()
  if(code)return Response.json({error:{details:[{reason:code===400?'API_KEY_INVALID':'OTHER'}]}},{status:code})
  const part=model.endsWith('tts')?{inlineData:{mimeType:'audio/wav',data:sampleWav.toString('base64')}}:{text:'Hello'}
  return Response.json({candidates:[{content:{parts:[part]}}]})
 }
 return {r:await fallbackTurn(body),calls}
}
const modelTest=await mockTurn([429,0,429,0,429,0])
assert.equal(modelTest.r.headers.get('X-Voice-Provider'),'Charon')
assert.deepEqual(modelTest.calls.map(c=>c[0]),['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-3.8-flash-lite-tts','gemini-3.8-flash-tts'])
assert.ok(modelTest.calls.every(c=>c[1]==='fake-key'))
const authTest=await mockTurn([400,0,401,0,401,0])
assert.equal(authTest.r.headers.get('X-Voice-Provider'),'Charon')
assert.deepEqual(authTest.calls.map(c=>c[1]),Array(3).fill(['fake-key','spare-test']).flat())
const capped=await mockTurn([429,429])
assert.equal(capped.calls.length,2)
assert.ok(capped.calls.every(c=>c[1]==='fake-key'))
assert.match((await capped.r.json()).error,/Gemini limit/)
assert.equal((await mockTurn([403])).calls.length,1)
fallbackEnv.GEMINI_API_KEY_2='fake-key'
assert.equal((await mockTurn([401])).calls.length,1)
console.log('Model limits, auth fallback, duplicate credentials and shared quota passed')
let storageCalls=0
globalThis.fetch=async()=>{storageCalls++;throw Error('No external calls expected')}
const direct=await askMode('Wake up Ultron, recommend a song','jarvis',{pauseMemory:true})
assert.equal(direct.switchTo,undefined)
assert.match(sent,/You are Jarvis/)
assert.equal(direct.transcript,'Wake up Ultron, recommend a song')
assert.equal((await askMode('What time is it?','jarvis')).command,true)
assert.equal((await askMode('Repeat that')).replay,true)
for(const phrase of ['Clear memory','Remember that I like tea','Sync notes','Read my notes']){
 assert.match((await askMode(phrase,'jarvis',{pauseMemory:true})).answer,/paused/)
}
assert.equal(storageCalls,0)
console.log('Settings-only assistant selection, command routing, replay, paused memory and isolation passed')
for(const [assistant,voice,persona] of [['jarvis','Apollo','personal assistant'],['ultron','Orion','professional assistant']]){
 const sample=await send('/voice',{assistant,text:'Hello.'})
 assert.equal(sample.headers.get('X-Voice-Provider'),voice)
 text='How can you help?'
 const turn=await send('/turn',{...body,assistant,pauseMemory:true})
 assert.equal(turn.headers.get('X-Voice-Provider'),voice)
 assert.ok(sent.includes(persona))
}
console.log('Assistant-specific personas and both audio routes passed')
env.TMDB_API_KEY='movie-test'
globalThis.fetch=fakeFetch
assert.match((await askService('Jarvis, give me full movie details for Leo 2023')).answer,/Vijay/)
let requested=[]
globalThis.fetch=async u=>{
 requested.push(String(u))
 return String(u).includes('mwmbl')?Response.json({results:[{title:'News',url:'https://example.org/news',content:'Example excerpt'}]}):new Response('<rss><item><title>India news</title><link>https://www.thehindu.com/story</link><pubDate>'+new Date().toUTCString()+'</pubDate></item></rss>')
}
const news=await askService('Latest news about India',{history:['private','details']})
assert.ok(news.sources.length>=2)
assert.ok(requested.length===3&&requested.every(u=>!u.includes('private')))
assert.ok(sent.includes('India news')&&!sent.includes('private'))
text='Search the web for biology'
const streamed=await app.fetch(new Request(origin+'/turn',{method:'POST',headers:{origin,authorization:'Bearer demo','Content-Type':'application/json','X-Ultron-Progress':'1'},body:JSON.stringify(body)}),env)
const lines=(await streamed.text()).split('\n')
assert.equal(lines.pop(),'audio')
assert.equal(JSON.parse(lines.pop()).headers['x-voice-provider'],'Orion')
assert.deepEqual(lines.map(l=>JSON.parse(l).stage),['Transcribing speech','Searching the web','Preparing answer','Generating speech'])
console.log('Detailed movies, private search routing, live progress and audio passed')
