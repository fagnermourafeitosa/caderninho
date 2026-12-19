// SVG document -> PNG data URL, drawn through an image and a canvas (the page CSP allows data: images).
export const svgDataURL = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

export async function rasterize(svg, size) {
  const image = new Image();
  image.src = svgDataURL(svg);
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  canvas.getContext('2d').drawImage(image, 0, 0, size, size);
  return canvas.toDataURL('image/png');
}
