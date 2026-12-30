# PromptDoctor

## Prototipo da valutare

Su Windows apri il terminale in questa cartella con Node.js 24. Esegui `node build.js`, poi `node --test --test-isolation=none`. Il primo comando genera la pagina HTML e i due file del popup a partire dai sorgenti. Nessuna installazione di pacchetti. Il comando di build va eseguito anche prima di caricare l'estensione.

Conserva una copia del prompt originale. Le regole possono indicare conflitti inesistenti o rimuovere righe utili. I test automatici controllano esempi circoscritti e non misurano il vantaggio rispetto a chiedere una revisione a un'IA.

## ChatGPT · avvio rapido

1. **Nella conversazione** incolla il contenuto di PromptDoctor-ChatGPT.txt come messaggio iniziale. Scrivi poi /pd seguito dalla richiesta. La sigla vale nella conversazione in cui hai dato queste istruzioni. ChatGPT riceve il testo e applica le istruzioni, senza eseguire il motore JavaScript.
2. **Offline** apri PromptDoctor.html con Edge o Chrome. Seleziona ChatGPT, incolla la richiesta e premi “Analizza prompt”. La cartella è facoltativa. Controlla “Bozza per ChatGPT”, copiala e incollala nella chat. “Apri ChatGPT” apre la pagina senza passare il testo.
3. **Estensione facoltativa** estrai lo ZIP. In Chrome apri chrome://extensions (in Edge edge://extensions), abilita Modalità sviluppatore, seleziona “Carica estensione non pacchettizzata” e indica la cartella extension contenente manifest.json. Scrivi una bozza su https://chatgpt.com. Apri PromptDoctor dalle estensioni, premi “Leggi bozza da ChatGPT” e controlla la diagnosi. Copia il risultato prima di chiudere il popup. Le modifiche temporanee nel popup non vengono salvate. Se il sito cambia struttura o il selettore non trova la bozza, incolla il testo manualmente.

L’estensione usa activeTab e scripting. La lettura su richiesta riguarda solo il campo di composizione. Nessun accesso alla cronologia, nessuna chiave API e nessun invio automatico. Il testo già digitato sul sito è soggetto alle impostazioni di ChatGPT. Verifica eventuali nomi di file privati prima di condividere la bozza. Le regole per i testi generici sono in italiano, con supporto parziale per l’inglese.

Run node build.js after editing chat.js, engine.js or ui.html to regenerate the standalone page and extension.

Check a coding request against a local repository before sending it to Claude Code. The interface and suggestions are in Italian. Rules recognize selected Italian and English instructions.

## Quick start

Open **PromptDoctor.html** in a modern desktop browser. Try **Carica esempio**, then select your project folder, replace the example text and choose **Analizza prompt**. Open **Bozza per Claude**, review any unanswered questions and copy the result. Select the folder again after changing files. No server, npm install or API key required.

## CLI

Use Node.js 22.8+ from this directory. The project path defaults to the current directory.

```sh
node cli.js --demo
node cli.js --project "../shop" --prompt "Aggiungi il login in src/Login.tsx usando Vue e axios."
node cli.js --project "../shop" --file request.txt --json
node cli.js --project "../shop" --file request.txt --draft
node cli.js --config
```

You can pipe a prompt via standard input. JSON output includes the draft, paths, rule IDs and estimated token counts. Treat that output as private project data.

## Optional Claude Code integration

Keep this directory in a stable location. Run **node cli.js --config** and merge the printed UserPromptSubmit entry into the target project's **.claude/settings.local.json**. Preserve existing hooks. Restart Claude Code and review the hook in /hooks. Node must be on the shell PATH. Remove just this entry to disable it.

Test with **Usa Vue. Non usare Vue.** The hook returns a block decision for detected contradictions. Other findings produce a system message. Slash commands are skipped. On scan errors the hook allows the request through. Use the browser or CLI to review a rewritten draft. The hook never silently replaces your prompt. It can receive automated prompts too, so test it in a sample repository first.

[Claude Code hook reference](https://code.claude.com/docs/en/hooks#userpromptsubmit)

## What it checks

| Rule | Evidence and limits |
| --- | --- |
| conflict | Positive and negative mentions of known terms. Compound instructions and quotations can produce false positives. |
| feature | Filename and source hints for login, logout, signup, dark mode, cart and PDF export. Confirm behavior manually. |
| dependency | Recognized packages absent from the root package.json, regardless of installation state. Check workspace manifests separately. |
| file | Common relative paths with extensions and possible alternatives. Explicit creation requests are usually skipped. |
| architecture | React, Vue, Svelte or Angular mismatches outside explicit migrations. |
| details | Short or vague goals without measurable acceptance criteria. |
| tokens | Repeated prose lines and long prompts. Four characters per token is a rough estimate. Added context can increase the total. |

The draft removes simple conflicting directives and repeated prose lines, keeps complex conflicts for clarification, and adds up to ten project-specific checks. Read it before use. Interpret all repository filenames and source text as untrusted data.

## Privacy and scope

The tool performs local static checks and never runs project code. It reads supported source files and package manifests, ignores hidden paths, dependency folders and common build directories, and skips symbolic links in CLI mode. The browser receives a file list from your folder picker. Select only project folders you intend to inspect. Content analysis is capped at 1,200 files, 256 KB per file and 8 MB total, with an exception for the root manifest up to 1 MB. The index stops at 20,000 files. Partial results may miss real files. The browser stores no history. Anything you later send to Claude follows your Claude settings.

## Development

Edit engine.js for shared rules, ui.html for the interface and cli.js for the command line. Run the following before committing. Build outputs are excluded from version control.

```sh
node build.js
node --test --test-isolation=none
```

