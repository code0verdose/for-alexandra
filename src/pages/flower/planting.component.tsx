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
      <div className={s.soil}>
        <svg viewBox="0 0 1280 240" preserveAspectRatio="none">
          <defs>
            <path
              id="hill"
              d="M-120 70 Q 80 75 230 50 T 520 31 Q 586 17 640 27 Q 714 20 787 38 Q 902 48 980 42 T 1370 67"
            />
          </defs>
          <use href="#hill" stroke="#1b0e13" strokeWidth="3" fill="#1b0e13" />
          <path fill="#1b0e13" d="M0 67 H1280 V240H0Z" />
          {Array.from({ length: 19 }, (_, i) => (
            <text
              key={i}
              opacity={0.92 - i * 0.045}
              transform={
                'translate(' + Math.sin(i * 22) * 49 + ' ' + i * 12 + ')'
              }
            >
              <textPath href="#hill">
                {[
                  '. · .:· . + ·. * . · : . ·· ·. ',
                  '· : .· ∘ . ╱ .· ˚ . ᐧ : . ° · ',
                  '· ˚ . ⸱ · : . • . ° . · ˚ . ',
                ][i % 3].repeat(10)}
              </textPath>
            </text>
          ))}
        </svg>
      </div>
    </div>
  )
})
