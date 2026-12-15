import { memo } from 'react'
import { particles } from './particles.util'
import s from './flower.module.css'
export const Dust = memo(function Dust() {
  return (
    <div className={s.dust} aria-hidden="true">
      {particles.map(({ style, char }, i) => (
        <span key={i} style={style}>
          {char}
        </span>
      ))}
    </div>
  )
})
