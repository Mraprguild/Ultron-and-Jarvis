import assert from 'node:assert/strict'
import app from './index.mjs'
let words,language,answer,fail=false,seen=[],query,system
const env={ULTRON_PASSWORD:'demo',GEMINI_API_KEY:'sample',AI:{async run(name,input){
 if(name.includes('whisper'))return {text:words,transcription_info:{language}}
 if(name.includes('aura'))return new Response('sample').body
 seen.push(name)
 if(fail&&name.includes('gpt-oss'))throw Error('Model unavailable')
 system=input.messages[0].content
 return {response:answer}
}}}
globalThis.fetch=async(url,opts)=>{
 if(url.startsWith('https://openlibrary.org/')){
  query=new URL(url).searchParams
  return Response.json({docs:[{key:'/works/OL123W',title:'The Hobbit',author_name:['J.R.R. Tolkien'],first_publish_year:1937}]})
 }
 assert.match(url,/tts:generateContent/)
 assert.doesNotMatch(JSON.parse(opts.body).contents[0].parts[0].text,/\[lang=/)
 return Response.json({candidates:[{content:{parts:[{inlineData:{mimeType:'audio/L16;rate=24000',data:'AQIDBA=='}}]}}]})
}
async function turn(q,lang,out,voice){
 words=q;language=lang;answer=out;seen=[]
 const origin='https://unit.invalid'
 const r=await app.fetch(new Request(origin+'/turn',{method:'POST',headers:{origin,authorization:'Bearer demo','Content-Type':'application/json'},body:JSON.stringify({audio:'YXVkaW8gc2FtcGxlIGRhdGE=',mime:'audio/wav'})}),env)
 assert.equal(r.headers.get('X-Voice-Provider'),voice)
 return JSON.parse(Buffer.from(r.headers.get('X-Ultron-Turn'),'base64'))
}
assert.equal((await turn('Hola',undefined,'[lang=es] [happy] ¡Hola!','Charon')).answer,'¡Hola!')
assert.equal((await turn('नमस्ते',undefined,'नमस्ते','Charon')).locale,'hi')
assert.equal((await turn('Bonjour','fr','Bonjour','Charon')).locale,'fr')
assert.match(system,/ISO code fr/)
assert.equal((await turn('こんにちは','ja','こんにちは','Charon')).locale,'ja')
const book=await turn('Find the book The Hobbit.','en','Tolkien wrote it.','Orion')
assert.equal(query.get('title'),'The Hobbit')
assert.equal(book.sources[0].uri,'https://openlibrary.org/works/OL123W')
assert.match(book.provider,/Open Library/)
await turn('Books by Jane Austen','en','Pride and Prejudice.','Orion')
assert.equal(query.get('author'),'Jane Austen')
fail=true
const result=await turn('What is gravity?','en','Gravity is attraction.','Orion')
assert.match(result.provider,/Llama/)
assert.deepEqual(seen,['@cf/openai/gpt-oss-20b','@cf/meta/llama-3.1-8b-instruct-fp8-fast'])
console.log('Auto languages, spoken book results and Llama fallback passed')
