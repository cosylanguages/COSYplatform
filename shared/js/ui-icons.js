/**
 * Small inline icon set for signed-in surfaces. Decorative only: every glyph is
 * aria-hidden, so the adjacent text always carries the meaning.
 */
(function () {
  'use strict';

  var PATHS = {
    clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
    moon: 'M20 14a8 8 0 11-10-10 7 7 0 0010 10z',
    clipboard: 'M9 4h6v3H9zM7 6H5v15h14V6h-2M9 14l2 2 4-4',
    'calendar-x': 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M10 14l4 4M14 14l-4 4',
    ellipsis: 'M6 12h.01M12 12h.01M18 12h.01',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    check: 'M5 12l5 5 9-10'
  };

  function svg(name, className) {
    var d = PATHS[name] || PATHS.check;
    return '<svg class="' + (className || 'cosy-icon') + '" width="18" height="18" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>';
  }

  window.CosyIcons = { svg: svg, paths: PATHS };
})();
