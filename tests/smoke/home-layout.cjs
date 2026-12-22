// Home layout smoke (specs 022 and 023): one sheet at every width, and a daily note that grows with the text and its
// cards instead of scrolling by itself.
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const MEASURE = `(() => {
  const box = selector => { const { left, right, top, bottom, width, height } = document.querySelector(selector).getBoundingClientRect(); return { left, right, top, bottom, width, height }; };
  const overview = document.querySelector('#daily-overview'), editor = document.querySelector('.home-draft .task-editor');
  const small = [...document.querySelectorAll('.home-date-line *, .home-sheet *')].filter(item => [...item.childNodes].some(node => node.nodeType === 3 && node.textContent.trim()) && parseFloat(getComputedStyle(item).fontSize) < 12);
  return {
    content: overview.clientWidth - parseFloat(getComputedStyle(overview).paddingRight), sideways: overview.scrollWidth - overview.clientWidth,
    sheet: box('.home-sheet'), kanban: box('#home-pipeline-strip'), editor: box('.home-draft .task-editor'),
    inner: editor.scrollHeight - editor.clientHeight,
    border: getComputedStyle(editor).borderTopWidth, writing: getComputedStyle(editor.querySelector('.line-text')).fontSize,
    date: getComputedStyle(document.querySelector('.daily-date')).fontSize, small: small.map(item => item.className || item.tagName),
  };
})()`;

async function runHomeLayoutSmoke(win) {
  const run = script => win.webContents.executeJavaScript(script), [width, height] = win.getSize();
  const at = async (size, collapsed) => {
    win.setSize(size, 820);
    await run(`(async () => { if (state.sidebarCollapsed !== ${collapsed}) { await action('ui:sidebar', { collapsed: ${collapsed} }); renderSidebar(); } })()`);
    await wait(400);
    return run(MEASURE);
  };
  const check = (condition, label, detail) => { if (!condition) throw new Error(label + ': ' + JSON.stringify(detail)); };
  await run("(async () => { state = await window.notebook.action('view:select', { view: 'home' }); view = 'home'; render(); })()");
  for (const size of [820, 760]) {
    const page = await at(size, true);
    check(Math.abs(page.sheet.width - page.kanban.width) < 1 && page.kanban.top >= page.sheet.bottom, `Uma folha na largura toda em ${size} px`, page);
    check(page.sideways <= 0, `Sem rolagem lateral em ${size} px`, page);
    check(page.editor.height >= 120 && page.border === '0px' && page.writing === '17px' && page.date === '28px', 'Nota do dia direto no papel', page);
    check(!page.small.length, 'Textos a partir de 12 px', page.small);
  }
  const narrow = await at(820, false);
  check(narrow.content < 560 && Math.abs(narrow.sheet.width - narrow.kanban.width) < 1 && narrow.sideways <= 0, 'Uma folha também na janela estreita', narrow);
  await at(820, true);
  await run("(async () => { const id = state.dailyDraft.noteId; await action('note:update', { id, editorDoc: pageDocument.fromPlain(Array.from({ length: 30 }, (_, index) => 'Linha ' + index).join('\\n')) }, { history: false }); render(); })()");
  const long = await run(MEASURE);
  check(long.editor.height > 320 && long.inner <= 1, 'Nota do dia cresce sem rolagem própria', long);
  // A card floats beside the text while there is room, and takes a line of its own on a narrow page.
  await run("(async () => { const url = 'https://example.test/' + 'endereco'.repeat(20); state = await window.notebook.link({ noteId: state.dailyDraft.noteId, url, placement: { kind: 'block', anchor: 0, side: 'right' } }); render(); })()");
  const card = () => run("(() => { const group = document.querySelector('.home-draft .media-card-group'), editor = group.parentElement.getBoundingClientRect(), box = group.getBoundingClientRect(); return { float: group.style.cssFloat, width: box.width, inside: box.left >= editor.left - 1 && box.right <= editor.right + 1, sideways: document.querySelector('#daily-overview').scrollWidth - document.querySelector('#daily-overview').clientWidth }; })()");
  await wait(200); const wide = await card(); check(wide.float === 'right' && wide.width === 240 && wide.inside && wide.sideways <= 0, 'Cartão ao lado do texto', wide);
  await run("document.querySelector('.home-draft .task-editor').style.maxWidth = '400px'"); await wait(300);
  const single = await card(); check(single.float === 'none' && single.inside, 'Cartão em uma linha própria', single);
  await run("(async () => { const note = state.notes.find(item => item.id === state.dailyDraft.noteId); await action('cut:trash', { id: note.cuts[0].id }); render(); })()");
  win.setSize(width, height);
}

module.exports = { runHomeLayoutSmoke };
