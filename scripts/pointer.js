// Keep the static site and rebuilt Hexo pages in sync.
hexo.extend.filter.register('after_render:html', html => {
  if (html.includes('/mouse-1222/pointer.js') || !html.includes('</body>')) return html;
  return html.replace('</head>', '<link rel="stylesheet" href="/mouse-1222/pointer.css?v=4">\n</head>')
    .replace('</body>', '<script type="module" src="/mouse-1222/pointer.js?v=3"></script>\n</body>');
}, 25);
