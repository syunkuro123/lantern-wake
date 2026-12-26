import { readFileSync as read, writeFileSync as save } from 'node:fs'
import { build } from 'esbuild'
import { loadDefaultJapaneseParser } from 'budoux'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
const here = dirname(fileURLToPath(import.meta.url))
const parser = loadDefaultJapaneseParser()
export async function bundle(recorder = '', path = join(here, 'index.html')) {
  const main = read(join(here, 'main.js'), 'utf8')
  const phrases = Object.fromEntries(
    [...main.matchAll(/'([^']*[ぁ-鶴][^']*)'/g)]
      .map((m) => [m[1], parser.parse(m[1])])
      .filter(([s]) => s.length < 70 && !s.includes('\n')),
  )
  const { outputFiles } = await build({
    stdin: {
      contents: main.replace('__RECORDER__', () => recorder),
      resolveDir: here,
      sourcefile: 'main.js',
    },
    define: { __FILM__: String(!!recorder), __PHRASES__: JSON.stringify(phrases) },
    platform: 'browser',
    bundle: true,
    loader: { '.mp3': 'dataurl', '.jpg': 'dataurl' },
    target: 'es2020',
    minify: true,
    write: false,
    legalComments: 'inline',
  })
  const html = read(join(here, 'shell.html'), 'utf8').replace('/*GAME*/', () =>
    outputFiles[0].text.replace(/<\/script/gi, '<\\/script'),
  )
  save(path, html)
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await bundle()
