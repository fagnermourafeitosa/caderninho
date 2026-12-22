// Home smoke (spec 023): previous days on the sheet, cards pasted in the text, and the page of saved cards.
// Real keys, the real clipboard and a replaced page fetch: nothing reaches the network.
const { clipboard, ClipboardItem, nativeImage } = require('electron');
const { createDailyDraftUseCases } = require('../../src/main/daily-draft/compose.cjs');
const DAY = 24 * 60 * 60 * 1000;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function runHomeSavedSmoke({ win, store, media, setObservedDay }) {
  const js = code => win.webContents.executeJavaScript(`(async()=>{${code}})()`).catch(error => { throw new Error('Guardados: ' + (error?.message || JSON.stringify(error)) + ' em ' + code.slice(0, 160)); });
  const check = (condition, label, detail) => { if (!condition) throw new Error(label + ': ' + JSON.stringify(detail ?? null)); };
  // Waits for the condition instead of a fixed time.
  const until = async (code, label) => { for (let n = 0; n < 60; n++) { if (await js(`return Boolean(${code})`)) return; await wait(50); } throw new Error(label + ': ' + JSON.stringify(await js("return {page:document.querySelector('#page-content').innerText.slice(0,600),toast:$('#toast').textContent}"))); };
  const settled = () => until('!homeDraftPending()&&!pending&&!queuedNoteMutations', 'Salvamento terminado');
  const home = async () => { await js("await action('view:select',{view:'home'});view='home';render();"); await settled(); };
  const note = id => store.snapshot().notes.find(item => item.id === id);
  const editor = day => `document.querySelector('.home-written[data-day="${day}"] .task-editor')`;
  const caret = (day, line, offset = 'end') => js(`const lines=${editor(day)}.querySelectorAll('.writing-line'),span=editableText(lines[${line}<0?lines.length+${line}:${line}]);putCaret(span,${offset === 'end' ? 'span.textContent.length' : offset});`);
  const type = text => win.webContents.insertText(text);
  const key = keyCode => { win.webContents.sendInputEvent({ type: 'keyDown', keyCode }); if (keyCode === 'Return') win.webContents.sendInputEvent({ type: 'char', keyCode }); win.webContents.sendInputEvent({ type: 'keyUp', keyCode }); };
  const book = await js("await action('notebook:create',{name:'Guardados de teste',color:state.notebookColors[3]});await action('view:select',{view:'home'});view='home';render();return state.activeNotebook;");
  const other = store.snapshot().notebooks.find(item => item.id !== book).id;
  const today = store.dayKey(), dayBefore = back => { const now = store.now; store.now = () => now() - back * DAY; try { return store.dayKey(); } finally { store.now = now; } };
  const writeDay = (back, body, title = '') => {
    const now = store.now; store.now = () => now() - back * DAY;
    try { const { noteId } = createDailyDraftUseCases({ store }).startDailyDraft({ notebookId: book }); store.dispatch('note:update', { id: noteId, body, title }); return noteId; } finally { store.now = now; }
  };
  const context = { win, store, media, setObservedDay, js, check, until, settled, home, note, editor, caret, type, key, book, other, today, dayBefore, writeDay, clipboard, nativeImage };
  await previousDays(context);
  await failedSave(context);
  await require('./home-newer-text.cjs').runNewerTextSmoke(context);
  await withClipboard(async () => { await pasteCards(context); await pasteWithoutFocus(context); await pasteKept(context); });
  await writingAroundCards(context);
  await addresses(context);
  await collection(context);
  await dayTurn(context);
  console.log('HOME_SAVED_SMOKE_OK');
}

async function previousDays({ js, check, until, settled, home, note, editor, caret, type, book, today, dayBefore, writeDay }) {
  const ids = [];
  for (let back = 10; back >= 1; back--) ids[back] = writeDay(back, back === 2 ? Array.from({ length: 40 }, (_, n) => 'Linha ' + n).join('\n') : `Texto de ${back} dias atrás`, back === 3 ? 'Reunião' : '');
  await home();
  const days = () => js("return [...document.querySelectorAll('.home-written')].map(item=>({day:item.dataset.day,heading:item.querySelector('h2').textContent,text:item.querySelector('.task-editor').textContent}))");
  let shown = await days();
  check(shown.map(item => item.day).join() === [today, dayBefore(1), dayBefore(2), dayBefore(3)].join(), 'Hoje e os três últimos dias', shown);
  check(shown[0].heading === 'Nota do dia' && shown[1].heading === 'Ontem' && shown[1].text === 'Texto de 1 dias atrás' && /^[A-Z].+, \d+ de .+ · Reunião$/.test(shown[3].heading), 'Títulos dos dias', shown.map(item => item.heading));
  const older = "document.querySelector('[data-home-older]')";
  await js(`${older}.click()`); check((await days()).length === 9 && await js(`return Boolean(${older})`), 'Mais cinco dias', await days());
  await js(`${older}.click()`); check((await days()).length === 11 && !await js(`return Boolean(${older})`), 'Todos os dias', await days());
  await home();
  // A long day is cut, and opens with its button or when its text gets the focus.
  const long = `document.querySelector('.home-written[data-day="${dayBefore(2)}"]')`, body = `${long}.querySelector('.home-day-body')`;
  await until(`${long}.querySelector('[data-home-all]:not([hidden])')`, 'Dia longo cortado');
  check(await js(`return ${body}.getBoundingClientRect().height`) === 320 && !await js(`return Boolean(document.querySelector('.home-written[data-day="${dayBefore(1)}"] [data-home-all]:not([hidden])'))`), 'Só o dia longo é cortado');
  await js(`${long}.querySelector('[data-home-all]').click()`);
  check(await js(`return ${body}.getBoundingClientRect().height>600&&!${long}.querySelector('[data-home-all]:not([hidden])')`), 'Mostrar tudo');
  await home(); await until(`${long}.querySelector('[data-home-all]:not([hidden])')`, 'Cortado de novo'); await caret(dayBefore(2), 0);
  check(await js(`return ${body}.getBoundingClientRect().height>600`), 'Escrever abre o dia');
  // Typing in yesterday's text saves to yesterday's note; today's stays blank and the days keep their places.
  await home(); await caret(dayBefore(1), 0); type(' e mais uma ideia'); await settled();
  check(note(ids[1]).body === 'Texto de 1 dias atrás e mais uma ideia' && !await js('return state.dailyDraft.noteId'), 'Edição de ontem', note(ids[1]).body);
  check((await days()).map(item => item.day).join() === shown.map(item => item.day).join(), 'Ontem continua no lugar', await days());
  // Two days typed and a notebook tab clicked before the autosave.
  await caret(dayBefore(1), 0); type('!'); await caret(today, 0); type('Texto de hoje');
  await js("document.querySelector('[data-book-tab]:not(.selected)').click()"); await until(`state.activeNotebook!==${JSON.stringify(book)}`, 'Outro caderno');
  await settled();
  const daily = await js("return (await window.notebook.state()).notes.find(item=>item.body==='Texto de hoje')?.id");
  check(note(ids[1]).body.endsWith('ideia!') && daily, 'Os dois textos são salvos', note(ids[1]).body);
  await js("[...document.querySelectorAll('[data-book-tab]')].find(tab=>tab.title==='Guardados de teste').click()"); await until(`${editor(today)}?.textContent==='Texto de hoje'`, 'Volta ao caderno');
  // The link of a previous day saves the pending edit and opens its note.
  await caret(dayBefore(3), 0); type(' pelo link'); await js(`document.querySelector('.home-written[data-day="${dayBefore(3)}"] [data-home-draft-open]').click()`);
  await until(`view==='notes'&&currentNote()?.id===${JSON.stringify(ids[3])}`, 'Ir para nota de um dia anterior'); await settled();
  check(note(ids[3]).body.endsWith('pelo link'), 'Edição salva antes de abrir', note(ids[3]).body);
  await home();
}

// A save that fails keeps the text on the page and in memory, and a notebook tab does not discard it.
async function failedSave({ store, js, check, until, settled, home, note, editor, caret, type, book, today }) {
  await home();
  const id = await js('return state.dailyDraft.noteId'), dispatch = store.dispatch;
  store.dispatch = function (name, input) { if (name === 'note:update') throw new Error('Disco cheio.'); return dispatch.call(this, name, input); };
  try {
    await caret(today, 0); type(' sem espaço'); await until("$('#toast').textContent.includes('Disco cheio')", 'Aviso da falha');
    await js("document.querySelector('[data-book-tab]:not(.selected)').click()"); await wait(400);
    check(await js('return state.activeNotebook') === book && await js(`return ${editor(today)}.textContent`) === 'Texto de hoje sem espaço', 'A aba espera o texto ser salvo');
    await js('render()'); check(await js(`return ${editor(today)}.textContent`) === 'Texto de hoje sem espaço', 'Redesenhar a página mantém o texto pendente', await js(`return ${editor(today)}.textContent`));
  } finally { store.dispatch = dispatch; }
  await js('await flushHomeDraft()'); await settled();
  check(note(id).body === 'Texto de hoje sem espaço', 'A próxima tentativa salva', note(id).body);
}

// The user's clipboard comes back at the end.
async function withClipboard(work) {
  const kept = [];
  for (const item of await clipboard.read()) kept.push(Object.fromEntries(await Promise.all(item.types.map(async type => [type, await item.getType(type)]))));
  try { await work(); }
  finally {
    if (!kept.length) clipboard.clear();
    else await clipboard.write(kept.map(item => new ClipboardItem(item))).catch(async () => clipboard.writeText(await kept[0]['text/plain']?.text() || ''));
  }
}
// Pastes with the real command and waits for the page to receive it.
async function pasteNow(win) {
  const count = () => win.webContents.executeJavaScript("window.pasteCount ??= (document.addEventListener('paste', () => { window.pasteCount++; }, true), 0)"), before = await count();
  win.webContents.paste();
  for (let n = 0; n < 60 && await count() === before; n++) await wait(20);
  if (await count() === before) throw new Error('O comando Colar não chegou à página');
}
const paste = async (win, text) => { await clipboard.writeText(text); await pasteNow(win); };
const cardsOf = day => `[...document.querySelectorAll('.home-written[data-day="${day}"] .paper-cut')]`;
const image = nativeImage.createFromBitmap(Buffer.alloc(320 * 180 * 4, 200), { width: 320, height: 180 }).toPNG();

// A link pasted in a blank daily note creates the note and the card, and inserts no text.
async function pasteCards({ win, store, media, js, check, until, settled, home, note, editor, caret, type, today, dayBefore }) {
  const fetch = media.fetch; let answer; const waiting = new Promise(resolve => { answer = resolve; });
  media.fetch = async url => {
    if (url.endsWith('/offline')) throw new Error('Sem rede.');
    if (url.endsWith('.png')) return { bytes: image, type: 'image/png', url };
    await waiting; return { bytes: Buffer.from('<meta property="og:title" content="Vídeo de marcenaria"><meta property="og:image" content="https://example.test/capa.png">'), type: 'text/html', url };
  };
  try {
    const daily = await js('return state.dailyDraft.noteId'); store.dispatch('note:trash', { id: daily });
    await js('state=await window.notebook.state();render();'); await settled();
    check(!await js('return state.dailyDraft.noteId'), 'Nota do dia em branco');
    await caret(today, 0); await paste(win, 'https://example.test/video');
    await until(`${cardsOf(today)}.length===1`, 'Cartão no texto');
    check(await js(`return ${cardsOf(today)}[0].textContent.includes('Buscando metatags…')&&${editor(today)}.textContent.includes('example.test')&&[...${editor(today)}.querySelectorAll('.writing-line')].map(readWritingLine).join('')===''`), 'Aparece antes da resposta e sem texto');
    type('Ver no sábado'); answer();
    await until(`${cardsOf(today)}[0].textContent.includes('Vídeo de marcenaria')&&${cardsOf(today)}[0].querySelector('img')`, 'Prévia com imagem'); await settled();
    const id = await js('return state.dailyDraft.noteId');
    check(id && note(id).body === 'Ver no sábado' && note(id).cuts.length === 1 && await js(`return ${editor(today)}.contains(document.activeElement)`), 'O cursor continua no texto', note(id));
    check(await js("return !document.querySelector('[data-home-view=\"saved\"]').hidden"), 'Ver todos os guardados aparece');
    await paste(win, 'https://example.test/offline'); await until(`${cardsOf(today)}.some(card=>card.textContent.includes('Sem prévia'))`, 'Cartão sem prévia'); await settled();
    await caret(today, 0); await paste(win, ' veja https://example.test/texto depois'); await settled();
    check(note(id).cuts.length === 2 && note(id).body.includes('veja https://example.test/texto depois'), 'Texto com endereço continua texto', note(id).body);
    // A previous day gets its own card, at the paragraph with the cursor.
    await caret(dayBefore(1), 0); await paste(win, 'https://example.test/video'); await until(`${cardsOf(dayBefore(1))}.length===1`, 'Cartão no dia anterior'); await settled();
    check(note(id).cuts.length === 2, 'Só o dia anterior muda');
    // Files: a pasted image, a dropped PDF and a refused file.
    await clipboard.write([new ClipboardItem({ 'image/png': new Blob([image], { type: 'image/png' }) })]); await caret(today, 0); await pasteNow(win);
    await until(`${cardsOf(today)}.length===3`, 'Imagem colada'); await settled();
    const pdf = await win.webContents.printToPDF({});
    const drop = (bytes, name, type) => js(`const data=new DataTransfer();data.items.add(new File([new Uint8Array(${JSON.stringify([...bytes])})],${JSON.stringify(name)},{type:${JSON.stringify(type)}}));${editor(today)}.querySelector('.writing-line').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:data}));`);
    await drop(pdf, 'orçamento.pdf', 'application/pdf'); await until(`${cardsOf(today)}.some(card=>card.textContent.includes('Abrir PDF'))`, 'PDF solto'); await settled();
    await drop([1, 2], 'nota.txt', 'text/plain'); await until("$('#toast').textContent.includes('Use PDF ou imagens')", 'Arquivo recusado avisa');
    check(note(id).cuts.map(cut => cut.kind).join() === 'link,link,image,pdf', 'Cartões de hoje', note(id).cuts.map(cut => cut.kind));
    check(await js(`return ${cardsOf(today)}.every(card=>!card.querySelector('.cut-grip,.cut-action,[data-size]')&&card.querySelector('.cut-remove'))`), 'Só abrir e mover para a lixeira');
    await js(`${cardsOf(today)}.at(-1).querySelector('.cut-remove').click()`); await until(`${cardsOf(today)}.length===3`, 'Lixeira tira o cartão'); await settled();
  } finally { media.fetch = fetch; }
}

// Cmd+V with nothing focused goes to a blank paragraph at the end of today's note.
async function pasteWithoutFocus({ win, js, check, until, settled, home, note, editor, type, today, dayBefore }) {
  const blur = () => js('document.activeElement?.blur();getSelection().removeAllRanges();'), id = await js('return state.dailyDraft.noteId');
  await home(); await blur(); const { body, cuts } = note(id);
  await paste(win, 'https://example.test/offline'); await until(`${cardsOf(today)}.length===${cuts.length + 1}`, 'Colar sem foco'); type('sem clicar em nada'); await settled();
  check(note(id).body === body + '\nsem clicar em nada' && note(id).cuts.at(-1).anchor === body.split('\n').length, 'Parágrafo novo no fim, com o cursor', note(id));
  await blur(); await paste(win, 'um texto\nem duas linhas'); await settled();
  check(note(id).body.endsWith('sem clicar em nada\num texto\nem duas linhas'), 'Texto sem foco', note(id).body);
  const unchanged = async label => { const before = JSON.stringify(note(id)); await paste(win, 'https://example.test/offline'); await wait(150); await settled(); check(JSON.stringify(note(id)) === before, label); };
  await blur(); await js("$('#cut-dialog').showModal()"); await unchanged('Sem efeito com um diálogo aberto'); await js("$('#cut-dialog').close()");
  await js("const field=document.createElement('input');field.id='other-field';document.body.append(field);field.focus();"); await unchanged('Sem efeito em outro campo'); await js("$('#other-field').remove()");
  await js(`await action('day:select',{day:state.daily.days.find(day=>day<${JSON.stringify(today)})});renderHome();`); await blur(); await unchanged('Sem efeito em um dia passado');
  await home();
}

// A card that cannot be created leaves its address in the text, and a quick change of notebook keeps the paste.
async function pasteKept({ win, store, js, check, until, settled, home, note, editor, caret, book, today }) {
  const dispatch = store.dispatch, id = await js('return state.dailyDraft.noteId'), before = note(id).cuts.length;
  store.dispatch = function (name, input) { if (name === 'cut:create') throw new Error('Limite de cartões.'); return dispatch.call(this, name, input); };
  try { await caret(today, -1); await paste(win, 'https://example.test/perdido'); await until(`${editor(today)}.textContent.includes('https://example.test/perdido')`, 'Endereço fica no texto'); }
  finally { store.dispatch = dispatch; }
  await settled(); check(note(id).body.endsWith('em duas linhas https://example.test/perdido') && note(id).cuts.length === before && await js("return $('#toast').textContent.includes('Limite de cartões')"), 'Endereço salvo como texto', note(id).body);
  await caret(today, 0); await paste(win, 'https://example.test/offline'); await js("document.querySelector('[data-book-tab]:not(.selected)').click()");
  await until(`state.activeNotebook!==${JSON.stringify(book)}`, 'Troca de caderno'); await settled();
  check(note(id).cuts.length === before + 1 && await js('return state.dailyDraft.noteId') !== id, 'O cartão fica no caderno em que foi colado', note(id).cuts.length);
  await js("[...document.querySelectorAll('[data-book-tab]')].find(tab=>tab.title==='Guardados de teste').click()"); await until(`${editor(today)}?.textContent.includes('sem clicar')`, 'Volta ao caderno'); await settled();
}

// Writing around a card keeps it at its paragraph, through undo, a new drawing of the page and the note page.
async function writingAroundCards({ store, win, js, check, until, settled, home, note, editor, caret, type, key, today }) {
  const id = await js('return state.dailyDraft.noteId');
  for (const cut of note(id).cuts.slice(1)) store.dispatch('cut:trash', { id: cut.id });
  await js("await action('note:update',{id:state.dailyDraft.noteId,editorDoc:pageDocument.fromPlain('antes\\ndo cartão\\ndepois')},{history:false});"); await home();
  await js("state=await window.notebook.mediaLayoutMove({noteId:state.dailyDraft.noteId,cutId:state.notes.find(item=>item.id===state.dailyDraft.noteId).cuts[0].id,target:{kind:'block',anchor:1,side:'right'}});render();");
  const beside = host => `(()=>{const group=${host}.querySelector('.media-card-group');return group?readWritingLine(group.nextElementSibling):null})()`;
  const at = () => js(`return ${beside(editor(today))}`);
  check(await at() === 'do cartão', 'Cartão no parágrafo', await at());
  await caret(today, 0); key('Return'); await wait(100); type('nova linha'); await settled();
  await caret(today, -1); type(' e abaixo'); await settled();
  check(note(id).body === 'antes\nnova linha\ndo cartão\ndepois e abaixo' && note(id).cuts[0].anchor === 2 && await at() === 'do cartão', 'Escrever acima e abaixo', note(id));
  await js("activeTaskEditor().undo()"); check(await at() === 'do cartão', 'Desfazer mantém o cartão', await at());
  await js("activeTaskEditor().undo();activeTaskEditor().undo();activeTaskEditor().undo()"); check(await at() === 'do cartão', 'Desfazer a linha nova', await at());
  await js("for(let n=0;n<4;n++)activeTaskEditor().redo()"); await settled(); check(await at() === 'do cartão' && note(id).cuts[0].anchor === 2, 'Refazer', note(id));
  await home(); check(await at() === 'do cartão', 'Depois de redesenhar', await at());
  await js("document.querySelector('.home-draft [data-home-draft-open]').click()"); await until("view==='notes'&&$('#note-body .media-card-group')", 'Página da nota');
  check(await js(`return ${beside("$('#note-body')")}`) === 'do cartão', 'Mesmo lugar na nota');
  await home();
}

// Cmd+click opens an address that is plain text.
async function addresses({ win, store, js, check, home, note, editor, today }) {
  const { shell } = require('electron'), open = shell.openExternal, opened = []; shell.openExternal = async url => { opened.push(url); };
  try {
    await js("await action('note:update',{id:state.dailyDraft.noteId,editorDoc:pageDocument.fromPlain('leia (https://example.test/artigo). fim')},{history:false});"); await home();
    const click = (word, modifiers) => js(`const node=document.createTreeWalker(${editor(today)}.querySelector('.line-text'),NodeFilter.SHOW_TEXT).nextNode(),at=node.textContent.indexOf(${JSON.stringify(word)}),range=document.createRange();range.setStart(node,at+1);range.setEnd(node,at+2);const box=range.getBoundingClientRect();editableText(${editor(today)}.querySelector('.writing-line')).dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,clientX:box.left+1,clientY:box.top+box.height/2,...${JSON.stringify(modifiers)}}));await new Promise(resolve=>setTimeout(resolve,80));`);
    await click('artigo', {}); await click('leia', { metaKey: true }); await click('artigo', { metaKey: true });
    check(opened.join() === 'https://example.test/artigo', 'Cmd+clique no endereço', opened);
  } finally { shell.openExternal = open; }
}

// Guardados: every card of the active notebook, newest first, and the way to its note and to the trash.
async function collection({ win, store, js, check, until, settled, home, note, book, dayBefore }) {
  const { shell } = require('electron'), open = shell.openExternal, opened = []; shell.openExternal = async url => { opened.push(url); };
  const ids = () => js("return [...document.querySelectorAll('[data-saved-card]')].map(item=>item.dataset.savedCard)");
  const item = index => `document.querySelectorAll('[data-saved-card]')[${index}]`;
  const add = (id, kind, extra) => store.dispatch('cut:create', { id, noteId: store.snapshot().dailyDraft.days[1].noteId, kind, ...extra });
  try {
    add('foto', 'image', { title: 'Foto da obra', blobId: store.snapshot().notes.flatMap(item => item.cuts).find(cut => cut.blobId)?.blobId }); await wait(5);
    add('ultimo', 'link', { url: 'https://example.test/ultimo', title: 'Último', description: 'Descrição longa '.repeat(12) });
    await home(); await js("document.querySelector('[data-home-view=\"saved\"]').click()"); await until("view==='saved'&&document.querySelector('.saved-grid')", 'Ver todos os guardados');
    const saved = store.snapshot().savedCards.map(card => card.id);
    check((await ids()).join() === saved.join() && saved[0] === 'ultimo' && await js(`return document.querySelector('.saved-heading').textContent==='Guardados${saved.length} cartões'`), 'Todos os cartões, do mais novo ao mais antigo', await ids());
    check(await js("return $('#page-content').textContent.includes('Vídeo de marcenaria')&&Boolean(document.querySelector('.saved-grid img'))"), 'Cartão com imagem');
    await js(`${item(0)}.querySelector('.cut-open').click()`); await wait(100); check(opened.join() === 'https://example.test/ultimo' && (await ids())[0] === 'ultimo', 'Abrir não tira o cartão do lugar', opened);
    check(await js(`return ${item(0)}.querySelector('[data-saved-note]').textContent`) === note(store.snapshot().dailyDraft.days[1].noteId).body.split('\n')[0], 'Nota sem título mostra a primeira linha');
    await js(`${item(0)}.querySelector('.cut-remove').click()`); await until(`document.querySelectorAll('[data-saved-card]').length===${saved.length - 1}`, 'Lixeira'); await settled();
    check(await js(`return document.activeElement===${item(0)}.querySelector('.cut-remove')`), 'Foco no cartão seguinte');
    // Restoring selects the note, as in Lixeira; this page stays open here.
    store.dispatch('cut:restore', { id: 'ultimo' }); store.dispatch('view:select', { view: 'saved' });
    await js("document.querySelector('[data-book-tab]:not(.selected)').click()"); await until(`state.activeNotebook!==${JSON.stringify(book)}`, 'Outro caderno');
    check(await js("return view==='saved'") && (await ids()).join() === store.snapshot().savedCards.map(card => card.id).join(), 'A aba continua em Guardados', await ids());
    await js("[...document.querySelectorAll('[data-book-tab]')].find(tab=>tab.title==='Guardados de teste').click()"); await until(`document.querySelectorAll('[data-saved-card]').length===${saved.length}`, 'Volta com o cartão restaurado');
    // A preview that arrives redraws only the link cards.
    win.webContents.send('notebook:cuts-updated', store.snapshot()); await wait(100);
    await js(`${item(1)}.querySelector('.cut-open').click()`); await until("view==='notes'&&$('#note-body .paper-cut')", 'Imagem abre a nota');
    await js("await action('view:select',{view:'saved'});view='saved';render();$('#back-home').click();"); await until("view==='home'&&document.querySelector('.home-draft')", 'Voltar à página do dia');
  } finally { shell.openExternal = open; }
}

// The day turns while the user types: the text is saved, becomes the first previous day and keeps the cursor.
async function dayTurn({ win, store, setObservedDay, js, check, until, settled, home, note, editor, caret, type, today }) {
  await home(); await caret(today, 0); const id = await js('return state.dailyDraft.noteId'); type(' antes'); const now = store.now;
  try {
    store.now = () => now() + DAY; store.setSetting('selected_day', store.dayKey()); setObservedDay(store.dayKey()); win.webContents.send('notebook:day-updated', store.snapshot());
    await until(`state.daily.today===${JSON.stringify(store.dayKey())}&&document.querySelector('#home-days-strip .home-written')`, 'Virada do dia');
    check(await js(`return ${editor(today)}?.contains(document.activeElement)&&document.querySelector('#home-days-strip h2').textContent==='Ontem'&&document.querySelector('.home-draft .task-editor').textContent===''`), 'O cursor fica no texto, agora em Ontem', await js("return {active:document.activeElement?.outerHTML.slice(0,200),day:document.activeElement?.closest('.home-written')?.dataset.day,days:[...document.querySelectorAll('.home-written')].map(item=>[item.dataset.day,item.querySelector('h2').textContent,item.querySelector('.task-editor').textContent.slice(0,60)])}"));
    type(' e depois'); await settled(); check(note(id).body.endsWith(' antes e depois'), 'Continua na mesma nota', note(id).body);
  } finally { store.now = now; store.setSetting('selected_day', store.dayKey()); setObservedDay(store.dayKey()); await home(); }
}

module.exports = { runHomeSavedSmoke };
