import { messages } from './messages.constant.ts'
const languages = ['en', 'ru', 'hy', 'fr']
export const seedLines = Array.from({ length: 32 }, (_, i) =>
  messages.find((m) => m.lang === languages[i % 4])!,
)
