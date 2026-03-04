// ============================================
// Service Worker Registration
// ============================================

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => {
        console.log('Service Worker registado:', reg.scope);
      })
      .catch(err => {
        console.warn('Service Worker falhou:', err);
      });
  });
}
