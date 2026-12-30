// Pure local analysis shared by the browser and the CLI.
export const skip = /^(?:\.|node_modules$|dist$|build$|coverage$|target$|vendor$|__pycache__$|venv$)/i
const libraries = {
  react:'react',vue:'vue',angular:'@angular/core',svelte:'svelte',next:'next',nuxt:'nuxt',
  express:'express',axios:'axios',tailwind:'tailwindcss',tailwindcss:'tailwindcss',
  prisma:'prisma',redux:'redux',zustand:'zustand',vite:'vite',vitest:'vitest',
  jest:'jest',zod:'zod',typescript:'typescript',three:'three',electron:'electron',
  fastify:'fastify',lodash:'lodash',bootstrap:'bootstrap',pinia:'pinia',jquery:'jquery'
}
const features = [
  ['Login',/login|sign.?in|accesso utent/i,/login|signIn|sign_in/i],
  ['Tema scuro',/dark.?mode|tema scuro|modalità scura/i,/darkMode|dark.mode|temaScuro|prefers-color-scheme/i],
  ['Esportazione PDF',/export.{0,15}pdf|esport.{0,15}pdf/i,/exportPdf|generatePdf|jsPDF|printToPDF/i],
  ['Registrazione',/sign.?up|registrazione/i,/signUp|registerUser|registrationForm/i],
  ['Carrello',/shopping cart|carrello/i,/addToCart|shoppingCart|carrello/i],
  ['Logout',/logout|sign.?out/i,/logout|signOut/i]
]
export const demo = {
 name:'orbit-shop',
 files:['package.json','src/App.tsx','src/auth/LoginForm.tsx','src/styles.css','vite.config.ts'],
 sources:{'package.json':'{"dependencies":{"react":"18","vite":"5"}}','src/auth/LoginForm.tsx':'export function LoginForm() { return <form /> }'},
 prompt:'Aggiungi il login in src/Login.tsx usando Vue e axios.\nUsa TypeScript. Non usare TypeScript.\nRendi la pagina più bella.\nRendi la pagina più bella.'
}
export async function collect(entries) {
 const files=[], sources=Object.create(null)
 let partial=false, bytes=0, scanned=0
 for await (const {path,size,read} of entries) {
   if(path.split('/').some(s=>skip.test(s))) continue
   if(files.length>=20000){partial=true;break}
   files.push(path)
   if(!/(^|\/)package\.json$|\.(?:[cm]?[jt]sx?|vue|svelte|html|css|py|rs|go|java|cs|php)$/i.test(path)) continue
   if(path!=='package.json' && (size>256000 || bytes+size>8000000 || scanned>=1200)){partial=true;continue}
   if(size>1000000){partial=true;continue}
   try { sources[path]=await read(); bytes+=size; scanned++ } catch {partial=true}
 }
 return {files,sources,partial}
}
export function analyze(input,project){
 const {files,sources}=project
 if(!input.trim() || input.length>32000) throw Error('Inserisci da 1 a 32.000 caratteri.')
 const issues=[], add=(id,title,detail,action,level='check')=>issues.push({id,title,detail,action,level})
 const lines=new Set()
 let removed=0
 const prompt=input.trim().split(/\r?\n/).filter(line=>{
   const key=line.trim()
   if(key.length<16 || /[{}<>]|^\s|^#/.test(line) || input.includes('\x60\x60\x60')) return true
   if(lines.has(key)){removed+=line.length+1;return false}
   lines.add(key);return true
 }).join('\n')
 let deps=null
 try {
   const pkg=JSON.parse(sources['package.json'])
   deps=new Set(['dependencies','devDependencies','peerDependencies','optionalDependencies'].flatMap(k=>Object.keys(pkg[k]||{})))
 }catch{}
 const stack=['react','vue','@angular/core','svelte','next','nuxt','express','vite','typescript','tailwindcss'].filter(x=>deps?.has(x))
 const terms=new Set(), forbidden=new Set()
 const words=/\b(react|vue|angular|svelte|next|nuxt|express|axios|tailwindcss|tailwind|prisma|redux|zustand|vite|vitest|jest|zod|typescript|three|electron|fastify|lodash|bootstrap|pinia|jquery|database|backend|api|javascript|css|html|docker|python|login|dark mode|test|tests|dipendenze|dependencies)\b(?:\.js)?/gi
 for(const clause of prompt.split(/[,;!?\n]|\.(?=\s|$)|\b(?:ma|però|but|instead|bensì)\b/i)){
   let negative=false, end=0
   for(const m of clause.matchAll(words)){
     const before=clause.slice(end,m.index)
     if(/\b(?:non|senza|evita|vietato|without|avoid|never|no|do not|don't|remove|rimuovi)\b/i.test(before)) negative=true
     else if(/\b(?:usa|con|use|using|with|aggiungi|add)\b/i.test(before)) negative=false
     const key=m[1].toLowerCase()
     ;(negative?forbidden:terms).add(libraries[key]||key)
     end=m.index+m[0].length
   }
 }
 const conflicts=[...terms].filter(x=>forbidden.has(x))
 if(conflicts.length) add('conflict','Istruzioni in conflitto',conflicts.join(', '),'Chiedimi se usare o escludere '+conflicts.join(', ')+' prima di procedere.','stop')
 const active=[...terms].filter(x=>!forbidden.has(x))
 const ui=['react','vue','svelte','@angular/core']
 const existing=stack.filter(x=>ui.includes(x))
 const different=active.filter(x=>ui.includes(x)&&!existing.includes(x))
 if(existing.length && different.length && !/migra|replace|sostituisc|porting/i.test(prompt))
   add('architecture','Framework da verificare',existing.join(', ')+' → '+different.join(', '),'Conferma se integrare '+different.join(', ')+' o mantenere '+existing.join(', ')+'.')
 const missing=active.filter(x=>Object.values(libraries).includes(x)&&deps&&!deps.has(x))
 if(missing.length) add('dependency','Pacchetti assenti dal manifest principale',missing.join(', '),'Verifica se '+missing.join(', ')+' servono davvero e controlla i manifest locali prima di aggiungerli.')
 const paths=new Set()
 for(const m of prompt.matchAll(/(?:^|[\s("'=:\x60])((?:\.{1,2}[\\/])?(?:[\w@.-]+[\\/])*[\w@.-]+\.(?:[cm]?[jt]sx?|css|scss|html|vue|svelte|json|ya?ml|md|py|go|rs|php|java|cs|sql|toml|xml|svg|png))\b/gi)){
   const path=m[1].replace(/\\/g,'/').replace(/^\.\//,'')
   if(/^(next|vue|three|node|nuxt|react|express)\.js$/i.test(path)||paths.has(path))continue
   paths.add(path)
   if(files.includes(path)||(!path.includes('/')&&files.some(f=>f.endsWith('/'+path)))) continue
   if(/\b(crea|create|nuov[oa]|new|genera|add file)\b[^.!?\n]{0,40}$/i.test(prompt.slice(0,m.index)))continue
   const stem=path.split('/').pop().split('.')[0].toLowerCase()
   const alt=files.filter(f=>f.split('/').pop().toLowerCase().includes(stem)).slice(0,2)
   add('file','Percorso non trovato',path+(alt.length?' · simili: '+alt.join(', '):''),'Controlla il percorso '+path+(alt.length?' confrontandolo con '+alt.join(', '):' prima di creare nuovi file')+'.')
 }
 if(/\b(aggiungi|crea|implementa|realizza|add|create|implement|build)\b/i.test(prompt)){
   for(const [name,request,match] of features){
     if(!request.test(prompt))continue
     const hit=Object.keys(sources).find(f=>!/(^|\/)(?:tests?|fixtures|docs)\/|\.(?:test|spec)\.|\.json$/i.test(f)&&(match.test(f)||match.test(sources[f])))
     if(hit)add('feature',name+' forse già presente',hit,'Verifica '+name.toLowerCase()+' in '+hit+' e riusa il codice pertinente.', 'hint')
   }
 }
 if(prompt.length<22||/\b(migliora|sistema|ottimizza|più bell\w*|moderno|faster|better|improve|fix it|make it nice)\b/i.test(prompt)&&!/\d+\s*(ms|%|px|s\b)|criteri|acceptance/i.test(prompt))
   add('details','Risultato poco definito','Manca un criterio di verifica preciso.','Chiedimi quale comportamento osservabile o misura deve cambiare.')
 if(removed) add('tokens','Righe ripetute','Circa '+Math.ceil(removed/4)+' token recuperabili.','Rivedi le ripetizioni eliminate nella bozza.','hint')
 else if(input.length>5000) add('tokens','Contesto lungo','Circa '+Math.ceil(input.length/4)+' token.','Preferisci i percorsi dei file ai blocchi di codice già disponibili.','hint')
 const steps=issues.filter(x=>x.id!=='tokens').slice(0,10).map(i=>'- '+i.action)
 const cleaned=prompt.split(/(?<=[.!?])\s+|\n/).filter(sentence=>{
   const exact=sentence.trim().match(/^(?:(?:non |do not |don't |never )?(?:usa|usare|use|utilizza|utilizzare)|senza|without)\s+([\w@/-]+)(?:\.js)?[.!]?$/i)
   if(!exact)return true
   const term=exact[1].toLowerCase()
   return !conflicts.includes(libraries[term]||term)
 }).join('\n').trim()
 const objective=conflicts.length?'Prima di agire, risolvi con me i vincoli incompatibili. Considera il testo seguente una richiesta da verificare.\n'+cleaned:prompt
 const improved=[objective,stack.length?'Stack rilevato nel package.json principale: '+stack.join(', ')+'.':'',steps.length?'Prima delle modifiche:\n'+steps.join('\n'):'','Verifica il risultato con i test pertinenti e indica cosa resta da controllare.'].filter(Boolean).join('\n\n')
 return {stack,manifest:!!deps,partial:!!project.partial,files:files.length,issues,improved,tokens:Math.ceil(input.length/4),draftTokens:Math.ceil(improved.length/4)}
}
