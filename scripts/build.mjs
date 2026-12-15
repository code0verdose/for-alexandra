import { build } from 'esbuild'
import { mkdir, writeFile } from 'node:fs/promises'
const result = await build({
  entryPoints: ['src/app/main.tsx'],
  bundle: true,
  minify: true,
  write: false,
  outdir: 'dist',
  loader: { '.webp': 'dataurl', '.bin': 'binary' },
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'inline',
  target: 'es2022',
})
const asset = (ext) => result.outputFiles.find((f) => f.path.endsWith(ext)).text
const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#020309"><title>Alexandra ♡</title><meta name="description" content="Пион из признаний в любви."><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ctext y='27' font-size='27'%3E🌸%3C/text%3E%3C/svg%3E"><style>${asset('.css')}</style></head><body><div id="root"></div><noscript>Для просмотра пиона включите JavaScript.</noscript><script>${asset('.js').replaceAll('</script', '<\\/script')}</script></body></html>`
await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', html)
