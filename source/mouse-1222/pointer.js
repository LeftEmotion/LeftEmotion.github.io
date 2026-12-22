// loc.ani (拌饭) • 12 frames, 4/60 s per frame, hotspot (0, 0).
// Click and drag: CialloKing/ba-click-fx 1.3.15, the author's web renderer.
const fine = matchMedia('(any-pointer: fine)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const sprite = new Image();
sprite.alt = '';
sprite.width = 0;
sprite.draggable = false;
sprite.setAttribute('aria-hidden', 'true');
sprite.id = 'mythra-pointer';
sprite.src = new URL('./loc.png', import.meta.url).href;
let loaded = false;
let fx;
let generation = 0;
const native = 'input,textarea,select,[contenteditable]:not([contenteditable="false"]),iframe,video,audio,[disabled],[aria-disabled="true"],[data-native-cursor]';

// On navigation Chrome may not emit a new pointer event until the mouse moves.
// Transfer only the last same-tab link position, and consume it once.
const key = 'mythra:link-pointer';
let pending;
function takePosition() {
  try {
    const item = sessionStorage.getItem(key);
    if (!item) return;
    sessionStorage.removeItem(key);
    const {x, y, path, time, width, height} = JSON.parse(item);
    if (path === location.pathname && Date.now() - time < 5000 &&
        width === innerWidth && height === innerHeight &&
        Number.isFinite(x) && Number.isFinite(y)) return {x, y};
  } catch {} // Storage can be disabled. The CSS cursor still works.
}

window.addEventListener('click', event => {
  const link = event.target.closest?.('a[href]');
  if (!link || event.defaultPrevented || event.detail === 0 || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
      event.pointerType && event.pointerType !== 'mouse' ||
      link.target && link.target !== '_self' || link.hasAttribute('download') ||
      link.origin !== location.origin || link.pathname === location.pathname) return;
  try {
    sessionStorage.setItem(key, JSON.stringify({
      x: event.clientX, y: event.clientY, path: link.pathname, time: Date.now(),
      width: innerWidth, height: innerHeight
    }));
  } catch {}
});

function hide() {
  pending = undefined;
  root.classList.remove('mythra-pointing');
}
function move(event) {
  if (!fine.matches || reduced.matches || event.pointerType !== 'mouse' ||
      event.target.closest?.(native) || document.pointerLockElement) {
    hide();
    return;
  }
  if (!loaded) {
    pending = {x: event.clientX, y: event.clientY};
    return;
  }
  sprite.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)';
  root.classList.add('mythra-pointing');
}
sprite.decode().then(() => {
  if (sprite.naturalWidth !== 768 || sprite.naturalHeight !== 64) return;
  document.body.append(sprite);
  loaded = true;
  if (pending && !document.hidden) {
    const {x, y} = pending;
    pending = undefined;
    const target = document.elementFromPoint(x, y);
    if (target) move({clientX: x, clientY: y, target, pointerType: 'mouse'});
  }
}).catch(() => {}); // Keep the system cursor if the asset is missing.
const passive = {capture: true, passive: true};
for (const type of ['pointermove','pointerover','pointerdown','pointerup']) {
  document.addEventListener(type, move, passive);
}
document.addEventListener('pointerout', event => {
  if (!event.relatedTarget) hide();
}, passive);
for (const type of ['pointercancel','dragstart','visibilitychange','fullscreenchange','pointerlockchange']) {
  document.addEventListener(type, hide, passive);
}
window.addEventListener('blur', hide);
window.addEventListener('pagehide', hide);

async function syncEffects() {
  hide();
  const current = ++generation;
  if (!fine.matches || reduced.matches) {
    fx?.destroy();
    fx = undefined;
    return;
  }
  if (fx) return;
  try {
    const { BAClickFX } = await import('./ba-click-fx.js');
    if (generation !== current) return;
    fx = new BAClickFX({
      outputCompositing: 'browser-overlay',
      // Preserve blue on the light article background as well as dark banners.
      hostCompositing: 'source-over',
      hostCompositingSurface: 'dom-backdrop',
      clickEnabled: true,
      trailEnabled: true,
      trailAlways: false,
      touchAction: 'auto',
      inputFilter: event => event.pointerType === 'mouse' && !event.target?.closest?.(native),
    });
  } catch (error) {
    console.warn('Pointer effects unavailable', error);
  }
}
fine.addEventListener('change', syncEffects);
reduced.addEventListener('change', syncEffects);
syncEffects();
pending = takePosition();
