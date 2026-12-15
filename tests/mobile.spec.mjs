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
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  page.setDefaultTimeout(7500)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(url)
  const letters = page.locator('canvas[data-stage="letters"]')
  await letters.first().waitFor()
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth === innerWidth,
    ),
  )
  const client = await page.context().newCDPSession(page)
  const touch = (type, xs) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: xs.map((x, id) => ({ x, y: 348, id })),
    })
  await touch('touchStart', [155])
  await touch('touchMove', [200])
  await touch('touchEnd', [])
  await page.waitForFunction(
    () => document.querySelector('canvas').dataset.view !== '0,0',
  )
  await touch('touchStart', [170, 220])
  await touch('touchMove', [50, 340])
  await touch('touchEnd', [])
  await page.waitForFunction(
    () => +document.querySelector('canvas').dataset.zoom > 1,
  )
  assert.equal(await letters.count(), 1)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.reload()
  await letters.first().waitFor()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await page.waitForSelector('canvas[data-zoom="1"]')
  assert.equal(await letters.count(), 0)
  assert.equal(await page.locator('canvas[data-stage="flower"]').count(), 1)
  assert.equal(
    await page.evaluate(
      () =>
        document.getAnimations().filter((a) => a instanceof CSSAnimation)
          .length,
    ),
    0,
  )
  const sky = page.locator('canvas[aria-hidden="true"]').first()
  const skyFrame = () => sky.evaluate((c) => c.toDataURL())
  await page.waitForFunction(
    () =>
      document.querySelector('canvas[aria-hidden="true"]').width >= innerWidth,
  )
  const before = await skyFrame()
  await touch('touchStart', [240])
  await touch('touchMove', [325])
  await touch('touchEnd', [])
  await page.waitForFunction(
    () => document.querySelector('canvas').dataset.view !== '0,0',
  )
  assert.ok((await skyFrame()) !== before)
  await page.keyboard.press('Home')
  await page.waitForFunction(
    () => document.querySelector('canvas').dataset.view === '0,0',
  )
  assert.ok((await skyFrame()) === before)
  await page.evaluate(() =>
    document
      .querySelector('canvas')
      .dispatchEvent(new Event('webglcontextlost')),
  )
  await page.getByRole('alert').waitFor()
  await page.reload()
  await page.waitForSelector('canvas[data-zoom="1"]')
  assert.deepEqual(errors, [])
  process.stdout.write(
    'Touch, pinch, reload, reduced motion, WebGL loss and recovery OK\n',
  )
} finally {
  await browser.close()
}
