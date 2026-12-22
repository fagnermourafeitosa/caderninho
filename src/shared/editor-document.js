(function(root){
  const TYPES=['paragraph','h1','h2','h3','bullet','number','quote','code','divider','table','diagram'];
  // Notes link pipeline tasks through task lines; task descriptions and comments embed task images.
  const CONTEXT_TYPES={note:['task'],task:['image']};
  const REFERENCE=/^[A-Za-z0-9_-]{1,128}$/;
  const DIAGRAM_LIMIT=20000;
  const COLORS=['#f8d985','#c5d3ae','#deb9a7','#b9cfd7','#d0bed9','#e3c1c8'];
  const id=()=>globalThis.crypto?.randomUUID?.() || 'block-'+Math.random().toString(36).slice(2);
  function link(value){try{const url=new URL(value);return ['http:','https:','mailto:'].includes(url.protocol)?url.href:null;}catch{return null;}}
  function runs(values){if(!Array.isArray(values))throw new Error('Texto formatado inválido.');return values.map(run=>{if(typeof run?.text!=='string'||run.text.length>200000)throw new Error('Texto inválido.');const marks={};for(const key of ['bold','italic','underline','strike','code'])if(run.marks?.[key])marks[key]=true;if(COLORS.includes(run.marks?.highlight))marks.highlight=run.marks.highlight;if(run.marks?.link){const href=link(run.marks.link);if(href)marks.link=href;}return {text:run.text,marks};});}
  const plainRuns=text=>[{text:String(text??''),marks:{}}];
  const runText=values=>values.map(run=>run.text).join('');
  function normalize(doc,{context='note'}={}){if(!Array.isArray(doc)||doc.length>1000)throw new Error('Limite de 1.000 blocos por nota.');const ids=new Set(),allowed=[...TYPES,...(CONTEXT_TYPES[context]||[])];const result=doc.map(block=>{if(!allowed.includes(block?.type))throw new Error('Tipo de bloco inválido.');const key=typeof block.id==='string'&&block.id.length<100&&!ids.has(block.id)?block.id:id();ids.add(key);if(block.type==='task'){if(typeof block.taskId!=='string'||!REFERENCE.test(block.taskId)||typeof block.title!=='string'||block.title.length>500)throw new Error('Tarefa inválida.');return {id:key,type:'task',taskId:block.taskId,title:block.title};}if(block.type==='image'){if(typeof block.imageId!=='string'||!REFERENCE.test(block.imageId))throw new Error('Imagem inválida.');return {id:key,type:'image',imageId:block.imageId};}if(block.type==='diagram'){if(typeof block.code!=='string')throw new Error('Diagrama inválido.');if(block.code.length>DIAGRAM_LIMIT)throw new Error('Use um diagrama de até 20.000 caracteres.');return {id:key,type:'diagram',code:block.code};}if(block.type==='table'){if(!Array.isArray(block.rows)||!block.rows.length||block.rows.length>20||!Array.isArray(block.rows[0])||!block.rows[0].length||block.rows[0].length>20)throw new Error('Use uma tabela de até 20 × 20.');const columns=block.rows[0].length;return {id:key,type:'table',header:block.header!==false,rows:block.rows.map(row=>{if(!Array.isArray(row)||row.length!==columns)throw new Error('Tabela irregular.');return row.map(runs);})};}return {id:key,type:block.type,runs:block.type==='divider'?[]:runs(block.runs||[])};});if(text(result).length>200000||JSON.stringify(result).length>2000000)throw new Error('Nota muito longa.');return result;}
  function blockText(block){const value=runText(block.runs||[]);if(block.type==='table')return block.rows.map(row=>'| '+row.map(cell=>runText(cell).replace(/\n/g,' ')).join(' | ')+' |').join('\n');if(block.type==='task')return block.title;if(block.type==='image')return '';if(block.type==='code')return '```\n'+value+'\n```';if(block.type==='diagram')return '```mermaid\n'+block.code+'\n```';if(block.type==='divider')return '---';return value;}
  const text=doc=>doc.map(blockText).join('\n');
  // The blocks of a page as text, to locate a line in it. A plain page has one block per line and no ids.
  const outline=({editorDoc,body})=>editorDoc?editorDoc.map(block=>({id:block.id,text:blockText(block)})):String(body??'').split('\n').map(line=>({id:null,text:line}));
  function fromPlain(body){return String(body??'').split('\n').map(line=>({id:id(),type:'paragraph',runs:plainRuns(line)}));}
  function reconcile(doc,body){if(!doc)return null;const before=text(doc);if(before===body)return doc;if(body.startsWith(before+'\n'))return [...doc,...fromPlain(body.slice(before.length+1))];const lines=body.split('\n');
    // Edits made outside the editor change single text lines; tables, code, diagrams, task lines and
    // multi-line blocks must come back unchanged, otherwise the page is rebuilt from plain text.
    const sizes=doc.map(block=>blockText(block).split('\n').length);
    if(sizes.reduce((total,size)=>total+size,0)===lines.length){let at=0;const result=[];for(const [index,block] of doc.entries()){const part=lines.slice(at,at+sizes[index]);at+=sizes[index];if(['table','code','diagram','task','image'].includes(block.type)||sizes[index]>1){if(part.join('\n')!==blockText(block))return fromPlain(body);result.push(block);}else result.push(reconcileLine(block,part[0]));}return result;}
    return fromPlain(body);}
  function reconcileLine(block,line){return blockText(block)===line?block:{...block,runs:plainRuns(line)};}
  const api={TYPES,COLORS,id,link,runs,plainRuns,runText,normalize,blockText,text,outline,fromPlain,reconcile};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.pageDocument=api;
})(typeof window==='object'?window:globalThis);
