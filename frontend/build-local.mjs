import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))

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
await writeFile('../CodePath-Space.html', standalone.replace('<body>', '<body data-start="space">').replace('<title>CodePath | Daily practice</title>', '<title>Code Space · CodePath</title>'))
