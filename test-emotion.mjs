import assert from 'node:assert/strict'
import app from './index.mjs'
const origin='https://sample.test'
let phrase,style,reply,request
const env={ULTRON_PASSWORD:'demo',GEMINI_API_KEY:'sample',AI:{async run(model,data){
 if(model.includes('whisper'))return {text:phrase}
 if(model.includes('aura')){request=data;return new Response('audio').body}
 return {response:reply}
}}}
global.fetch=async(url,opts)=>{
 const b=JSON.parse(opts.body)
 if(url.endsWith('auth_tokens'))return Response.json({name:'auth_tokens/sample'})
 style=b.contents[0].parts[0].speechMetadata.style
 return Response.json({candidates:[{content:{parts:[{inlineData:{data:'AQIDBA==',mimeType:'audio/L16;rate=24000'}}]}}]})
}
const send=(path,assistant,emotion='auto',text='Hello')=>app.fetch(new Request(origin+path,{method:'POST',headers:{origin,'Content-Type':'application/json',authorization:'Bearer demo'},body:JSON.stringify({assistant,emotion,text,audio:'YXVkaW8gc2FtcGxlIGRhdGE=',mime:'audio/wav'})}),env)
for(const assistant of ['ultron','jarvis']){
 for(const [q,label,want] of [['I won','calm','happy'],['I wonder why','calm','calm'],['A difficult day','caring','caring'],['Do not sound angry','angry','calm'],['I feel overwhelmed','happy','caring'],['அன்பாக பேசு','calm','love'],['Speak firmly','calm','angry'],['Explain gravity','calm','calm']]){
  phrase=q;reply='['+label+'] '+(q.startsWith('அ')?'வணக்கம்':'Done.')
  const d=await (await send('/voice-chat',assistant)).json()
  assert.equal(d.emotion,want,q);assert.ok(!d.answer.startsWith('['))
 }
 await send('/voice',assistant,'happy','Congratulations.')
 assert.equal(request.text,'Congratulations!')
 assert.equal(request.speaker,assistant==='jarvis'?'apollo':'orion')
 await send('/voice',assistant,'caring','வணக்கம்')
 assert.match(style,/reassuring/)
 await send('/voice',assistant,'happy','வணக்கம்')
 assert.match(style,/Cheerful/)
}
const live=await (await send('/live-token','ultron')).json()
assert.match(live.setup.systemInstruction.parts[0].text,/each new turn/)
assert.equal(live.setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Charon')
console.log('Automatic tone changes, negation, bilingual delivery and Live instructions passed')
