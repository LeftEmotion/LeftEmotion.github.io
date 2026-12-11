// Only the first index page receives the feed. Leave posts, archives and search alone.
const { renderFeed } = require('../lib/recent-x.cjs');
hexo.extend.filter.register('after_render:html', function (html, data) {
  if (data.path !== 'index.html' || html.includes('id="recent-x"')) return html;
  const posts = JSON.parse(require('node:fs').readFileSync(
    require('node:path').join(hexo.source_dir, '_data', 'recent-x.json'), 'utf8'));
  const marker = /<\/article>\s*<\/div>/g;
  const last = [...html.matchAll(marker)].at(-1);
  if (!last || !html.includes('index-card')) return html;
  const i = last.index + last[0].length;
  const feed = renderFeed(posts);
  if (!feed) return html;
  return (html.slice(0,i) + feed + html.slice(i)).replace('</head>',
    '<link rel="stylesheet" href="/css/recent-x.css">\n<script defer src="/js/recent-x.js"></script>\n</head>');
}, 20);
