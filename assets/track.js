(function () {
  try {
    if (window.__wopaTracked) return;
    var host = window.location.hostname || '';
    if (!/^https?:$/.test(window.location.protocol)) return;
    if (/^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(host)) return;
    if (/(^|;\s*)wopa_no_track=1(;|$)/.test(document.cookie || '')) return;
    window.__wopaTracked = true;
    var api = 'https://api.wopaai.com/api/v1/site/visit';
    var payload = JSON.stringify({
      path: window.location.pathname || '/',
      referrer: document.referrer || ''
    });
    if (navigator.sendBeacon) {
      var blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' });
      if (navigator.sendBeacon(api, blob)) return;
    }
    fetch(api, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: payload
    }).catch(function () {});
  } catch (e) {}
})();
