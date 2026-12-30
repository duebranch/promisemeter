import {readFileSync, writeFileSync} from 'node:fs'
const html=readFileSync('ui.html','utf8')
const js=['engine.js','chat.js'].map(file=>readFileSync(file,'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
const page=html.replace('/* ENGINE */',()=>js)
writeFileSync('PromptDoctor.html',page)
const logic=page.split('<script>')[1].split('</script>')[0]
writeFileSync('extension/popup.js',logic)
writeFileSync('extension/popup.html',page.split('<script>')[0].replace("script-src 'unsafe-inline'","script-src 'self'")+'<script src="popup.js"></script></html>')
