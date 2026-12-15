import { useFlower, messages } from '@/units/flower'
import s from './flower.module.css'
export function FlowerPage() {
  const { state, canvas, overlay, sky } = useFlower()
  return (
    <main className={s.root}>
      <h1 className={s.hidden}>Alexandra. I love you</h1>
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        className={s.canvas}
        aria-label="Буквы собираются в признания на четырёх языках, сворачиваются в семечко, и из него вырастает пион"
        aria-describedby="instructions"
      >
        Alexandra. I love you
      </canvas>
      <canvas className={s.sky} ref={sky} aria-hidden="true" />
      <p className={s.hidden} id="instructions">
        Стрелки поворачивают цветок, вблизи перемещают его. Плюс и минус меняют
        масштаб. Home возвращает исходный вид. End показывает раскрытый цветок.
        Обновите страницу для повтора.
      </p>
      <canvas aria-hidden="true" ref={overlay} className={s.photons} />
      {state === 'loading' && (
        <p role="status" className={s.hidden}>
          Загрузка сцены
        </p>
      )}
      {state === 'error' && (
        <p role="alert" className={s.error}>
          Для просмотра нужен WebGL 2. Обновите страницу или откройте её в
          другом браузере.
        </p>
      )}
      <ul className={s.hidden} aria-label="Признания">
        {messages.map((m) => (
          <li key={m.lang} lang={m.lang} dir={m.rtl ? 'rtl' : 'ltr'}>
            {m.text}
          </li>
        ))}
      </ul>
    </main>
  )
}
