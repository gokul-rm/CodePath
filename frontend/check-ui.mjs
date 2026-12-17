import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  if (!/^\/(?:(?:index|spring)\.html|assets\/[\w.-]+)$/.test(path)) {
    res.writeHead(404).end()
    return
  }
  res.setHeader(
    'content-type',
    path.endsWith('.js')
      ? 'text/javascript'
      : path.endsWith('.css')
        ? 'text/css'
        : path.endsWith('.html')
          ? 'text/html'
          : path.endsWith('.png')
            ? 'image/png'
            : 'application/octet-stream',
  )
  const spring = ['/spring.html', '/assets/main.css', '/assets/main.js'].includes(path)
  const file = spring
    ? '../backend/src/main/resources/static' + path.replace('/spring.html', '/index.html')
    : 'dist-local' + path
  fs.createReadStream(resolve(file))
    .on('error', () => res.writeHead(404).end())
    .pipe(res)
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: 1380, height: 920 },
    reducedMotion: 'no-preference',
    colorScheme: 'dark',
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.setDefaultTimeout(10000)
  await page.route(/^https:\/\//, (route) => route.abort())
  const base = 'http://127.0.0.1:' + server.address().port + '/index.html'
  const snap = async (name) => {
    if (!process.env.CODEPATH_SCREENSHOTS) return
    await page.waitForTimeout(650)
    await page.screenshot({ path: resolve(process.env.CODEPATH_SCREENSHOTS, name + '.png') })
  }
  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = async (name) => btn(name).click()
  await page.goto(base)
  await click('Settings')
  await click('White')
  await click('Clay')
  await page.getByRole('switch', { name: 'Compact lists' }).click()
  await page.getByRole('switch', { name: 'Reduce motion' }).click()
  await page.reload()
  await page.getByRole('heading', { name: 'Appearance' }).waitFor()
  assert.deepEqual(
    await page.evaluate(() => {
      const { theme, tone, density, motion } = document.documentElement.dataset
      return [theme, tone, density, motion]
    }),
    ['light', 'clay', 'compact', 'reduced'],
  )
  await snap('preferences')
  await click('Company prep')
  await page.getByLabel('Filter by topic').selectOption({ index: 1 })
  const candidate = page.locator('.companyList .lcRow').first()
  await candidate.getByRole('button', { name: /^Save / }).click()
  await page.reload()
  await click('Saved 1')
  assert.equal(await page.locator('.companyList .lcRow').count(), 1)
  await click('Saved 1')
  await page.getByLabel('Sort questions').selectOption('difficulty')
  await click('Pick a question')
  await page.getByText('Your pick').waitFor()
  await click('Dismiss')
  await click('Settings')
  await click('Restore defaults')
  await page.emulateMedia({ colorScheme: 'light' })
  await page.locator('html[data-theme="light"]').waitFor({ state: 'attached' })
  await click('Company prep')
  await page.getByRole('heading', { name: /shortlist/ }).waitFor()
  await snap('companies-white')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.locator('html[data-theme="dark"]').waitFor({ state: 'attached' })
  await snap('companies-black')
  await click('Daily practice')
  console.log(
    'System theme, accent, compact view, reduced motion, saved questions and topic filters passed',
  )
  await click('Find 7')
  await page.getByText('Index 2 found').waitFor()
  await snap('path')
  await click('Explore in Code Space')
  await page.getByText('Target 7', { exact: true }).waitFor()
  await click('Pause')
  await click('Code')
  await click('Steps')
  const steps = page.getByLabel('Execution history').getByRole('button')
  assert.ok((await steps.count()) > 5)
  await steps.last().click()
  await page.getByText('The answer is index 2').first().waitFor()
  await snap('steps')
  await click('Source')
  await page.locator('.spaceListing button').first().click()
  await click('Close source code')
  await click('Paste code')
  await page.getByLabel('Code to visualise').fill('function sum(a,b) { return a+b; }')
  await page.getByLabel('Function inputs').fill('{"a":8,"b":5}')
  await click('Visualise code')
  await click('Jump to result')
  await page.getByRole('heading', { name: 'Return 13' }).waitFor()
  await click('Flowchart')
  await click('Back to CodePath')
  console.log(
    'Trace preview, selected target, timeline, line jumps, custom inputs and flowchart passed',
  )
  await btn('Search workspace').waitFor()
  await page.keyboard.press('Control+k')
  const search = page.getByLabel('Find pages or problems')
  await search.fill('mock')
  await page.keyboard.press('Enter')
  await page.getByRole('heading', { name: 'Mock interviews' }).waitFor()
  await snap('mock')
  await click('Start round')
  await click('Next')
  await click('Go to unanswered #1')
  for (let i = 0; i < 5; i++) {
    await page.getByRole('radio').first().check()
    await click(i === 4 ? 'Submit answers' : 'Next')
  }
  await page.getByText('Session complete').waitFor()
  const missed = page.getByRole('button', { name: /^Missed ·/ })
  if (await missed.count()) {
    await missed.click()
    assert.equal(await page.locator('.reviewAnswer .ok').count(), 0)
    await click('All answers')
    assert.equal(await page.locator('.reviewAnswer').count(), 5)
  }
  await click('Done')
  await page.getByText('Attempts', { exact: true }).waitFor()
  console.log('Keyboard search, interview submission and saved result passed')
  await click('Light mode')
  await click('Code Space')
  await btn('Edit code and inputs').waitFor()
  await snap('space-white')
  await click('Help and settings')
  await page.getByLabel('Show landscape').uncheck()
  await click('Close help')
  assert.equal(await page.locator('.nightSky').count(), 0)
  await click('Back to CodePath')
  await click('My problems')
  await click('Add problem')
  await page.getByLabel('Problem title').fill('Two Sum')
  await click('Save problem')
  await page.locator('.problem').getByText('Two Sum', { exact: true }).waitFor()
  await page.getByLabel('Sort saved problems').selectOption('due')
  await click('Bookmarks')
  await click('Reset filters')
  await click('Bookmark problem')
  await click('Bookmarks')
  await page.locator('.problem').getByText('Two Sum', { exact: true }).waitFor()
  await page.reload()
  await click('Daily practice')
  await page.locator('.chart button').last().click()
  await page.getByText(/1 saved · 0 reviews · 1 assessments/).waitFor()
  await snap('light')
  console.log('Library, filters, persistence, light mode and activity passed')
  await page.setViewportSize({ width: 360, height: 800 })
  await snap('small-dashboard')
  await click('Mock')
  await page.getByRole('button', { name: /SQL practice/ }).click()
  await click('Start round')
  await page.getByRole('dialog').getByText('SQL practice', { exact: true }).waitFor()
  await snap('session')
  page.once('dialog', (d) => d.accept())
  await click('End session')
  await click('Dark mode')
  await click('Space')
  await click('Code')
  await click('Steps')
  await steps.last().click()
  assert.equal(await page.locator('.filmDrawer').count(), 0)
  await click('Back to CodePath')
  await click('Connect LeetCode')
  await page.getByText('Build my study plan', { exact: true }).waitFor()
  await click('Back to my workspace')
  console.log('Mobile round picker, source drawer and setup passed')
  for (const mode of ['dark', 'light']) {
    if (mode === 'light') await click('Light mode')
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 850 })
      for (const id of [
        'dashboard',
        'interview',
        'library',
        'companies',
        'analytics',
        'revision',
        'quiz',
        'daily',
        'plan',
        'roadmap',
        'settings',
        'leetcode',
        'space',
      ]) {
        await page.goto(base + '#' + id)
        await page
          .locator(id === 'space' ? '.cinema' : 'aside .selected')
          .first()
          .waitFor({ state: 'attached' })
        await page.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
        )
        if (width === 390 && id === 'companies') await snap('companies-mobile-' + mode)
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        )
        if (overflow > 1) errors.push(id + ': ' + width + ' overflow ' + overflow)
      }
    }
    await page.goto(base + '#dashboard')
    await btn('Search workspace').waitFor()
  }
  console.log('130 responsive layouts checked', errors)
  for (const file of [
    '../CodePath-Prep.html',
    '../CodePath-Space.html',
    '../extension/dashboard.html',
  ]) {
    await page.goto(pathToFileURL(resolve(file)).href)
    await page.locator(file.includes('Space') ? '.cinema' : '.nightPanel').waitFor()
    console.log(file, await page.locator('h1').first().innerText())
  }
  await page.goto(new URL('/spring.html', base).href)
  await page.getByRole('heading', { name: 'Welcome back' }).waitFor()
  await click('New here? Create an account')
  await page.getByLabel('Full name').waitFor()
  await snap('auth')
  console.log('Spring client login and registration screens passed over HTTP')
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(e)
  process.exitCode = 1
} finally {
  await browser.close()
  server.close()
}
