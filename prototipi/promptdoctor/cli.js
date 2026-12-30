#!/usr/bin/env node
import {readdir,readFile,stat} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {skip,collect,analyze,demo} from './engine.js'

async function* walk(root, prefix=''){
 for(const item of await readdir(join(root,prefix),{withFileTypes:true})){
   if(skip.test(item.name)||item.isSymbolicLink()) continue
   const path=prefix+item.name, full=join(root,path)
   if(item.isDirectory()) yield* walk(root,path+'/')
   else if(item.isFile()) yield {path,size:(await stat(full)).size,read:()=>readFile(full,'utf8')}
 }
}
async function stdin(){
 let data=''
 process.stdin.setEncoding('utf8')
 for await(const part of process.stdin){ data+=part; if(data.length>1000000) throw Error('Input troppo lungo.') }
 return data
}
const args=process.argv.slice(2)
const hook=args.includes('--hook')
function option(flag){
 const i=args.indexOf(flag)
 if(i<0)return
 if(!args[i+1]||args[i+1].startsWith('--')) throw Error('Valore mancante per '+flag)
 return args[i+1]
}
async function main(){
 if(args.includes('--help')||(!args.length&&process.stdin.isTTY)){
   console.log('node cli.js [--project DIR] [--prompt "testo" | --file PATH | --demo] [--json | --draft]\nSenza testo legge stdin. --config stampa la configurazione per Claude Code.')
   return
 }
 if(args.includes('--config')){
   const path=fileURLToPath(import.meta.url).replaceAll('\\','/')
   if(/["$%\x60!\n\r]/.test(path))throw Error('Sposta il programma in una cartella con un percorso semplice.')
   const command='node "'+path+'" --hook'
   console.log(JSON.stringify({hooks:{UserPromptSubmit:[{hooks:[{type:'command',command,timeout:15}]}]}},null,2))
   return
 }
 const event=hook?JSON.parse(await stdin()):null
 if(hook && (event.hook_event_name!=='UserPromptSubmit'||!event.prompt?.trim()||event.prompt.startsWith('/')))return
 const sample=args.includes('--demo')
 const input=event?.prompt??option('--prompt')??(sample?demo.prompt:option('--file')?await readFile(option('--file'),'utf8'):await stdin())
 const root=resolve(event?.cwd||option('--project')||'.')
 const r=analyze(input,sample?demo:await collect(walk(root)))
 if(hook){
   const stops=r.issues.filter(i=>i.level==='stop')
   if(stops.length) console.log(JSON.stringify({decision:'block',reason:'PromptDoctor — '+stops.map(i=>i.title+' · '+i.detail).join('; ')+'. Chiarisci la scelta e invia di nuovo.'}))
   else if(r.issues.length) console.log(JSON.stringify({systemMessage:'PromptDoctor — '+[...new Set(r.issues.map(i=>i.title))].join(' · ')}))
 }else if(args.includes('--json'))console.log(JSON.stringify(r,null,2))
 else if(args.includes('--draft'))console.log(r.improved)
 else {
   console.log('PromptDoctor • '+r.files+' file • '+(r.stack.join(', ')||'stack non rilevato')+(r.partial?' • analisi parziale':''))
   for(const issue of r.issues)console.log('\n['+issue.id+'] '+issue.title+' — '+issue.detail+'\n'+issue.action)
   console.log('\nBOZZA DA RIVEDERE · ~'+r.tokens+' → ~'+r.draftTokens+' token\n\n'+r.improved)
 }
}
main().catch(e=>{
 if(hook)console.log(JSON.stringify({systemMessage:'PromptDoctor non ha completato il controllo.'}))
 else {console.error(e.message);process.exitCode=1}
})
