import { readFile, writeFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const root = 'apps/web/dist/'
const loc = (process.env.SITE_URL || 'https://aceykn.github.io/PostAtlas').replace(/\/$/, '')
const pages = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter((x) => x.isFile())
  .map((x) =>
    (x.parentPath + '/' + x.name).replaceAll('\\', '/').split('dist/').pop().replace(/^\/+/, ''),
  )
  .sort()
const paths = pages.filter((x) => x.endsWith('index.html')).map((x) => x.replace('index.html', ''))
await writeFile(
  root + 'sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    paths.map((p) => '<url><loc>' + loc + '/' + p + '</loc></url>').join('') +
    '</urlset>',
)
const files = pages.filter((p) => !p.endsWith('.map') && p !== 'sw.js' && p !== 'sitemap.xml')
const hash = createHash('sha256')
for (const p of files) hash.update(await readFile(root + p))
const worker = await readFile('scripts/offline.js', 'utf8')
await writeFile(
  root + 'sw.js',
  worker
    .replace('/* VERSION */', JSON.stringify(hash.update(worker).digest('hex').slice(0, 16)))
    .replace('/* FILES */', JSON.stringify(files.map((s) => './' + s.replace('index.html', '')))),
)
