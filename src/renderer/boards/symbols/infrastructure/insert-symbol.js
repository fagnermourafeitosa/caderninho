// Drops a symbol on the Excalidraw scene: its PNG file, the icon image and the label under it, in one group.
import { CaptureUpdateAction, convertToExcalidrawElements, FONT_FAMILY, newElementWith } from '@excalidraw/excalidraw';
import { symbolLayout, symbolFileId, ICON_SIZE, LABEL_FONT_SIZE } from '../domain/symbol-layout.js';
import { INK } from '../application/symbol-svg.js';
import { symbolPng } from './symbol-pictures.js';

export async function insertSymbol(api, symbol, origin) {
  const fileId = symbolFileId(symbol);
  if (!api.getFiles()[fileId]) api.addFiles([{ id: fileId, mimeType: 'image/png', dataURL: await symbolPng(symbol), created: Date.now() }]);
  const [label] = convertToExcalidrawElements([{ type: 'text', x: 0, y: 0, text: symbol.label, fontSize: LABEL_FONT_SIZE, fontFamily: FONT_FAMILY.Excalifont, strokeColor: INK, textAlign: 'center' }]);
  const place = symbolLayout({ origin, labelWidth: label.width });
  const [icon] = convertToExcalidrawElements([{ type: 'image', fileId, x: place.icon.x, y: place.icon.y, width: ICON_SIZE, height: ICON_SIZE }]);
  const groupIds = [`symbol-${crypto.randomUUID()}`];
  const added = [newElementWith(icon, { groupIds }), newElementWith(label, { groupIds, x: place.label.x, y: place.label.y })];
  api.updateScene({
    elements: [...api.getSceneElementsIncludingDeleted(), ...added],
    appState: { selectedElementIds: Object.fromEntries(added.map(element => [element.id, true])), selectedGroupIds: { [groupIds[0]]: true } },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
}
