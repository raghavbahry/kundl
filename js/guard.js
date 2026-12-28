/* Runs before everything else, in the plainest JavaScript, so that a very old browser or a lost file gets a message and not a blank page. */
(function () {
  var fail = function (t) { var s = document.getElementById('stop'); if (window.kundl || !s) return; document.getElementById('stopWhy').textContent = t; s.removeAttribute('hidden'); };
  document.getElementById('reload').onclick = function () { location.reload(); };
  if (!('noModule' in document.createElement('script')) || !window.HTMLDialogElement || !Array.prototype.at || !window.ResizeObserver) { fail('This browser is too old to run it. Update your browser or phone, or open this page in another browser.'); return; }
  document.querySelector('script[type=module]').onerror = function () { fail('Part of it did not load. Check your connection, then reload.'); };
  setTimeout(function () { fail('It is taking too long to load. Check your connection, then reload.'); }, 20000);
})();
