// Command: followText({ noteId, before, after }): spec 023, the cards keep their place when the text is saved.
const {follow}=require('../../../shared/media-layout/domain/layout.js');
const {outline}=require('../../../shared/editor-document.js');
module.exports=repository=>({noteId,before,after})=>{
  repository.reanchor(noteId,cards=>follow(cards,outline(before),outline(after)));
};
