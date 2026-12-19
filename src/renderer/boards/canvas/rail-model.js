// The board rail (specs 007, 018, 019): single tools, tool groups and '|' hairlines, in rail order.
// A group is one button standing for several tools; to add one, add a `{ group, label, tools }` entry.
const tool = (id, icon, key, label) => ({ tool: id, icon, key, label });

const RAIL = [
  tool('selection', 'cursor', 'V', 'Seleção'), tool('hand', 'hand', 'H', 'Mão'), '|',
  { group: 'shapes', label: 'Formas', tools: [tool('rectangle', 'rect', 'R', 'Retângulo'), tool('diamond', 'diamond', 'D', 'Losango'), tool('ellipse', 'ellipse', 'O', 'Elipse')] },
  tool('arrow', 'arrow', 'A', 'Seta'), tool('line', 'line', 'L', 'Linha'), tool('freedraw', 'pencil', 'P', 'Lápis'), tool('text', 'text', 'T', 'Texto'), '|',
  tool('postit', 'postit', 'N', 'Post-it'), tool('symbols', 'symbols', 'M', 'Símbolos'), tool('image', 'image', '9', 'Imagem'), tool('frame', 'frame', 'F', 'Frame'), '|',
  tool('eraser', 'eraser', 'E', 'Borracha'),
];

const GROUPS = RAIL.filter(entry => entry.group);
const groupOf = id => GROUPS.find(group => group.tools.some(member => member.tool === id)) || null;

// The active member wins; otherwise the last used one; otherwise the first.
function currentMember(group, { active, last }) {
  return group.tools.find(member => member.tool === active) || group.tools.find(member => member.tool === last) || group.tools[0];
}

const railTools = () => RAIL.flatMap(entry => entry === '|' ? [] : entry.group ? entry.tools.map(member => member.tool) : [entry.tool]);

module.exports = { RAIL, groupOf, currentMember, railTools };
