// loc.ani (拌饭) • 12 frames, 4/60 s per frame, hotspot (0, 0).
// Click and drag: CialloKing/ba-click-fx 1.3.15, the author's web renderer.
const fine = matchMedia('(any-pointer: fine)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const sprite = new Image();
sprite.alt = '';
sprite.hidden = true;
sprite.draggable = false;
sprite.setAttribute('aria-hidden', 'true');
sprite.id = 'mythra-pointer';
sprite.src = new URL('./loc.png', import.meta.url).href;
let loaded = false;
let fx;
let generation = 0;
const native = 'input,textarea,select,[contenteditable]:not([contenteditable="false"]),iframe,video,audio,[disabled],[aria-disabled="true"],[data-native-cursor]';

function hide() {
  root.classList.remove('mythra-pointing');
}
function move(event) {
  if (!loaded || !fine.matches || reduced.matches || event.pointerType !== 'mouse' ||
      event.target.closest?.(native) || document.pointerLockElement) {
    hide();
    return;
  }
  sprite.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)';
  root.classList.add('mythra-pointing');
}
sprite.decode().then(() => {
  if (sprite.naturalWidth !== 768 || sprite.naturalHeight !== 64) return;
  document.body.append(sprite);
  loaded = true;
}).catch(() => {}); // Keep the system cursor if the asset is missing.
const passive = {capture: true, passive: true};
for (const type of ['pointermove','pointerover','pointerdown']) {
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
