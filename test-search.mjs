import assert from 'node:assert/strict'
import app from './index.mjs'
let words,lang,detected,question,sys,calls=[],bad=false
const env={ULTRON_PASSWORD:'test',SERPER_API_KEY:'fake',AI:{async run(name,args){
 if(name.includes('whisper')){lang=args.language;return {text:words,language:detected}}
 sys=args.messages[0].content
 return {response:sys.includes('natural conversational Tamil')?'[calm] சூரிய ஆற்றல்.':'[calm] Solar energy.'}
}}}
global.fetch=async(url,o)=>{
 calls.push(String(url))
 if(String(url).includes('serper.dev')){question=JSON.parse(o.body);return bad?new Response('',{status:429}):Response.json({organic:[{title:'Sunlight',link:'https://example.org/report',snippet:'Solar energy is useful.'}]})}
 if(String(url).includes('mwmbl'))return Response.json({results:[{url:'https://example.org/info',title:'Sun',content:'Solar energy.'}]})
 throw Error('Unexpected URL')
}
async function ask(text,l='auto',history=[]){
 words=text;const r=await app.fetch(new Request('https://local.test/voice-chat',{method:'POST',headers:{origin:'https://local.test',authorization:'Bearer test','content-type':'application/json','X-Language':l},body:JSON.stringify({audio:'YXVkaW8gc2FtcGxlIGRhdGE=',mime:'audio/wav',assistant:'ultron',emotion:'auto',controls:true,history})}),env)
 const d=await r.json();assert.equal(r.status,200,JSON.stringify(d));return d
}
let d=await ask('Google search for solar energy')
assert.equal(question.q,'solar energy');assert.equal(d.locale,'en');assert.equal(lang,undefined);assert.ok(sys.includes('one-sentence spoken summary'))
let pair=[d.transcript,d.answer]
d=await ask('Full details','auto',pair);assert.equal(calls.length,2);assert.ok(sys.includes('complete spoken explanation'));assert.equal(d.transcript,pair[0])
d=await ask('விரிவாக சொல்லுங்கள்','auto',pair);assert.equal(calls.length,3);assert.equal(d.locale,'ta-IN');assert.equal(question.hl,'ta')
d=await ask('கூகுளில் சூரிய ஆற்றல் பற்றி தேடு','ta-IN');assert.equal(lang,'ta');assert.equal(question.q,'சூரிய ஆற்றல்')
d=await ask('Google search for planets','en');assert.equal(lang,'en');assert.equal(d.locale,'en')
const n=calls.length;await ask('Full details','en',['Remember these session notes: news about me','Understood.']);assert.equal(calls.length,n)
assert.equal((await ask('முழுத் திரை')).command,true)
assert.equal((await ask('Fullscreen')).command,true)
detected='ta';assert.equal((await ask('vanakkam')).locale,'ta-IN');detected='en'
bad=true;d=await ask('Google search for solar energy');assert.ok(calls.at(-1).includes('mwmbl'),calls);assert.ok(d.answer.includes('alternative web sources'),JSON.stringify(d))
console.log('Passed bilingual speech routing, search, details, private notes exclusion, 429 fallback and commands')
assert.equal((await ask('I feel overwhelmed')).emotion,'caring')
assert.equal((await ask('I won')).emotion,'happy')
assert.equal((await ask('மன அழுத்தம்')).emotion,'caring')
assert.equal((await ask('I love you')).emotion,'love')
assert.equal((await ask('Do not sound angry')).emotion,'calm')
console.log('Emotional response selection and negation passed')
for(const q of ['open calculator','Jarvis open calculator','open wifi settings','Open Bluetooth settings','volume up','யூடியூப் திற','டார்ச் ஆன்','show installed apps','open gmail','launch clock']) assert.equal((await ask(q)).command,true,q)
console.log('Web and device commands passed')
