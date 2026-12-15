let seed = 921
const random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const chars = Array.from('A♡а愛x.*♡яe+나·v♡Aल.✧хА*°oآ心a+')
export const particles = Array.from({ length: 365 }, (_, i) => {
  const left = random() * 100,
    top = random() * 100,
    sz = random()
  const small = i >= chars.length
  return {
    char: small ? '' : chars[i],
    style: {
      left: left + '%',
      top: top + '%',
      opacity: small ? 0.18 + sz * 0.55 : 0.2 + sz * 0.54,
      fontSize: 8 + sz * 10 + 'px',
      width: small ? 0.78 + sz ** 5 * 1.65 : undefined,
      height: small ? 0.78 + sz ** 5 * 1.65 : undefined,
      color: small
        ? ['#c0d5ff', '#e1daff', '#ffe0ce', '#fff6dd'][i % 4]
        : i % 3
          ? '#f6abc5'
          : '#ffcf99',
      animationDelay: -random() * 24 + 's',
      transform: 'rotate(' + (random() - 0.5) * 68 + 'deg)',
      filter: sz > 0.977 ? 'blur(1.2px)' : undefined,
    },
  }
})

export const falling = Array.from('AաxЯeնևLаսJяրvлiԱe').map((char, i) => ({
  char,
  style: {
    left: 3 + ((i * 37) % 92) + '%',
    fontSize: 11 + ((i * 7) % 9) + 'px',
    color: ['#ffb5ce', '#ffd8a2', '#c9ceff'][i % 3],
    animationDuration: 15 + ((i * 5) % 13) + 's',
    animationDelay: -((i * 3.74) % 15) + 's',
  },
}))
