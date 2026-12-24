import app from './index.mjs'
import assert from 'node:assert/strict'
let words,lang,assistant='ultron'
const env={ULTRON_PASSWORD:'sample',GEMINI_API_KEY:'sample',AI:{async run(name,params){
 if(name.includes('whisper')){lang=params.language;return {text:words}}
 if(name.includes('aura')){assert.doesNotMatch(params.text,/[஀-௿]/);return new Response('sound').body}
 const system=params.messages[0].content
 return {response:system.includes('Tamil')?'வணக்கம்!':'Hello!'}
}}}
globalThis.fetch=async(url,opt)=>{
 const data=JSON.parse(opt.body)
 assert.equal(data.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,assistant==='jarvis'?'Puck':'Charon')
 assert.match(data.contents[0].parts[0].text,/[஀-௿]/)
 return Response.json({candidates:[{content:{parts:[{inlineData:{data:'AQIDBA==',mimeType:'audio/L16;rate=24000'}}]}}]})
}
async function turn(phrase,locale='auto'){
 words=phrase
 return app.fetch(new Request('https://example.org/turn',{method:'POST',headers:{origin:'https://example.org',authorization:'Bearer sample','Content-Type':'application/json','X-Language':locale},body:JSON.stringify({assistant,audio:'YXVkaW8gc2FtcGxlIGRhdGE=',mime:'audio/wav',controls:true})}),env)
}
for(const [question,choice,voice] of [['வணக்கம்','auto','Charon'],['Hello','auto','Orion'],['Hello','ta-IN','Charon'],['Hello','en-IN','Orion'],['AI பற்றி சொல்லுங்கள்','auto','Charon']]){
 const r=await turn(question,choice)
 assert.equal(r.headers.get('X-Voice-Provider'),voice)
 assert.equal(lang,choice==='auto'?undefined:choice.slice(0,2))
 assert.equal(JSON.parse(Buffer.from(r.headers.get('X-Ultron-Turn'),'base64')).locale,voice==='Charon'?'ta-IN':'en')
}
assert.equal((await (await turn('மீண்டும் சொல்லுங்கள்')).json()).replay,true)
assert.equal((await (await turn('இப்போது மணி என்ன?')).json()).locale,'ta-IN')
console.log('Auto, fixed, mixed speech, Tamil replay, clock and voice routes passed')
for(const [phrase,tone] of [['Speak angrily','angry'],['I am angry','caring'],['அன்பாக பேசு','love'],['கோபமாக பேசு','angry'],['I won','happy'],['I love you','love'],['Hello','calm']]){
 const r=await turn(phrase)
 assert.equal(JSON.parse(Buffer.from(r.headers.get('X-Ultron-Turn'),'base64')).emotion,tone)
}
console.log('Bilingual emotion selection passed')
const runNormally=env.AI.run
for(const [msg,mood] of [['[happy] Congratulations!','happy'],['[caring] That sounds difficult.','caring'],['[love] That is very sweet.','love'],['[angry] That is unacceptable.','angry'],['The answer is four.','calm']]){
 env.AI.run=async(name,params)=>{
  if(!params.messages)return runNormally(name,params)
  assert.match(params.messages[0].content,/Choose a fresh voice style/)
  return {response:msg}
 }
 const response=await turn('Tell me more')
 const record=JSON.parse(Buffer.from(response.headers.get('X-Ultron-Turn'),'base64'))
 assert.equal(record.emotion,mood)
 assert.equal(record.answer,msg.replace(/^\[\w+\] /,''))
}
console.log('Contextual tone changes and clean spoken output passed')
env.AI.run=runNormally
assistant='jarvis'
assert.equal((await turn('வணக்கம்')).headers.get('X-Voice-Provider'),'Puck')
assert.equal((await turn('Hello')).headers.get('X-Voice-Provider'),'Apollo')
assistant='ultron'
assert.equal((await turn('Hello')).headers.get('X-Voice-Provider'),'Orion')
console.log('Assistant and language voice switching passed')
