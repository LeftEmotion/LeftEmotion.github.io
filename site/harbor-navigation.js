// Runs in the head, before the browser takes the incoming snapshot.
(() => {
  const home = url => url.pathname === '/' || url.pathname === '/index.html';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const returning = (from, to) => from && from.origin === to.origin &&
    !home(from) && home(to) && !to.hash && !reduced.matches;

  // Let the browser own the navigation, including back/forward and cancellations.
  window.addEventListener('pageswap', event => {
    if (!event.viewTransition) return;
    const dest = event.activation?.entry?.url;
    if (!dest || !returning(location, new URL(dest))) event.viewTransition.skipTransition();
  });

  if (!home(location)) return;
  function reveal(transition) {
    const activation = window.navigation?.activation;
    const from = activation?.from?.url || document.referrer;
    const enter = activation?.navigationType !== 'reload' &&
      returning(from && new URL(from), location);
    if (!enter) transition?.skipTransition();
    document.documentElement.classList.toggle('harbor-fade', !!enter && !transition);
  }
  if ('onpagereveal' in window) {
    window.addEventListener('pagereveal', event => reveal(event.viewTransition));
  } else {
    reveal(null);
  }
})();
