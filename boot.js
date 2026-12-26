// Hors connexion, conservation des données et clavier de l'iPhone.
(function () {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then(function (r) {
      document.addEventListener('visibilitychange', function () { if (!document.hidden) r.update().catch(function () {}); });
    }).catch(function () {});
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  var v = window.visualViewport, root = document.getElementById('root');
  if (!v) return;
  // iOS pose le clavier par-dessus la page : on réduit l'écran pour garder le champ et les boutons visibles.
  // Les panneaux sont hors de #root : iOS les fait défiler lui-même.
  function fit() {
    var a = document.activeElement, typing = a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && root.contains(a);
    var keyboard = v.scale === 1 && window.innerHeight - v.height > 120;
    if (typing && keyboard) { root.style.setProperty('--visible', v.height + 'px'); window.scrollTo(0, 0); }
    else { root.style.removeProperty('--visible'); if (!keyboard) window.scrollTo(0, 0); }
  }
  v.addEventListener('resize', fit);
  document.addEventListener('focusout', function () { setTimeout(fit, 100); });
})();
