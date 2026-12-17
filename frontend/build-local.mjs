import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))

// The extension, Spring resources and optional downloads use the same Tailwind
// pipeline as Vite. Inline fonts and illustrations for the offline bundles.
import { build } from 'esbuild'
import postcss from 'postcss'
import plugins from './postcss.config.js'
import tailwind from 'tailwindcss'
import autoprefixer from 'autoprefixer'

const styles = postcss([
  tailwind(plugins.plugins.tailwindcss),
  autoprefixer(plugins.plugins.autoprefixer),
])
const tw = await styles.process(await readFile('src/tailwind.css', 'utf8'), {
  from: 'src/tailwind.css',
})
for (const [entry, outfile] of [
  ['preview', '../extension/app.js'],
  ['main', '../backend/src/main/resources/static/assets/main.js'],
]) {
  await build({
    entryPoints: ['src/' + entry + '.jsx'],
    outfile,
    bundle: true,
    minify: true,
    loader: { '.woff2': 'dataurl', '.woff': 'dataurl', '.png': 'dataurl' },
    plugins: [
      {
        name: 'tailwind',
        setup(build) {
          build.onLoad({ filter: /[\\/]tailwind\.css$/ }, () => ({
            contents: tw.css,
            loader: 'css',
          }))
        },
      },
    ],
  })
}

const js = (await readFile('../extension/app.js', 'utf8')).replace(/<\/script/gi, '<\\/script')
const css = await readFile('../extension/app.css', 'utf8')
const notices = (await readFile('../THIRD-PARTY-NOTICES.txt', 'utf8')).replaceAll('--', '- -')
const template = await readFile('../extension/dashboard.html', 'utf8')
const standalone = template
  .replace('<link rel="stylesheet" href="app.css">', () => '<style>' + css + '</style>')
  .replace(
    '<script src="app.js"></script>',
    () => '<script>' + js + '</script><!-- ' + notices + ' -->',
  )
await writeFile('../CodePath-Prep.html', standalone)
await writeFile(
  '../CodePath-Space.html',
  standalone
    .replace('<body>', '<body data-start="space">')
    .replace('<title>CodePath | Daily practice</title>', '<title>Code Space · CodePath</title>'),
)
