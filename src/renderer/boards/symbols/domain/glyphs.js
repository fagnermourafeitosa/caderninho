// Generic symbols drawn by Caderninho: SVG bodies on a 24-unit grid, stroked in ink by symbol-svg.js.
// The markup is constant app data, never user content. To add a glyph, add one entry and name it in catalog.js.
const GLYPHS = {
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c.6-4 3.6-6.5 7.5-6.5s6.9 2.5 7.5 6.5"/>',
  browser: '<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M2.5 8.5h19"/><path d="M5.5 6.25h.01M8 6.25h.01M10.5 6.25h.01" stroke-width="2"/>',
  mobile: '<rect x="6.5" y="2.5" width="11" height="19" rx="2"/><path d="M10.5 18.5h3"/>',
  component: '<rect x="6" y="4" width="14" height="16" rx="1.5"/><rect x="3.5" y="7.5" width="5" height="3" rx=".5"/><rect x="3.5" y="13.5" width="5" height="3" rx=".5"/>',
  service: '<rect x="3.5" y="3.5" width="17" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="17" height="7" rx="1.5"/><path d="M7 7h.01M7 17h.01" stroke-width="2.2"/><path d="M11 7h6M11 17h6"/>',
  gateway: '<path d="M3 4v16M21 4v16"/><path d="M7 8h8M12 5l3 3-3 3"/><path d="M17 16H9M12 13l-3 3 3 3"/>',
  balancer: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="12" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5v9M10.8 7.2L6.2 16.8M13.2 7.2l4.6 9.6"/>',
  rpc: '<rect x="2.5" y="7" width="6" height="10" rx="1.2"/><rect x="15.5" y="7" width="6" height="10" rx="1.2"/><path d="M8.5 10h7M13 7.5l2.5 2.5-2.5 2.5"/><path d="M15.5 14h-7M11 11.5L8.5 14l2.5 2.5"/>',
  scheduler: '<circle cx="12" cy="13" r="8"/><path d="M12 8.5V13l3 2"/><path d="M9.5 2.5h5M12 2.5V5"/>',
  database: '<ellipse cx="12" cy="5.5" rx="7.5" ry="3"/><path d="M4.5 5.5v13c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-13"/><path d="M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>',
  cache: '<ellipse cx="10" cy="5.5" rx="6.5" ry="2.6"/><path d="M3.5 5.5v12c0 1.4 2.9 2.6 6.5 2.6"/><path d="M16.5 5.5V10"/><path d="M3.5 11.5c0 1.4 2.9 2.6 6.5 2.6"/><path d="M17.5 11.5l-3.5 5h3.5l-1 4.5 3.5-5.5h-3.5z"/>',
  bucket: '<ellipse cx="12" cy="5.5" rx="8" ry="2.8"/><path d="M4 5.5l2 13.2c.2 1.5 2.8 2.8 6 2.8s5.8-1.3 6-2.8l2-13.2"/>',
  queue: '<path d="M2.5 7h19v10h-19z"/><path d="M7.5 7v10M12 7v10M16.5 7v10"/><path d="M19 3.5l2.5 2"/>',
  topic: '<rect x="2.5" y="9" width="7" height="6" rx="1.2"/><path d="M9.5 12h3M12.5 12l3-6.5h3M12.5 12h6M12.5 12l3 6.5h3"/><path d="M18.5 5.5h.01M18.5 12h.01M18.5 18.5h.01" stroke-width="3"/>',
  idp: '<path d="M12 2.5l7.5 3v6c0 4.8-3.2 8.4-7.5 10-4.3-1.6-7.5-5.2-7.5-10v-6z"/><circle cx="12" cy="10" r="2.2"/><path d="M12 12.2v4.3M12 14.5h1.8"/>',
  agent: '<rect x="4.5" y="7" width="15" height="11" rx="3"/><path d="M12 7V4M10.5 3.5h3"/><path d="M9 12h.01M15 12h.01" stroke-width="2.4"/><path d="M9.5 15h5M2.5 11v3M21.5 11v3"/>',
  llm: '<path d="M12 3c.8 4.6 2.4 6.2 7 7-4.6.8-6.2 2.4-7 7-.8-4.6-2.4-6.2-7-7 4.6-.8 6.2-2.4 7-7z"/><path d="M18.5 15.5c.3 1.8.9 2.4 2.7 2.7-1.8.3-2.4.9-2.7 2.7-.3-1.8-.9-2.4-2.7-2.7 1.8-.3 2.4-.9 2.7-2.7z"/>',
  cloud: '<path d="M7 19h10.5a4 4 0 0 0 .6-8 6 6 0 0 0-11.4-1.6A4.8 4.8 0 0 0 7 19z"/>',
};

module.exports = { GLYPHS };
