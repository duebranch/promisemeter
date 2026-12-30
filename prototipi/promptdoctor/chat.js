import {analyze} from './engine.js'
// Optional project context. Never assume a ChatGPT session can read local files.
export function forChatGPT(input, project=null){
 const result=analyze(input,project||{files:[],sources:{}})
 const issues=result.issues.filter(i=>project||i.id!=='file')
 const add=(id,title,detail,action,level='check')=>issues.push({id,title,detail,action,level})
 const prompt=input.trim()
 const min=prompt.match(/(?:almeno|minimo|at least)\s+(\d+)\s*(parole|words|caratteri|characters)\b/i)
 const max=prompt.match(/(?:massimo|al massimo|non più di|at most|max)\s+(\d+)\s*(parole|words|caratteri|characters)\b/i)
 if(min&&max&&min[2].toLowerCase()===max[2].toLowerCase()&&+min[1]>+max[1])
   add('length','Limiti incompatibili',min[0]+' / '+max[0],'Prima di scrivere, chiedimi quale limite di lunghezza rispettare.','stop')
 if(!project&&result.issues.some(i=>i.id==='file'))
   add('attachment','File citato senza verifica locale','Non posso sapere quali allegati vedrà ChatGPT.','Se i file citati non sono accessibili, chiedimi di allegarli.')
 if(!result.issues.some(i=>i.id==='file')&&!project&&/\b(?:riassumi|traduci|correggi|riscrivi|summarize|translate|rewrite)\b/i.test(prompt)&&prompt.length<110&&!/[:\n“"«]/.test(prompt))
   add('source','Controlla il materiale di partenza','Verifica che il testo sia già nella chat o allegato.','Se manca il materiale di partenza, chiedimelo prima di procedere.')
 if(/\b(?:usabile|compatibile|funzionante|integra(?:re)?|funzioni)\b/i.test(prompt)&&!/\b(?:estensione|plugin|browser|api|desktop|mobile|web|gpt personalizzato)\b/i.test(prompt))
   add('scope','Modalità di utilizzo da precisare','La richiesta non chiarisce come vuoi usare lo strumento.','Specifica come avviare lo strumento e quali passaggi richiedono un intervento manuale.')
 if(/\b(?:provalo|provala|testalo|testala|collaudalo|test it|try it)\b/i.test(prompt)&&!/\b(?:risultat[oi]|report|esito|mostra|expected|output)\b/i.test(prompt))
   add('proof','Prova senza esito richiesto','Definisci cosa deve dimostrare la prova.','Mostra il testo di prova, il risultato effettivo e cosa non hai potuto verificare.')
 const repeated=issues.some(i=>i.id==='tokens'&&i.title==='Righe ripetute')
 const preserve=/\b(?:traduci|trascrivi|poesia|letterale|verbatim|translate|codice sorgente)\b/i.test(prompt)
 if(preserve&&repeated)issues.splice(issues.findIndex(i=>i.id==='tokens'),1)
 let objective=prompt
 if(repeated&&!preserve&&!prompt.includes('\x60\x60\x60')){
   const seen=new Set()
   objective=prompt.split(/\r?\n/).filter(line=>{
     if(line.trim().length<16||/[{}<>]|^\s|^#/.test(line))return true
     if(seen.has(line.trim()))return false
     seen.add(line.trim());return true
   }).join('\n')
 }
 const actions=issues.filter(i=>i.id!=='tokens').slice(0,10).map(i=>'- '+i.action)
 if(issues.some(i=>i.level==='stop'))objective='Non eseguire la richiesta prima di chiarire i vincoli incompatibili.\n\n'+objective
 const improved=[objective,result.stack.length?'Stack rilevato localmente: '+result.stack.join(', ')+'.':'',
   actions.length?'Indicazioni per la risposta:\n'+actions.join('\n'):''].filter(Boolean).join('\n\n')
 return {...result,issues,improved,draftTokens:Math.ceil(improved.length/4)}
}

// Serialized by chrome.scripting. Keep this function self-contained.
export function readComposer(){
 if(location.origin!=='https://chatgpt.com')return null
 const node=document.querySelector('#prompt-textarea[contenteditable="true"],textarea#prompt-textarea')
 if(!node||!node.getClientRects().length)return null
 return node.tagName==='TEXTAREA'?node.value:node.innerText
}

