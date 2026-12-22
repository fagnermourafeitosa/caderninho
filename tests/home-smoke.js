(async () => {
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const assert=(condition,label)=>{if(!condition) throw new Error(label);};
  if(!homePipeline()) state=await window.notebook.action('note:create',{type:'tasks',title:'Pipeline da home'});
  state=await window.notebook.action('view:select',{view:'home'}); view='home'; render();
  assert(document.querySelector('.sidebar [data-view]').textContent==='Caderninho','Caderninho primeiro item');
  // One sheet (spec 023): the reminders of the day in one line, only when there is one, then the days and the recent pages, and the kanban below.
  const strips=()=>[...document.querySelectorAll('#daily-overview [data-strip]')].map(section=>section.dataset.strip);
  assert(JSON.stringify(strips().filter(strip=>strip!=='reminders'))===JSON.stringify(['draft','notes','pipeline']),'Ordem das seções: '+strips().join());
  assert(document.querySelector('.home-sheet [data-strip="draft"]')&&document.querySelector('.home-sheet [data-strip="notes"]')&&!document.querySelector('.home-margin'),'Uma folha, sem margem');
  assert(!document.querySelector('.home-card,.home-note-card,[data-home-graph-refresh],.related-graph'),'Sem caixas, cards ou grafo');
  assert(!document.querySelector('.home-sheet h2 svg'),'Sem ícones nos títulos da folha');
  assert([...document.querySelectorAll('[data-fold]')].map(button=>button.dataset.fold).join()==='pipeline','Só o kanban recolhe');
  // The date is the page heading and the day picker; ‹ Hoje › sits beside it. No other day control.
  const dateLine=document.querySelector('.home-date-line');
  assert(dateLine?.querySelector('h1.daily-date')&&dateLine.querySelector('#daily-select')&&dateLine.querySelector('#daily-prev')&&dateLine.querySelector('#daily-next'),'Data e dias na mesma linha');
  assert($('#daily-today').textContent==='Hoje'&&$('#daily-today').disabled&&$('#daily-next').disabled,'Em hoje, Hoje e › desativados');
  assert(!document.querySelector('.view-toolbar #daily-select,.daily-bottom')&&$('#page-number').textContent==='','Sem seletor no topo, setas no rodapé ou número');
  // Daily note: an editor on the home page; the first character creates one note, saved as you type.
  const typeDraft=async text=>{const line=document.querySelector('.home-draft .task-editor .line-text');assert(line,'Área de digitação da nota do dia');line.focus();putCaret(line,line.textContent.length);document.execCommand('insertText',false,text);await wait(900);while(pending)await wait(20);};
  const before=state.notes.length;
  assert(!state.dailyDraft.noteId,'Sem nota do dia antes de digitar');
  const openLink=()=>document.querySelector('[data-strip="draft"] .home-heading [data-home-draft-open]');
  assert(openLink()&&openLink().textContent.includes('Ir para nota')&&openLink().disabled,'Link Ir para nota visível e desativado antes de digitar');
  await typeDraft('Ideia da manhã');
  const draftId=state.dailyDraft.noteId,draft=state.notes.find(note=>note.id===draftId);
  assert(draftId&&state.notes.length===before+1&&draft.body.includes('Ideia da manhã'),'Primeira letra cria uma nota e salva');
  assert(draft.title==='','Nota do dia sem título até o usuário escrever um');
  assert(!openLink().disabled,'Link Ir para nota ativo depois da primeira letra');
  await typeDraft(' e mais');
  assert(state.notes.length===before+1&&state.notes.find(note=>note.id===draftId).body.includes('Ideia da manhã e mais'),'Continua editando a mesma nota');
  const home=state.activeNotebook;
  state=await window.notebook.action('notebook:create',{name:'Trabalho da home',description:'',color:state.notebookColors[2]});render();
  assert(!state.dailyDraft.noteId&&document.querySelector('.home-draft .task-editor').textContent.trim()==='','Outro caderno mostra a nota do dia em branco');
  state=await window.notebook.action('notebook:select',{id:home});render();
  assert(document.querySelector('.home-draft .task-editor').textContent.includes('Ideia da manhã e mais'),'Voltar ao caderno mostra a nota do dia');
  // Spec 022: a click on a notebook tab, before the autosave, stays on the home page and keeps the text in its notebook.
  const work=state.notebooks.find(book=>book.name==='Trabalho da home').id;
  const tab=id=>document.querySelector(`[data-book-tab="${id}"]`);
  const type=text=>{const line=document.querySelector('.home-draft .task-editor .line-text');line.focus();putCaret(line,line.textContent.length);document.execCommand('insertText',false,text);};
  type(' antes da aba'); tab(work).click(); await wait(900); while(pending) await wait(20);
  assert(view==='home'&&state.activeNotebook===work,'Aba do caderno mantém a home');
  assert(document.querySelector('.home-draft .task-editor').textContent.trim()==='','Aba mostra a nota do dia do outro caderno');
  assert(state.notes.find(note=>note.id===draftId).body.includes('antes da aba'),'Texto pendente fica no caderno onde foi escrito');
  type('Primeira do trabalho'); tab(home).click(); await wait(900); while(pending) await wait(20);
  const started=state.notes.filter(note=>note.body.includes('Primeira do trabalho'));
  assert(started.length===1&&started[0].notebookId===work,'Nota do dia começa no caderno em que foi escrita');
  assert(document.querySelector('.home-draft .task-editor').textContent.includes('antes da aba'),'Voltar pela aba mostra a primeira nota');
  // Trashing the daily note leaves the field blank; the next character starts another one.
  state=await window.notebook.action('note:trash',{id:draftId});render();
  assert(!state.dailyDraft.noteId&&document.querySelector('.home-draft .task-editor').textContent.trim()==='','Nota do dia na lixeira deixa o campo em branco');
  await typeDraft('Recomeço do dia');
  assert(state.dailyDraft.noteId&&state.dailyDraft.noteId!==draftId&&state.notes.find(note=>note.id===state.dailyDraft.noteId).body.includes('Recomeço do dia'),'Próxima letra cria outra nota do dia');
  // Recent pages: rows of the active notebook, without the daily note that is already on the sheet.
  const recent=()=>[...document.querySelectorAll('[data-strip="notes"] [data-home-note]')];
  assert(recent().length>0&&recent().length<=3,'Até três recentes: '+recent().length);
  assert(!recent().some(row=>row.dataset.homeNote===state.dailyDraft.noteId),'Nota do dia fora dos recentes');
  state=await window.notebook.action('note:create',{type:'boards',title:'Quadro da home'});
  state=await window.notebook.action('view:select',{view:'home'});view='home';render();
  assert(recent()[0].textContent.includes('Quadro da home')&&recent()[0].querySelector('svg'),'Quadro nos recentes com ícone');
  assert(/^\d{2}\/\d{2}$/.test(recent()[0].querySelector('time').textContent)&&recent()[0].querySelector('time').title,'Data curta, com a completa na dica');
  assert(!recent()[1].querySelector('svg'),'Nota nos recentes sem ícone');
  tab(work).click(); await wait(200); while(pending) await wait(20);
  assert(!document.querySelector('[data-strip="notes"]'),'Caderno só com a nota do dia não mostra Recentes');
  tab(home).click(); await wait(200); while(pending) await wait(20);
  assert(!document.querySelector('[data-home-task]'),'Sem seção de tarefas soltas na home');
  assert(document.querySelector('#home-kanban .kanban'),'Kanban do último pipeline na home');
  if(!homePipeline().tasks.length){const result=await window.notebook.taskCreate({pipelineId:homePipeline().id,title:'Tarefa da home'});state=result.state;render();}
  const card=document.querySelector('#home-kanban .kanban-card');
  assert(card,'Cards do último pipeline na home');
  const taskId=card.dataset.taskId; card.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})); await wait(400);
  assert(document.querySelector('.task-modal[open]'),'Card da home abre o modal'); document.querySelector('.task-modal[open]').close(); await wait(100);
  // Reminders: the next one in a line and the count of the others, which opens the whole list in place. The selection
  // rules are unit-tested; fixed rows keep this check independent of the time of day.
  const line=()=>document.querySelector('[data-strip="reminders"]'),rows=()=>[...line().querySelectorAll('.home-reminder')],toggle=()=>line().querySelector('[data-home-reminders]');
  const reminder=(id,hour,extra={})=>({id,title:'Alerta '+id,due:new Date(`${state.daily.today}T${hour}:00`).toISOString(),expired:false,sourceActionId:null,notebook:null,...extra});
  const show=reminders=>{state.todayPage.reminders=reminders;refreshHomePanels();};
  show({open:[],rung:[]});
  assert(!line()&&strips()[0]==='draft','Sem lembretes, sem linha');
  show({open:[reminder('b','14:00')],rung:[]});
  assert(rows().length===1&&!toggle()&&!rows()[0].querySelector('small')&&rows()[0].querySelector('time').textContent==='14:00','Um lembrete, uma linha');
  assert(strips()[0]==='reminders','Lembrete acima da folha');
  const busy={open:[reminder('atrasado','08:00',{expired:true,notebook:{id:'x',name:'Trabalho'}}),...['15','16','17'].map(hour=>reminder(hour,hour+':00'))],rung:[reminder('tocou','07:00')]};
  show(busy);
  assert(rows().length===1&&rows()[0].querySelector('small').textContent==='Horário passou · Trabalho','O próximo, com o que o distingue: '+rows()[0].textContent);
  assert(toggle().textContent==='+ 4'&&toggle().getAttribute('aria-expanded')==='false','Contagem do que não está à vista');
  toggle().click();
  assert(rows().length===5&&rows()[4].querySelector('small').textContent==='Já tocou'&&toggle().textContent==='Mostrar menos','Abre ali mesmo, com os que tocaram');
  assert(document.activeElement===toggle(),'Foco continua no controle');
  show(busy); assert(rows().length===5,'Continua aberto depois de salvar');
  render(); show(busy); assert(rows().length===1,'Fecha quando a página é desenhada de novo');
  show({open:[],rung:[reminder('a','07:00'),reminder('b','08:00')]});
  assert(!rows().length&&toggle().textContent==='2 já tocaram','Só os que já tocaram');
  // The kanban still folds and remembers it.
  document.querySelector('[data-fold="pipeline"]').click(); await wait(200);
  assert(state.homeFolded.pipeline===true&&document.querySelector('[data-strip="pipeline"] .home-strip-body').hidden,'Kanban recolhido e lembrado');
  document.querySelector('[data-fold="pipeline"]').click(); await wait(200);
  recent().find(row=>!row.querySelector('svg')).click(); await wait(100);
  assert(view==='notes' && $('#note-dates').textContent.includes('Atualizada em'),'Abrir última nota e ver sua atualização');
  // The header link saves the pending edit, then opens the daily note page.
  state=await window.notebook.action('view:select',{view:'home'}); view='home'; render();
  const linkLine=document.querySelector('.home-draft .task-editor .line-text');linkLine.focus();putCaret(linkLine,linkLine.textContent.length);document.execCommand('insertText',false,' pelo link');
  openLink().click(); await wait(400); while(pending) await wait(20);
  assert(view==='notes'&&currentNote()?.id===state.dailyDraft.noteId&&currentNote().body.includes('pelo link'),'Ir para nota salva e abre a nota do dia');
  state=await window.notebook.action('view:select',{view:'home'}); view='home'; render();
  return {errors:window.smokeErrors,day:state.daily.day,taskId};
})()
