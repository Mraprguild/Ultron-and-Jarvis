import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
const html=await readFile('ui.html','utf8')
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1]
let now=0,rms=0,recordings=0,stopped=0,requests=[],timerId=0,signed=false
let timers=new Map(),events={},elements=new Map()
class MockElement{
 constructor(){this.value='';this.checked=false;this.hidden=false;this.dataset={};this.style={};this.paused=true;this.ended=false;this.open=false}
 setAttribute(name,value){this[name]=value}showModal(){this.open=true}close(){this.open=false}focus(){}replaceChildren(){}append(){}
 pause(){this.paused=true}load(){}removeAttribute(){} 
 async play(){this.paused=false;this.ended=false;this.onplaying?.()}
}
const get=id=>{if(!elements.has(id))elements.set(id,new MockElement());return elements.get(id)}
get('password').value='test'
get('client').value='test.apps.googleusercontent.com'
const doc={hidden:false,getElementById:get,addEventListener:(name,cb)=>events[name]=cb,createElement:()=>new MockElement()}
class Recorder{
 static isTypeSupported(){return true}
 constructor(){this.mimeType='audio/webm';this.state='inactive'}
 start(){this.state='recording';recordings++}
 stop(){this.state='inactive';queueMicrotask(()=>{this.ondataavailable?.({data:new Blob([new Uint8Array(1024)])});this.onstop?.()})}
}
class Context{
 constructor(){this.state='running'}
 async resume(){this.state='running'}
 async close(){this.state='closed'}
 createMediaStreamSource(){return {connect(){},disconnect(){}}}
 createAnalyser(){return {fftSize:1024,connect(){},disconnect(){},getFloatTimeDomainData(values){values.fill(rms)}}}
}
class Reader{readAsDataURL(blob){blob.arrayBuffer().then(b=>{this.result='data:audio/webm;base64,'+Buffer.from(b).toString('base64');this.onload?.()}).catch(()=>this.onerror?.())}}
const mockWindow={MediaRecorder:Recorder,AudioContext:Context,addEventListener(name,fn){events[name]=fn}}
const mockedFetch=async (path,opts)=>{
 if(path==='/health')return Response.json({ready:true,aiConfigured:true,passwordConfigured:true,authenticated:signed,voice:{configured:true}})
 if(path==='/session'){signed=true;return Response.json({authenticated:true})}
 requests.push({path,body:JSON.parse(opts.body)})
 if(path==='/voice-chat')return Response.json({answer:'Hello from Ultron.',transcript:'Hello',sources:[]})
 if(path==='/voice')return new Response(new Uint8Array([73,68,51]),{headers:{'Content-Type':'audio/wav'}})
 throw Error('Unexpected route '+path)
}
class Clock extends Date {static now(){return now}}
const schedule=(fn,ms,repeat)=>{timers.set(++timerId,{fn,ms,next:now+ms,repeat});return timerId}
const context={document:doc,window:mockWindow,location:{origin:'https://test'},localStorage:{ultronVoiceV3:"Offline",ultronVoiceV2:"Device",ultronMode:"text"},sessionStorage:{},navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){stopped++}}]})}},MediaRecorder:Recorder,FileReader:Reader,Blob,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},fetch:mockedFetch,AbortController,DOMException,Date:Clock,setInterval:(fn,ms)=>schedule(fn,ms,true),clearInterval:id=>timers.delete(id),setTimeout:(fn,ms)=>schedule(fn,ms,false),clearTimeout:id=>timers.delete(id)}
runInNewContext(script,context)
const flush=async()=>{for(let i=0;i<6;i++)await new Promise(resolve=>setImmediate(resolve))}
async function advance(ms,value){
 rms=value;
 for(let end=now+ms;now<end;){now+=Math.min(80,end-now);for(const [id,t] of [...timers])if(timers.has(id)&&t.next<=now){if(t.repeat)t.next+=t.ms;else timers.delete(id);t.fn()}await flush()}
}
await flush()
assert.equal(get('dialog').open,true);await get('closeSettings').onclick();await flush()
assert.equal(signed,true);assert.equal(recordings,1);assert.equal(get('orb').dataset.state,'recording');assert.equal(get('password').value,'')
assert.equal(get('headline').textContent,'Listening')
await advance(400,0.07)
await advance(350,0.003)
assert.equal(requests.length,0)
await advance(400,0.003)
await flush()
assert.deepEqual(requests.map(r=>r.path),['/voice-chat','/voice'])
assert.ok(stopped>=1)
assert.equal(get('headline').textContent,'Ultron is speaking')
assert.equal(get('orb').dataset.state,'speaking')
assert.ok(html.includes('[data-state=recording]){--neon:33,242,147'))
assert.ok(html.includes('#app{--neon:255,48,66'))
get('player').ended=true;get('player').onended()
await advance(600,0.003)
assert.equal(recordings,2);assert.equal(get('orb').dataset.state,'recording')
assert.equal(get('headline').textContent,'Listening')
doc.hidden=true;events.visibilitychange()
assert.equal(get('headline').textContent,'Ready to listen')
assert.ok(stopped>=2)
await advance(2000,0.003)
assert.equal(recordings,2)
assert.equal(requests.length,2)
doc.hidden=false;events.visibilitychange();await flush()
assert.equal(recordings,3)
assert.equal(get('headline').textContent,'Listening')
const stoppedBefore=stopped
await advance(20500,0.003)
assert.equal(recordings,4)
assert.equal(stopped,stoppedBefore)
assert.equal(requests.length,2)
get('cancel').onclick();await flush()
assert.equal(get('headline').textContent,'Ready to listen')
doc.hidden=true;events.visibilitychange();doc.hidden=false;events.visibilitychange();await flush()
assert.equal(recordings,4)
console.log('Simulated browser: sign-in auto-start, speech-pause response, automatic listening, background stop, foreground resume, silence discard, explicit stop passed')
get('cancel').onclick()
const beforeRecovery=requests.length
runInNewContext("signedIn=true;recoverVoice('Hello there',generation)",context)
await flush()
assert.equal(requests.length,beforeRecovery+1)
assert.equal(requests.at(-1).body.stream,false)
assert.equal(requests.at(-1).body.voice,'Orion')
assert.equal(get('player').hidden,false)
console.log('Buffered Orion playback retry passed')

assert.doesNotMatch(html,/speechSynthesis|SpeechRecognition|phoneChoice|textarea|textMode|id="composer"/)
assert.doesNotMatch(html,/voiceChoice|Fenrir|espeak|onnxruntime|ultronTone|offlineSpeak/)
assert.doesNotMatch(html,/savedReply|Showing text|replies stay on screen|id="sources"|id="suggest"|<textarea/)
function assertSilentDisplay(text){
 assert.equal(runInNewContext('lastAnswer',context),text)
 for(const el of elements.values())assert.ok(!String(el.textContent||'').includes(text))
}
assertSilentDisplay('Hello from Ultron.')
runInNewContext("holdForReplay('Read this reply',generation)",context)
assertSilentDisplay('Read this reply')
get('reset').onclick();await flush()
assert.equal(runInNewContext('lastAnswer',context),'')
await runInNewContext('renewSession()',context)
assert.equal(signed,true)
get('cancel').onclick()
console.log('Cloud voice only, no visible answers, reset and active renewal passed')
get('mic').onclick();await flush()
events.offline();assert.equal(get('headline').textContent,'Offline')
events.online();await flush();assert.equal(get('headline').textContent,'Listening')
events.offline();get('cancel').onclick();events.online();await flush()
assert.equal(get('headline').textContent,'Ready to listen')
console.log('Reconnect and respect manual stop passed')
let wave
context.URL.createObjectURL=b=>{wave=b;return 'blob:wave'}

for(const frames of [[[85],[1,15],[16]],[[85,1,15,16]]]){
 context.packet=new Response(new ReadableStream({start(c){for(const frame of frames)c.enqueue(Uint8Array.from(frame));c.close()}}),{headers:{'X-Early-Reply':'1','X-Audio-Format':'pcm-s16le-24000-mono'}})
 await runInNewContext('playResponse(packet,generation,true)',context)
 assert.deepEqual([...new Uint8Array(await wave.arrayBuffer()).slice(44)],[15,16])
 assert.equal(runInNewContext('playingVoice',context),'Orion')
}
console.log('Split and combined frame playback passed')
runInNewContext("rememberReply('Replay this');",context)
context.packet=new Response(new Uint8Array([1,2,3,4]),{headers:{'X-Audio-Format':'pcm-s16le-24000-mono'}})
await runInNewContext('playResponse(packet,generation,true);',context)
runInNewContext('cancelTurn()',context)
const callsBefore=requests.length
get('replay').onclick()
await flush()
assert.equal(requests.length,callsBefore)
assert.equal(get('player').hidden,false)
runInNewContext("forgetReply()",context)
assert.equal(runInNewContext('savedAudio',context),null)
console.log('Replay without second speech request and cache clearing passed')
const pts=[]
context.audioClock={
 async close(){},state:'running',get currentTime(){return now/1000},
 createBuffer(_,n,rate){return {duration:n/rate,getChannelData:()=>new Float32Array(n)}},
 createBufferSource(){return {connect(){},stop(){},start(t){pts.push([t,this.buffer.duration])}}}
}
runInNewContext('cancelTurn();rememberReply("Cloud replay");analysisContext=audioClock',context)
let pipe
context.packet=new Response(new ReadableStream({start(c){pipe=c}}),{headers:{'X-Audio-Format':'pcm-s16le-24000-mono'}})
const playing=runInNewContext('playResponse(packet,generation)',context)
pipe.enqueue(new Uint8Array(3500));await flush();assert.equal(pts.length,0)
pipe.enqueue(new Uint8Array(340));await flush();assert.equal(pts.length,1)
await advance(75,0)
pipe.enqueue(new Uint8Array(1100));await flush()
pipe.enqueue(new Uint8Array(188));pipe.close();await flush()
assert.equal(pts.length,3)
for(let i=1;i<3;i++)assert.equal(pts[i][0],pts[i-1][0]+pts[i-1][1])
await advance(500,0);await playing
get('player').playbackRate=1.6
get('replay').onclick()
assert.equal(get('player').playbackRate,1)
console.log('Continuous Orion playback and normal replay speed passed')

runInNewContext("cancelTurn();activeSession=true;pausedByUser=false;limitFailures=0;holdForReplay('Keep the answer',generation,'Voice quota reached')",context)
assertSilentDisplay('Keep the answer')
const previous=requests.length
await advance(14900,0)
assert.match(get('status').textContent,/Replay later/)
assert.equal(requests.length,previous)
await advance(200,0)
assert.equal(requests.length,previous)
get('replay').onclick();await flush()
assert.equal(requests.length,previous+1)
assert.equal(requests.at(-1).path,'/voice')
assert.equal(requests.at(-1).body.text,'Keep the answer')
assert.equal(requests.at(-1).body.voice,'Orion')
runInNewContext('cancelTurn();activeSession=true;pauseQuota();stopAll()',context)
const beforeCancel=recordings
await advance(46000,0)
assert.equal(recordings,beforeCancel)
console.log('Manual replay retries voice only, stopping cancels scheduled retry')
assert.equal(context.voiceCommand("Set a timer for 5 minutes").seconds,300)
assert.equal(context.voiceCommand("Cancel timer").kind,"cancel timer")
assert.equal(context.voiceCommand("Remember that I like jazz").fact,"I like jazz")
assert.equal(context.voiceCommand("Clear memory").kind,"forget")
const midnightIST=Date.parse('2026-12-18T18:30:00Z')
assert.equal(context.kolkataTime(midnightIST-1000),'11:59:59 PM IST')
assert.equal(context.kolkataTime(midnightIST),'12:00:00 AM IST')
assert.equal(context.kolkataTime(midnightIST+1000),'12:00:01 AM IST')
assert.match(context.spokenTime('date',midnightIST),/19 December 2026/)
console.log('Kolkata midnight rollover and spoken date passed')

assert.equal(context.kolkataTime(midnightIST+43200000),'12:00:00 PM IST')
assert.equal(context.kolkataTime(midnightIST+46801000),'01:00:01 PM IST')
console.log('12-hour Kolkata noon and afternoon passed')

runInNewContext('stopAll();signedIn=true;cloudPause=0;voiceReady=true;chatReady=true',context)
const media=context.navigator.mediaDevices, micOnly=media.getUserMedia, create=doc.createElement
let frames=0,released=0,requested=[]
function cameraDevice(){
 const track={stop(){released++}}
 return {getTracks:()=>[track],getVideoTracks:()=>[track]}
}
media.getUserMedia=async opts=>{
 if(!opts.video)return micOnly(opts)
 assert.equal(opts.audio,false);requested.push(opts.video.facingMode.ideal);return cameraDevice()
}
doc.createElement=name=>name==='canvas'?{getContext:()=>({drawImage(){frames++}}),toDataURL:()=> 'data:image/jpeg;base64,QUJDREVGR0hJSktM'}:create(name)
Object.assign(get('cameraPreview'),{videoWidth:1280,videoHeight:720,readyState:4})
get('visionTile').onclick()
await get('liveStart').onclick();await flush()
assert.equal(get('cameraHud').hidden,false)
assert.equal(frames,0)
await advance(800,.08);await advance(1400,0)
assert.equal(frames,1)
const turns=requests.filter(x=>x.body.liveFrame)
assert.equal(turns.length,1)
assert.equal(turns[0].body.photo,'QUJDREVGR0hJSktM')
await get('flipCamera').onclick();await flush()
assert.deepEqual(requested,['environment','user'])
assert.equal(released,1)
doc.hidden=true;events.visibilitychange()
assert.equal(released,2);assert.equal(get('cameraHud').hidden,true)
doc.hidden=false
let resolveCamera
media.getUserMedia=()=>new Promise(resolve=>resolveCamera=resolve)
const pendingCamera=get('liveStart').onclick()
get('visionDialog').oncancel()
resolveCamera(cameraDevice());await pendingCamera
assert.equal(released,3)
assert.equal(get('cameraPreview').srcObject,null)
console.log('Camera preview, single frame per question, flip, background release and permission race passed')
runInNewContext("notes=['private'];conversationHistory=['one','two'];setAssistant('jarvis')",context)
assert.equal(get('assistantTitle').textContent,'JARVIS')
assert.equal(runInNewContext("notes.length+conversationHistory.length",context),0)
context.setAssistant('ultron')
assert.equal(get('assistantTitle').textContent,'ULTRON')
console.log('Assistant title and memory isolation passed')

context.setAssistant('jarvis')
assert.equal(get('app').dataset.assistant,'jarvis')
await get('expand').onclick()
assert.equal(get('app').dataset.focus,'on')
await get('expand').onclick()
assert.equal(get('app').dataset.focus,'off')
context.packet=new Response(new Uint8Array([1,2,3,4]),{headers:{'X-Audio-Format':'pcm-s16le-24000-mono','X-Voice-Provider':'Puck'}})
await runInNewContext("cancelTurn();rememberReply('Backup voice');playResponse(packet,generation,true)",context)
assert.equal(runInNewContext('playingVoice',context),'Puck')
assert.equal(runInNewContext('savedAudio.voice',context),'Puck')
console.log('Puck fallback audio and replay cache passed')
assert.equal(context.trimOffset(null,16000,320000),0)
assert.equal(context.trimOffset(10900,16000,320000),160000)
assert.equal(context.trimOffset(10900,16000,32000),0)
runInNewContext("stopAll();signedIn=true;setAssistant('jarvis');conversationHistory=['test','test'];notes=['test'];rememberReply('private')",context)
get('assistantSelect').value='ultron'
get('assistantSelect').onchange()
assert.equal(context.localStorage.ultronAssistant,'ultron')
assert.doesNotMatch(html,/wake up|selectJarvis|selectUltron|d\.switchTo/i)
assert.equal(get('assistantTitle').textContent,'ULTRON')
assert.equal(runInNewContext("notes.length+conversationHistory.length+lastAnswer.length",context),0)
get('noteMode').onclick()
assert.equal(runInNewContext('pauseMemory',context),true)
console.log('Manual switching, notes control, and silence trimming passed')
get('assistantSelect').value='jarvis'
get('assistantSelect').onchange()
assert.equal(runInNewContext('voiceName',context),'Apollo')
assert.match(get('voiceProfile').textContent,/Personal assistant/)
get('testVoice').onclick()
await flush()
assert.equal(requests.at(-1).body.assistant,'jarvis')
assert.equal(requests.at(-1).body.voice,'Apollo')
console.log('Jarvis voice preview passed')
context.TextDecoder=TextDecoder
context.ReadableStream=ReadableStream
context.Response=Response
const wire=new TextEncoder().encode('{"stage":"Looking up TMDB"}\n{"status":200,"headers":{"content-type":"audio/mpeg"}}\n')
context.packet=new Response(new ReadableStream({start(c){c.enqueue(wire.slice(0,7));c.enqueue(new Uint8Array([...wire.slice(7),255,10,9]));c.enqueue(new Uint8Array([4,1]));c.close()}}),{headers:{'Content-Type':'application/x-ultron-turn'}})
const unpacked=await runInNewContext('unpackTurn(packet,generation)',context)
assert.deepEqual([...new Uint8Array(await unpacked.arrayBuffer())],[255,10,9,4,1])
assert.equal(get('headline').textContent,'Looking up TMDB')
console.log('Fragmented progress and audio passed')
assert.match(html,/id="language"/)
assert.equal(context.localAction('ஐந்து நிமிடம் டைமர் வை').seconds,300)
assert.equal(context.localAction('இப்போது மணி என்ன?').kind,'clock')
console.log('Automatic language UI and Tamil commands passed')
context.setAssistant('ultron')
get('emotion').value='love'
get('emotion').onchange()
assert.equal(context.selectedTone(),'love')
context.setAssistant('jarvis')
assert.equal(context.selectedTone(),'auto')
assert.equal(get('nvPanel').hidden,true)
assert.notEqual(get('tonePanel').hidden,true)
get('emotion').value='happy';get('emotion').onchange();assert.equal(context.selectedTone(),'happy')
context.setAssistant('ultron')
assert.equal(context.selectedTone(),'love')
console.log('Emotion preference and Jarvis isolation passed')
let releaseHealth
context.fetch=(path,opts)=>path==='/health'?new Promise(r=>releaseHealth=r):mockedFetch(path,opts)
runInNewContext('stopAll();signedIn=false;chatReady=false;voiceReady=false;cloudPause=0;authView()',context)
const late=context.refreshHealth()
get('password').value='sample'
await context.signInAndListen()
await flush()
assert.equal(runInNewContext('signedIn&&activeSession',context),true)
releaseHealth(Response.json({ready:true,aiConfigured:true,passwordConfigured:true,authenticated:false,voice:{configured:true}}))
await late
assert.equal(runInNewContext('signedIn&&activeSession',context),true)
console.log('Late health response cannot undo successful sign-in')
const detector=context.createSpeechDetector()
let at=0
function samples(level,n){
 let result
 for(let i=0;i<n;i++)result=detector.sample(level,at+=80)
 return result
}
assert.equal(samples(.0015,25).heard,false)
assert.equal(samples(.08,1).heard,false)
assert.equal(samples(.0015,6).heard,false)
assert.equal(samples(.0055,5).heard,true)
assert.equal(samples(.002,6).complete,false)
assert.equal(samples(.006,4).complete,false)
assert.equal(samples(.002,9).complete,true)
console.log('Quiet speech, click rejection and 480 ms phrase pause passed')
runInNewContext("stopAll();setPaused(false);activeSession=true;rememberReply('discard');deadline=Date.now()+60000;tick();currentLive={abort:new AbortController(),stopAudio(){},oldLabel:'Live'}",context)
assert.equal(runInNewContext("liveGoodbye(currentLive,{inputTranscription:{text:'Goodbye'}})",context),false)
runInNewContext("liveGoodbye(currentLive,{inputTranscription:{text:' is a song'}})",context)
await advance(650,0)
assert.equal(runInNewContext("poweredOff",context),false)
runInNewContext("liveGoodbye(currentLive,{turnComplete:true});liveGoodbye(currentLive,{inputTranscription:{text:'Good'}});liveGoodbye(currentLive,{inputTranscription:{text:' bye!'}})",context)
await advance(600,0)
assert.equal(runInNewContext("poweredOff&&pausedByUser&&!currentLive&&!stream&&!cameraStream&&!activeSession&&!lastAnswer&&!deadline",context),true)
assert.equal(context.localStorage.ultronOff,'1')
const countAfterOff=recordings
events.online();events.visibilitychange();await advance(5000,0)
assert.equal(recordings,countAfterOff)
get('mic').onclick();await flush()
assert.equal(context.localStorage.ultronOff,'0')
console.log('Live shutdown, cancellation, persistent pause and manual restart passed')
assert.equal(context.localAction('Open Solar System Live').url,'https://mraprguild-solar-system-live.vercel.app/')
