/**
 * Small inline icon set for signed-in surfaces. Decorative only: every glyph is
 * aria-hidden, so the adjacent text always carries the meaning.
 */
(function () {
  'use strict';

  var PATHS = {
    clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
    book: 'M4 4.5h5a3 3 0 013 3V20a2.5 2.5 0 00-2.5-2.5H4zM20 4.5h-5a3 3 0 00-3 3V20a2.5 2.5 0 012.5-2.5H20z',
    moon: 'M20 14a8 8 0 11-10-10 7 7 0 0010 10z',
    clipboard: 'M9 4h6v3H9zM7 6H5v15h14V6h-2M9 14l2 2 4-4',
    'calendar-x': 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M10 14l4 4M14 14l-4 4',
    ellipsis: 'M6 12h.01M12 12h.01M18 12h.01',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    key: 'M14 10a4 4 0 11-3 6.5L4 17v3H2v-3l7-7M16 8h.01',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
    check: 'M5 12l5 5 9-10',
    send: 'M21 3L3 10l7 3 3 7zM10 13l4-4',
    live: 'M12 12h.01M8.5 8.5a5 5 0 000 7M15.5 8.5a5 5 0 010 7M5.5 5.5a9 9 0 000 13M18.5 5.5a9 9 0 010 13'
  };

  function svg(name, className) {
    var d = PATHS[name] || PATHS.check;
    return '<svg class="' + (className || 'cosy-icon') + '" width="18" height="18" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>';
  }

  window.CosyIcons = { svg: svg, paths: PATHS };
})();
