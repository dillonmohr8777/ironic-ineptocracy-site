// All code lives in playable/. Only this build step embeds the media and the runtime.
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const root = fileURLToPath(new URL('../', import.meta.url))
const read = (path) => readFile(resolve(root, path))
const textures = ['bark', 'border', 'paver', 'road', 'turf', 'wall'].flatMap((id) => [
  id + '.webp',
  id + '-N.webp',
])
const foliage = ['leaves', 'spray'].flatMap((id) => [id + '-alpha.webp', id + '-diff.webp'])
export const assets = [
  ...textures,
  ...foliage,
  'brickwork.webp',
  'faces.webp',
  'curls.webp',
  'cloth.webp',
  'weathered.webp',
  'coast.webp',
  'downpour.webp',
  'inland.webp',
  'courtyard.hdr',
].sort()

export async function bundleGame({ qa = false } = {}) {
  const {
    outputFiles: [js],
  } = await build({
    absWorkingDir: root,
    entryPoints: ['playable/field.js'],
    bundle: true,
    write: false,
    minify: !qa,
    loader: { '.bin': 'binary' },
    target: ['safari17', 'chrome115'],
    define: { __QA__: String(qa) },
    legalComments: 'inline',
  })
  const pack = {}
  for (const filename of assets) {
    const bytes = await read('playable/surfaces/' + filename)
    assert.equal(bytes.toString('ascii', 0, 4), filename.endsWith('.hdr') ? '#?RA' : 'RIFF', filename)
    pack[filename] = bytes.toString('base64')
  }
  const license = (await read('node_modules/three/LICENSE')).toString()
  const shell = (await read('playable/field.html')).toString()
  const markup = '<script type="application/json" id="materials">' + JSON.stringify(pack) + '</script>'
  const code = '<script>\n' + js.text.replace(/<\/script/gi, '<\\/script') + '\n</script>'
  const html = shell.replace('<!--bundle-->', () => markup + code + '\n<!--Three.js\n' + license + '-->')
  assert.ok(html.includes('id="materials"') && !html.includes('<!--bundle-->'))
  assert.equal(html.includes('window.playtest'), qa)
  return html
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const html = await bundleGame()
  const dir = resolve(root, 'public/playable')
  await mkdir(dir, { recursive: true })
  await writeFile(resolve(dir, 'worlds.html'), html)
  console.log(
    'Packaged both playable worlds with ' +
      assets.length +
      ' surfaces, ' +
      Buffer.byteLength(html) +
      ' bytes.',
  )
}
