import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
import { messages } from '../src/units/flower/model/messages.constant.ts'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const data = await page.evaluate((messages) => {
    const sheet = document.createElement('canvas')
    sheet.width = 4096
    sheet.height = 2048
    const c = sheet.getContext('2d')
    c.fillRect(0, 0, sheet.width, sheet.height)
    let k = 0
    const get = (i) => messages[i % messages.length]
    const pick = () => get(k++ * 53)
    const used = new Set()
    for (let row = 0; row < 32; row++) {
      const entries = [get([0, 1, 28, 0, 29, 1, 31, 0][row % 8])]
      for (let j = 0; j < 5; j++) entries.push(pick())
      entries.splice((row * 5) % 6, 0, entries.shift())
      let widths = entries.map(({ text }) => {
        c.font = 'bold 46px Menlo,monospace'
        const b = c.measureText(text)
        return [
          b.width + 48,
          Math.min(
            1,
            58 / (b.actualBoundingBoxAscent + b.actualBoundingBoxDescent),
          ),
        ]
      })
      c.save()
      c.scale(sheet.width / widths.reduce((s, [w]) => s + w, 0), 1)
      let x = 0
      entries.forEach(({ text, rtl, lang }, i) => {
        used.add(lang)
        const [width, scale] = widths[i]
        c.font = 'bold ' + 46 * scale + 'px Menlo,monospace'
        const b = c.measureText(text)
        c.direction = rtl ? 'rtl' : 'ltr'
        c.textAlign = 'center'
        c.fillStyle = '#fff'
        c.fillText(
          text,
          x + width / 2,
          row * 64 +
            32 +
            (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2,
        )
        c.beginPath()
        c.arc(x + width, row * 64 + 32, 4, 0, 2 * Math.PI)
        c.fill()
        x += width
      })
      c.restore()
    }
    if (used.size !== messages.length) throw Error('Incomplete atlas')
    return sheet.toDataURL('image/webp', 0.95).split(',')[1]
  }, messages)
  await writeFile('assets/words.webp', Buffer.from(data, 'base64'))
  process.stdout.write(messages.length + ' languages\n')
} finally {
  await browser.close()
}
