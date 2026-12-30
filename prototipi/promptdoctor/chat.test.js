import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {forChatGPT,readComposer} from './chat.js'
import {demo} from './engine.js'
const sample='Rendi il calendario compatibile con il gestionale e provalo.'
test('request for integration and self-test',()=>assert.deepEqual(forChatGPT(sample).issues.map(i=>i.id),['scope','proof']))
test('no local folder assumed',()=>assert.deepEqual(forChatGPT('Correggi src/App.tsx e mostra tutte le modifiche').issues.map(i=>i.id),['attachment']))
test('all seven project checks',()=>assert.equal(forChatGPT(demo.prompt,demo).issues.length,7))
test('conflicting limits',()=>assert.equal(forChatGPT('Scrivi almeno 200 parole e al massimo 80 parole').issues[0].level,'stop'))
test('no extra coding instructions',()=>{const p='Spiega la fotosintesi in 80 parole per la scuola media.';assert.equal(forChatGPT(p).improved,p)})
test('preserve repeated source lines',()=>{const p='Traduci:\nThis is the same sentence.\nThis is the same sentence.';assert.equal(forChatGPT(p).improved,p)})
function read(origin,node){return runInNewContext('('+readComposer.toString()+')()', {location:{origin},document:{querySelector:()=>node}})}
test('wrong site',()=>assert.equal(read('https://chatgpt.com.example.org',{}),null))
test('no draft',()=>assert.equal(read('https://chatgpt.com',null),null))
test('contenteditable',()=>assert.equal(read('https://chatgpt.com',{tagName:'DIV',innerText:sample,getClientRects:()=>[1]}),sample))
test('textarea',()=>assert.equal(read('https://chatgpt.com',{tagName:'TEXTAREA',value:sample,getClientRects:()=>[1]}),sample))
