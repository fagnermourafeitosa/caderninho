// Home smoke (spec 023): a text still pending on the home page never replaces a newer one written on the note page.
async function runNewerTextSmoke({ store, js, check, until, settled, home, note, editor, caret, type, today }) {
  await home();
  const id = await js('return state.dailyDraft.noteId'), dispatch = store.dispatch;
  const openNote = `await action('note:select',{id:${JSON.stringify(id)}});view=state.activeView;render();`;
  const lastLine = () => js("const span=editableText([...document.querySelectorAll('#note-body .writing-line')].at(-1));putCaret(span,span.textContent.length);");
  const page = "document.querySelector('#note-body').value";
  await js(`await action('note:update',{id:${JSON.stringify(id)},editorDoc:pageDocument.fromPlain('primeira\\nsegunda')},{history:false});`); await home();

  // The save fails, the same note is edited on its page, and the user comes back.
  store.dispatch = function (name, input) { if (name === 'note:update') throw new Error('Disco cheio.'); return dispatch.call(this, name, input); };
  try { await caret(today, 0); type(' da home'); await until("homeDrafts.some(draft=>draft.doc&&!draft.timer)&&!queuedNoteMutations", 'Aviso da falha'); await js(openNote); }
  finally { store.dispatch = dispatch; }
  await until("view==='notes'&&$('#note-body')", 'Página da nota');
  await lastLine(); type(' da nota'); await until('!pending&&!queuedNoteMutations', 'Nota salva');
  check(note(id).body === 'primeira\nsegunda da nota', 'A nota tem o texto mais novo', note(id).body);
  await js("await action('view:select',{view:'home'});view='home';render();");
  check(await js(`return ${editor(today)}.value`) === 'primeira da home\nsegunda da nota', 'A home mostra os dois textos', await js(`return ${editor(today)}.value`));
  await js('await flushHomeDraft()'); await settled();
  check(note(id).body === 'primeira da home\nsegunda da nota', 'Os dois textos são salvos', note(id).body);

  // The note is opened before the automatic save: the page receives the text typed on the home page.
  await home(); await caret(today, 0); type(' agora'); await until('homeDraftPending()', 'Texto pendente');
  await js(openNote); await lastLine();
  await until(`!homeDraftPending()&&!queuedNoteMutations`, 'Salvamento da home');
  check(await js(`return ${page}`) === 'primeira da home agora\nsegunda da nota', 'A página da nota recebe o texto da home', await js(`return ${page}`));
  check(await js("return $('#note-body').contains(document.activeElement)"), 'O cursor continua na nota');
  type(' depois'); await until('!pending&&!queuedNoteMutations', 'Nota salva de novo');
  check(note(id).body === 'primeira da home agora\nsegunda da nota depois', 'Nada é coberto', note(id).body);
  await js("await editPageHistory('undo');await editPageHistory('undo');await editPageHistory('undo');"); await until('!pending&&!queuedNoteMutations', 'Desfazer salvo');
  check(note(id).body === 'primeira da home agora\nsegunda da nota', 'Desfazer na nota não tira o texto da home', note(id).body);

  // Formatted text that nobody changed on the home page is not taken for a change.
  const rich = [{ id: 'livre', type: 'paragraph', runs: [{ text: 'livre', marks: {} }] }, { id: 'rico', type: 'bullet', runs: [{ text: 'forte', marks: { bold: true, italic: true, highlight: '#f8d985' } }, { text: ' e ', marks: {} }, { text: 'link', marks: { link: 'https://example.test' } }] }, { id: 'vazio', type: 'paragraph', runs: [] }];
  store.dispatch('note:update', { id, editorDoc: rich }); await js('state=await window.notebook.state();'); await home();
  await caret(today, 0); type(' da home'); await until('homeDrafts.some(draft=>draft.doc)', 'Texto pendente');
  store.dispatch('note:update', { id, editorDoc: [rich[0], { ...rich[1], runs: [{ text: 'trocado', marks: {} }] }, { ...rich[2], runs: [{ text: 'cheio', marks: {} }] }] });
  await js('state=await window.notebook.state();'); await settled();
  check(note(id).body === 'livre da home\ntrocado\ncheio' && await js(`return ${editor(today)}.value`) === note(id).body, 'Sem parágrafo repetido', note(id).body);
  await home();
}
module.exports = { runNewerTextSmoke };
