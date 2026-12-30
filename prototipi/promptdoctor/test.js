import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {analyze,collect,demo} from './engine.js'
const ids=(text,project=demo)=>analyze(text,project).issues.map(i=>i.id)
test('demo covers all seven rules',()=>assert.deepEqual(ids(demo.prompt),['conflict','architecture','dependency','file','feature','details','tokens']))
test('standalone contradictory directives become a clarification',()=>{
 const draft=analyze(demo.prompt,demo).improved
 assert.doesNotMatch(draft,/Usa TypeScript/i)
 assert.match(draft,/Chiedimi se usare/)
 assert.equal(draft.split('pagina più bella').length,2)
})
test('English polarity',()=>assert.ok(ids('Use React but do not use React').includes('conflict')))
test('negated dependency',()=>assert.ok(!ids('Usa React senza axios e Vue').includes('dependency')))
test('explicit migration',()=>assert.ok(!ids('Migra da React a Vue').includes('architecture')))
test('Windows paths',()=>assert.ok(!ids('Modifica src\\auth\\LoginForm.tsx').includes('file')))
test('intentional new file',()=>assert.ok(!ids('Crea il file src/Panel.tsx').includes('file')))
test('malformed package file is unknown',()=>assert.ok(!ids('Usa Vue nel mio progetto',{files:[],sources:{'package.json':'{'}}).includes('dependency')))
test('no source matches in tests',()=>assert.ok(!ids('Implementa login utente',{files:[],sources:{'tests/login.ts':'login()'}}).includes('feature')))
test('skip secrets, large files and dependencies',async()=>{
 let reads=0
 const p=await collect(['.env','node_modules/vue/main.js','.git/secret.js','huge.js','src/a.ts'].map(path=>({path,size:path==='huge.js'?900000:5,read:()=>{reads++;return 'hello'}})))
 assert.equal(reads,1);assert.ok(p.partial)
})
test('empty input rejected',()=>assert.throws(()=>analyze(' ',demo)))
test('ready-to-use HTML built with latest engine',()=>{
 const html=readFileSync('PromptDoctor.html','utf8')
 assert.ok(html.includes(readFileSync('engine.js','utf8').replace(/^export /gm,'')))
 new Function(html.split('<script>')[1].split('</script>')[0])
})
function simulate(prompt){
 const result=spawnSync(process.execPath,['cli.js','--hook'],{input:JSON.stringify({hook_event_name:'UserPromptSubmit',prompt,cwd:process.cwd()}),encoding:'utf8'})
 assert.equal(result.status,0)
 return JSON.parse(result.stdout||'{}')
}
test('hook blocks conflict',()=>assert.equal(simulate('Usa Vue. Non usare Vue.').decision,'block'))
test('hook allows clean request',()=>assert.deepEqual(simulate('Describe the exported functions in engine.js'),{}))
test('hook only warns on missing file',()=>assert.ok(simulate('Correggi src/missing.tsx').systemMessage))
test('hook skips slash commands',()=>assert.deepEqual(simulate('/help'),{}))
