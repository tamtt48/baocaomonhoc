/* Safe CDN fallback loader for Chart.js and SheetJS (no document.write) */
(function () {
  'use strict';

  function loadScript(src) {
    var script = document.createElement('script');
    script.src = src;
    script.defer = true;
    document.head.appendChild(script);
  }

  if (typeof window.Chart === 'undefined') {
    loadScript('https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js');
  }
  if (typeof window.XLSX === 'undefined') {
    loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  }
})();
