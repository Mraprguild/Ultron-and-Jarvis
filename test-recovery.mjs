import assert from 'node:assert/strict'
import app from './index.mjs'
const origin='https://example.org'
const env={ULTRON_PASSWORD:'test',GEMINI_API_KEY:'example',AI:{async run(name){
 if(name.includes('whisper'))return {text:''}
 if(name.includes('aura'))throw Error('AI timeout')
 return {response:''}
}}}
let count=0
globalThis.fetch=async(url,opts)=>{
 const payload=JSON.parse(opts.body)
 const tts=!!payload.generationConfig.speechConfig
 const audio=!!payload.contents[0].parts[0].inlineData
 count++
 return Response.json({candidates:[{content:{parts:[tts?{inlineData:{mimeType:'audio/L16;rate=24000',data:'AQIDBA=='}}:{text:audio?'How are you?':'Good.'}]}}]})
}
const response=await app.fetch(new Request(origin+'/turn',{method:'POST',headers:{origin,authorization:'Bearer test','Content-Type':'application/json'},body:JSON.stringify({audio:'YXVkaW8gc2FtcGxlIGRhdGE=',mime:'audio/wav'})}),env)
assert.equal(response.headers.get('X-Voice-Provider'),'Charon')
assert.equal(count,3)
assert.equal(JSON.parse(atob(response.headers.get('X-Ultron-Turn'))).answer,'Good.')
console.log('Empty transcript, empty chat and voice timeout recovery passed')
