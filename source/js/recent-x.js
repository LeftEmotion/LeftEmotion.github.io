(() => {
  const feed = document.getElementById('recent-x');
  if (!feed) return;
  for (const img of feed.querySelectorAll('.rx-media img')) {
    const fallback = () => {
      const link = img.closest('a');
      if (!link) return;
      link.classList.add('rx-failed');
      link.textContent = link.classList.contains('rx-video') ? '在 X 查看视频 ↗' : '在 X 查看图片 ↗';
    };
    img.addEventListener('error', fallback, { once: true });
    if (img.complete && !img.naturalWidth) fallback();
  }
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'rx-lightbox';
  dialog.setAttribute('aria-label', '推文图片');
  const full = new Image();
  const close = document.createElement('button');
  close.type = 'button';
  close.setAttribute('aria-label','关闭图片');
  close.textContent = '×';
  dialog.append(full,close);
  document.body.append(dialog);
  dialog.addEventListener('click', () => dialog.close());
  feed.addEventListener('click', event => {
    const photo = event.target.closest('.rx-photo');
    if (!photo || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button) return;
    const img = photo.querySelector('img');
    if (!img || !img.naturalWidth) return;
    event.preventDefault();
    full.alt = img.alt;
    full.referrerPolicy = 'no-referrer';
    full.src = img.currentSrc || img.src;
    dialog.showModal();
    const larger = new URL(full.src);
    if (larger.searchParams.get('name') === 'medium') {
      larger.searchParams.set('name','large');
      const probe = new Image();
      probe.referrerPolicy = 'no-referrer';
      probe.onload = () => { if (dialog.open && full.src === img.src) full.src = probe.src; };
      probe.src = larger.href;
    }
  });
})();
