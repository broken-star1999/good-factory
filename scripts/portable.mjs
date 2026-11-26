import { mkdir, readFile, writeFile } from 'node:fs/promises'

const dist = new URL('../dist/', import.meta.url)
const output = new URL('../portable/', import.meta.url)
const html = await readFile(new URL('index.html', dist), 'utf8')
const scriptTag = html.match(/<script type="module" crossorigin src="([^"]+)"><\/script>/)
const styleTag = html.match(/<link rel="stylesheet" crossorigin href="([^"]+)">/)

if (!scriptTag || !styleTag) throw new Error('The Vite build must contain one JavaScript entry point and one CSS entry point.')

const [script, css, cover, cards, icon] = await Promise.all([
  readFile(new URL(scriptTag[1], dist), 'utf8'),
  readFile(new URL(styleTag[1], dist), 'utf8'),
  readFile(new URL('factory-cover.webp', dist), 'base64'),
  readFile(new URL('factory-cards.webp', dist), 'base64'),
  readFile(new URL('factory-icon.svg', dist), 'base64'),
])

const assets = [
  '<meta name="game-cover" content="data:image/webp;base64,' + cover + '">',
  '<meta name="game-cards" content="data:image/webp;base64,' + cards + '">',
].join('\n    ')

const bundled = html
  .replace('./factory-icon.svg', 'data:image/svg+xml;base64,' + icon)
  .replace(scriptTag[0], () => '<script type="module">\n' + script.replace(/<\/script/gi, '<\\/script') + '\n</script>')
  .replace(styleTag[0], () => '<style>\n' + css + '\n</style>')
  .replace('</head>', () => assets + '\n  </head>')

await mkdir(output, { recursive: true })
await writeFile(new URL('良率99.html', output), bundled)
