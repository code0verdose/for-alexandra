let seed = 921
const random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const chars = Array.from('A♡а愛x.*♡яe+나·v♡Aल.✧хА*°oآ心a+')
export const particles = Array.from({ length: 255 }, (_, i) => {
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
      width: small ? 1 + sz ** 4 * 2 : undefined,
      height: small ? 1 + sz ** 4 * 2 : undefined,
      color: i % 3 ? '#ffa7bd' : '#ffcf99',
      animationDelay: -random() * 24 + 's',
      transform: 'rotate(' + (random() - 0.5) * 68 + 'deg)',
      filter: sz > 0.94 ? 'blur(1.2px)' : undefined,
    },
  }
})
