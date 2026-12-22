// Home: the most recently created pipeline of the active notebook, unchanged from spec 008.
const homePipeline = () => notebookPipelines(state.activeNotebook)[0];
// The only home section that folds (spec 022); its chevron state is remembered (settings in SQLite).
function homeStrip(heading, meta, body) {
  const folded = Boolean(state.homeFolded.pipeline), verb = folded ? 'Abrir' : 'Recolher';
  return `<section class="home-strip" data-strip="pipeline"><div class="home-strip-heading"><button type="button" class="strip-fold" data-fold="pipeline" aria-expanded="${!folded}" aria-label="${verb} ${escape(heading)}" title="${verb}"><svg class="small-icon ${folded ? '' : 'chevron-open'}" aria-hidden="true"><use href="#icon-chevron"/></svg></button><h2>${icon('kanban')}<span>${escape(heading)}</span></h2><span class="strip-meta">${meta}</span></div><div class="home-strip-body" ${folded ? 'hidden' : ''}>${body}</div></section>`;
}
function bindHomeStrip(host) {
  const button = host.querySelector('[data-fold]');
  button.onclick = async () => {
    const folded = !state.homeFolded.pipeline;
    if (!await action('home:fold', { strip: 'pipeline', folded })) return;
    host.querySelector('.home-strip-body').hidden = folded;
    button.setAttribute('aria-expanded', String(!folded)); button.title = folded ? 'Abrir' : 'Recolher';
    button.querySelector('svg').classList.toggle('chevron-open', !folded);
  };
}
function homePipelineSection() {
  const pipeline = homePipeline();
  if (!pipeline) return homeStrip('Kanban', '', `<div class="home-pipeline-empty"><p>Nenhum pipeline ainda.</p><button type="button" class="primary" data-home-new-pipeline>${actionLabel('add', 'Novo pipeline')}</button></div>`);
  return homeStrip(pipeline.title || 'Sem título', `último pipeline · ${escape(pipelineProgress(pipeline))} <button type="button" class="daily-link" data-home-pipeline="${escape(pipeline.id)}">${actionLabel('open', 'Abrir pipeline')}</button>`, '<div id="home-kanban"></div>');
}
function renderHomePipeline() {
  const host = $('#home-pipeline-strip'); if (!host) return;
  host.innerHTML = homePipelineSection(); bindHomeStrip(host);
  const pipeline = homePipeline(); if (pipeline && $('#home-kanban')) renderKanban($('#home-kanban'), pipeline, { compact: true, limit: 3 });
  host.querySelector('[data-home-new-pipeline]')?.addEventListener('click', async () => { if (await action('view:select', { view: 'tasks' })) { view = state.activeView; createNote(); } });
  host.querySelector('[data-home-pipeline]')?.addEventListener('click', async () => { if (await action('note:select', { id: host.querySelector('[data-home-pipeline]').dataset.homePipeline })) { view = state.activeView; render(); } });
}
onPipelinesChanged(() => { if (view === 'home') renderHomePipeline(); });
