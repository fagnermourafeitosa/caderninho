// The board rail, rendered from rail-model.js: single tools, tool groups (one button and a chevron menu) and hairlines.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from './icon.jsx';
import { ListPopover } from './list-popover.jsx';
import { RAIL, currentMember } from './rail-model.js';
import { useDismiss } from './use-dismiss.js';

function ToolButton({ entry, active, popup, group, onSelect }) {
  const pressed = active === entry.tool;
  const state = popup === undefined ? { 'aria-pressed': pressed } : { 'aria-haspopup': 'dialog', 'aria-expanded': popup };
  return (
    <button type="button" data-tool={entry.tool} data-group={group} className={pressed ? 'active' : ''} {...state} aria-label={group ? `Formas: ${entry.label}` : entry.label} title={`${entry.label} (${entry.key})`} onClick={() => onSelect(entry.tool)}>
      <Icon name={entry.icon} /><small aria-hidden="true">{entry.key}</small>
    </button>
  );
}

function ToolGroup({ group, active, onSelect }) {
  const root = useRef(null);
  const [last, setLast] = useState(null);
  const [open, setOpen] = useState(false);
  const member = currentMember(group, { active, last });
  // Shortcuts (R, D, O) activate members without the rail: the button follows whatever became active.
  useEffect(() => { if (group.tools.some(item => item.tool === active)) setLast(active); }, [active, group]);
  const close = useCallback(() => setOpen(false), []);
  return (
    <div ref={root} className="board-rail-group">
      <ToolButton entry={member} active={active} group={group.group} onSelect={onSelect} />
      <button type="button" className="board-rail-chevron" data-group-menu={group.group} aria-haspopup="menu" aria-expanded={open} aria-label={`Escolher ${group.label.toLowerCase()}`} title={group.label} onClick={() => setOpen(value => !value)}>
        <Icon name="chev" />
      </button>
      {open && <GroupMenu root={root} group={group} current={member.tool} onClose={close} onChoose={tool => { setOpen(false); setLast(tool); onSelect(tool); }} />}
    </div>
  );
}

function GroupMenu({ root, group, current, onClose, onChoose }) {
  useDismiss(root, onClose);
  const sections = [{ title: group.label, control: group.group, current, items: group.tools.map(item => ({ value: item.tool, label: item.label, icon: item.icon })) }];
  return <div className="board-rail-menu"><ListPopover label={group.label} sections={sections} onChoose={(_control, tool) => onChoose(tool)} /></div>;
}

// `popups` names the single tools that open a popover instead of arming at once, with whether it is open.
export function ToolRail({ active, onSelect, popups = {} }) {
  return (
    <nav className="board-rail" aria-label="Ferramentas do quadro">
      {RAIL.map((entry, index) => entry === '|' ? <hr key={index} />
        : entry.group ? <ToolGroup key={entry.group} group={entry} active={active} onSelect={onSelect} />
        : <ToolButton key={entry.tool} entry={entry} active={active} popup={popups[entry.tool]} onSelect={onSelect} />)}
    </nav>
  );
}
