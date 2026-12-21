import base64,json,pathlib
p=pathlib.Path
asset=base64.b64encode(p('ultron-hud.webp').read_bytes()).decode('ascii')
p('index.mjs').write_text(p('worker.mjs').read_text()+'\nconst page='+json.dumps(p('ui.html').read_text().replace('/assets/ultron-hud.webp','data:image/webp;base64,'+asset))+';')
signer=p('aws4fetch.js').read_text().replace('export { AwsClient, AwsV4Signer };','return AwsClient;')
p('index.mjs').write_text(p('index.mjs').read_text()+'\n/* aws4fetch 1.0.20\n'+p('aws4fetch.LICENSE').read_text()+'*/\nconst E2Client=(()=>{\n'+signer+'\n})();\n')
