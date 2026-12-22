// Saved cards (spec 023): the collection of links, images and PDFs of a notebook. A pure read model that returns
// references; the card itself stays in `notes[].cuts`, so there is one copy to keep up to date.

// `cuts` come in creation order, so on equal times the last created goes first.
function savedCards({ notes, activeNotebook }) {
  return notes
    .filter(note => !note.trashed && note.notebookId === activeNotebook)
    .flatMap(note => note.cuts.filter(cut => !cut.trashed).map(cut => ({ id: cut.id, noteId: note.id, created: Date.parse(cut.created) })))
    .map((card, index) => ({ ...card, index }))
    .sort((a, b) => b.created - a.created || b.index - a.index)
    .map(({ id, noteId }) => ({ id, noteId }));
}

module.exports = { savedCards };
