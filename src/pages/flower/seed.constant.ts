import { messages } from '../../units/flower/model/messages.constant.ts'
// Latitude curves of a teardrop. The small arcs close together at both poles.
const languages = ['en', 'ru', 'hy', 'fr']
export const seedLines = Array.from({ length: 12 }, (_, i) => {
  const lang = languages[i % 4]
  const line = messages.find((m) => m.lang === lang)!.text
  const lat = (i % 2 ? 1 : -1) * Math.sin((Math.floor(i / 2) + 0.5) * 0.238)
  const margin = Math.abs(lat) ** 2.4
  const start = 26 + 74 * margin,
    end = 413 - 125 * margin
  let path = '',
    width = 0,
    last = 0
  const size = 17.6 - 10 * margin
  for (let j = 0; j <= 64; j++) {
    const x = start + ((end - start) * j) / 64
    const t = (x - 226) / 216
    const y =
      143 +
      lat * 111 * Math.sqrt(1 - t * t) * (1 - 0.29 * t) +
      Math.sin(t * 3) * 10 +
      size * 0.32
    path += (j ? ' L' : 'M') + x.toFixed(2) + ',' + y.toFixed(2)
    if (j) width += Math.hypot((end - start) / 64, y - last)
    last = y
  }
  const text =
    i < 4 || i >= 10
      ? line
      : line +
        ' · ' +
        messages.find((m) => m.lang === languages[(i + 2) % 4])!.text
  return {
    lang,
    path,
    width,
    size,
    text,
    id: 'strand-' + i,
    opacity: 1 - 0.42 * margin,
  }
})
