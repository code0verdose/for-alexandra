import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const url =
  process.env.SITE_URL || pathToFileURL(process.cwd() + '/dist/index.html').href
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(6000)
  const errors = [],
    requests = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', (req) => {
    if (!req.url().startsWith('data:')) requests.push(req.url())
  })
  await page.clock.install()
  await page.goto(url)
  const art = page.getByRole('img')
  const seed = page.locator('canvas[data-stage="seed"]')
  const letters = page.locator('canvas[data-stage="letters"]')
  await letters.waitFor()
  const fallingLetters = () =>
    page.evaluate(
      () =>
        document.getAnimations().filter((animation) => {
          const effect = animation.effect
          return (
            effect instanceof KeyframeEffect &&
            effect
              .getKeyframes()
              .some(
                (frame) =>
                  frame.transform &&
                  new DOMMatrix(frame.transform).m42 > innerHeight * 0.9,
              )
          )
        }).length,
    )
  assert.equal(await fallingLetters(), 0)
  assert.equal(await page.getByRole('button').count(), 0)
  assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1)
  assert.equal(await page.getByRole('main').count(), 1)
  const pose = () => art.getAttribute('data-view')
  const initial = await pose()
  await page.mouse.move(710, 320)
  await page.mouse.down()
  await page.mouse.move(841, 377, { steps: 3 })
  await page.mouse.up()
  assert.notEqual(await pose(), initial)
  await art.focus()
  await page.keyboard.press('+')
  await page.waitForFunction(
    () => +document.querySelector('canvas').dataset.zoom > 1,
  )
  assert.equal(await letters.count(), 1)
  assert.equal(await page.locator('svg textPath').count(), 0)
  assert.match(
    await page.locator('li[lang="hy"]').textContent(),
    /Ես քեզ սիրում եմ/,
  )
  await page.keyboard.press('Home')
  for (const [step, stage] of [
    [6200, 'words'],
    [3300, 'phrases'],
    [4200, 'wrapping'],
    [4600, 'seed'],
    [8200, 'growth'],
    [41500, 'bud'],
  ]) {
    await page.clock.fastForward(step)
    await page.waitForSelector('canvas[data-stage="' + stage + '"]')
  }
  await page.keyboard.press('End')
  await page.waitForSelector('canvas[data-stage="flower"]')
  await seed.first().waitFor({ state: 'detached' })
  assert.ok((await fallingLetters()) > 0)
  const resting = await pose()
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(
    (before) => document.querySelector('canvas').dataset.view !== before,
    resting,
  )
  await page.keyboard.press('-')
  await page.waitForFunction(
    () => document.querySelector('canvas').dataset.zoom === '0.82',
  )
  await page.keyboard.press('Home')
  await page.mouse.wheel(0, -280)
  await page.waitForFunction(
    () => +document.querySelector('canvas').dataset.zoom > 1,
  )
  await page.keyboard.press('Home')
  await art.dblclick()
  await page.waitForFunction(
    () => document.querySelector('canvas').dataset.zoom === '6',
  )
  await page.keyboard.press('Home')
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  const results = await page.evaluate(async () =>
    (await window.axe.run()).violations.map((v) => [
      v.id,
      v.nodes.map((n) => n.target),
    ]),
  )
  assert.deepEqual(results, [])
  assert.deepEqual(errors, [])
  assert.equal(requests.length, 1)
  process.stdout.write(
    'Clean frame, continuous drag, zoom, keyboard, landmarks, axe and network OK\n',
  )
} finally {
  await browser.close()
}
