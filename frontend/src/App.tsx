import { useEffect, useRef, useState } from 'react'
import Curtain, { countDuration, openDelay, finishDuration } from './components/layout/Curtain'
import Home from './components/sections/Home'

export default function App() {
  const [run, setRun] = useState(0)
  const [elapsed, setElapsed] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? countDuration + finishDuration : 0)
  const heading = useRef<HTMLHeadingElement>(null)
  const finished = elapsed >= countDuration + finishDuration

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let id = 0
    const start = performance.now()

    function frame(now: number) {
      const time = reduced.matches ? countDuration + finishDuration : now - start
      setElapsed(time)
      if (time < countDuration + finishDuration) id = requestAnimationFrame(frame)
    }

    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [run])

  useEffect(() => {
    if (finished && run > 0) heading.current?.focus({ preventScroll: true })
  }, [finished, run])

  useEffect(() => {
    if (finished) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [finished])

  return (
    <main className="relative isolate min-h-svh bg-slate font-manrope text-paper">
      <div inert={!finished}>
        <Home heading={heading} entered={elapsed >= countDuration + openDelay} onReplay={() => {
          window.scrollTo({ top: 0, behavior: 'instant' })
          setElapsed(0)
          setRun((value) => value + 1)
        }} />
      </div>
      {!finished && <Curtain key={run} elapsed={elapsed} />}
    </main>
  )
}
