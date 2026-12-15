import { memo } from 'react'
import { seedLines } from './seed.constant'
import s from './planting.module.css'
export const Planting = memo(function Planting() {
  return (
    <div className={s.intro} aria-hidden="true">
      <svg viewBox="0 0 450 288" className={s.seed}>
        <defs>
          {seedLines.map((line) => (
            <path key={line.id} id={line.id} d={line.path} />
          ))}
        </defs>
        <g>
          {seedLines.map(({ lang, text, width, id, opacity, size }) => (
            <text
              key={id}
              lang={lang}
              style={{ fontSize: size, opacity }}
              textAnchor="middle"
            >
              <textPath
                href={'#' + id}
                startOffset="50%"
                textLength={width}
                lengthAdjust="spacingAndGlyphs"
              >
                {text}
              </textPath>
            </text>
          ))}
        </g>
      </svg>
    </div>
  )
})
