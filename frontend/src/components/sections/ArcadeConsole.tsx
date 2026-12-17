import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { nav } from '../../chapter'
import ChapterMark from '../layout/ChapterMark'

const modes = [
  { title: 'Find your people', value: '1,000+', caption: 'Community members', tint: '#a9c8ff', position: '@min-[380px]:col-start-2 @min-[380px]:row-start-1' },
  { title: 'Build together', value: '20+', caption: 'Events conducted', tint: '#ffda69', position: '@min-[380px]:col-start-3 @min-[380px]:row-start-2' },
  { title: 'Chapter notes', value: 'BLOG', caption: 'Stories from GDGC MSIT', tint: '#ff9c94', position: '@min-[380px]:col-start-1 @min-[380px]:row-start-2' },
  { title: 'Get to know us', value: 'FAQ', caption: 'Answers about the chapter', tint: '#8ee6a6', position: '@min-[380px]:col-start-2 @min-[380px]:row-start-3' },
]

export default function ArcadeConsole({ playing }: { playing: boolean }) {
  const [selected, setSelected] = useState(0)
  const floating = useRef<HTMLDivElement>(null)
  const screen = useRef<HTMLDivElement>(null)
  const zoom = useRef<HTMLDivElement>(null)
  const jump = useRef<Animation | null>(null)
  const impulse = useRef(0)
  const [diving, setDiving] = useState(false)
  const mode = modes[selected]

  useEffect(() => {
    const element = floating.current
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!element) return
    let frame = 0
    let last = performance.now()
    let time = 0
    let x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, scale = 1, vs = 0
    const pointer = (event: globalThis.PointerEvent) => {
      if (event.pointerType === 'touch') return
      tx = -(event.clientY / window.innerHeight - .5) * 7
      ty = (event.clientX / window.innerWidth - .5) * 9
    }
    const orientation = (event: DeviceOrientationEvent) => {
      if (event.beta == null || event.gamma == null) return
      ty = Math.max(-1, Math.min(1, event.gamma / 25)) * 6
      tx = -Math.max(-1, Math.min(1, (event.beta - 45) / 25)) * 5
    }
    const tick = (now: number) => {
      const dt = Math.min(.1, (now - last) / 1000)
      last = now
      time += dt
      vs -= impulse.current
      impulse.current = 0
      for (let left = dt; left > 1e-5; left -= 1 / 60) {
        const step = Math.min(left, 1 / 60)
        vx += ((tx - x) * 60 - vx * 9) * step
        vy += ((ty - y) * 60 - vy * 9) * step
        vs += ((1 - scale) * 260 - vs * 16) * step
        x += vx * step
        y += vy * step
        scale += vs * step
      }
      element.style.transform = `translateY(${Math.sin(time * .9) * 7}px) perspective(1800px) rotateX(${x}deg) rotateY(${y}deg) rotateZ(${Math.sin(time * .55 + 1) * .5}deg) scale(${scale})`
      element.style.setProperty('--glare-x', `${50 - y * 6}%`)
      element.style.setProperty('--glare-y', `${50 + x * 6}%`)
      frame = requestAnimationFrame(tick)
    }
    if (playing && !preference.matches) {
      window.addEventListener('pointermove', pointer, { passive: true })
      window.addEventListener('deviceorientation', orientation, { passive: true })
      frame = requestAnimationFrame(tick)
    }
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', pointer)
      window.removeEventListener('deviceorientation', orientation)
    }
  }, [playing])

  useEffect(() => () => jump.current?.cancel(), [])

  function openMode(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const target = document.getElementById(nav[selected].href.slice(1))
    if (!target || !screen.current || !zoom.current) return
    event.preventDefault()
    if (jump.current) return
    const rect = screen.current.getBoundingClientRect()
    const surface = zoom.current
    setDiving(true)
    impulse.current = .9
    const portal = jump.current = surface.animate([
      { transform: `translate(${rect.left}px, ${rect.top}px) scale(${rect.width / window.innerWidth}, ${rect.height / window.innerHeight})`, opacity: 0 },
      { opacity: 1, offset: .12 },
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
    ], { duration: 850, easing: 'cubic-bezier(.7,0,.25,1)', fill: 'forwards' })
    portal.onfinish = () => {
      window.history.pushState(null, '', nav[selected].href)
      target.scrollIntoView({ block: 'start', behavior: 'instant' })
      target.tabIndex = -1
      target.focus({ preventScroll: true })
      const fade = jump.current = surface.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' })
      fade.onfinish = () => {
        setDiving(false)
        fade.cancel()
        portal.cancel()
        jump.current = null
      }
    }
  }

  return (
    <>
    <div className="@container relative z-10 mx-auto w-full max-w-[470px] [perspective:1200px]">
      <div ref={floating} className="relative aspect-[.82] w-full @min-[380px]:aspect-[.86]">
        <div className="absolute inset-[4%_3%_5%_3%] -rotate-[8deg] rounded-[9%] border border-campus-blue bg-linear-to-br from-[#eff6ff] via-[#c9dcff] to-[#8ab4f8] shadow-[-10px_12px_0_#4282f2,-16px_19px_0_#174ea6,-20px_27px_32px_#121116aa,inset_2px_3px_5px_#ffffff,inset_-4px_-5px_9px_#3169ba88] [transform:rotateY(-10deg)_rotateX(9deg)]">
          <div className="absolute inset-x-[6%] top-[5%] h-[45%] rounded-[10%] border border-campus-line bg-[#141416] p-[4%] shadow-[0_4px_5px_#174ea688,inset_0_2px_7px_#5d5d6b] @min-[380px]:h-[48%]">
            <div ref={screen} style={{ color: mode.tint }} role="status" className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-lg bg-[#141b23] px-2 text-center shadow-[inset_0_0_35px_#06070c]">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent_0_3px,#03030555_3px_4px)]" />
              <div key={selected} className="relative flex flex-col motion-safe:animate-[console-signal_.24s_ease-out_both]">
              <span className="relative font-mono text-[clamp(11px,3.6cqw,16px)] font-bold uppercase tracking-wide">{mode.title}</span>
              <strong className="relative font-arcade text-[clamp(1.75rem,13cqw,4.5rem)] leading-[1.1] font-bold tracking-[-.07em] [text-shadow:0_0_18px_currentColor]">{mode.value}</strong>
              <span className="relative text-xs font-semibold text-[#edf0ff] @min-[380px]:text-sm">{mode.caption}</span>
              </div>
            </div>
          </div>

          <div className="absolute top-[55%] left-[6%] grid grid-cols-2 gap-0.5 @min-[380px]:top-[60%] @min-[380px]:left-[7%] @min-[380px]:grid-cols-3 @min-[380px]:grid-rows-3 @min-[380px]:gap-1">
            {modes.map(({ tint, position }, index) => (
              <button key={nav[index].label} type="button" aria-label={`Show ${nav[index].label}`} aria-pressed={selected === index} onClick={() => { impulse.current = .58; setSelected(index) }} className={`${position} grid size-11 cursor-pointer place-items-center rounded-full text-[#14141a]`}>
                <span aria-hidden="true" style={{ '--key-tint': tint } as CSSProperties} className={`grid size-[38px] place-items-center rounded-full border-2 border-[#24212b] bg-linear-to-br from-[#585661] to-[#17171d] shadow-[2px_4px_0_#174ea688,inset_0_1px_2px_#a8a4ae] transition-transform active:translate-y-0.5 ${selected === index ? 'ring-2 ring-[#174ea6]' : 'hover:ring-2 hover:ring-[#315a96]'}`}><span className="size-3 rounded-full bg-(--key-tint)" /></span>
              </button>
            ))}
          </div>

          <div aria-hidden="true" className="absolute top-[52%] left-[40%] -rotate-9 rounded-lg border-2 border-white bg-campus-yellow px-1.5 py-0.5 font-hand text-xs leading-tight font-bold text-campus shadow-md @min-[380px]:top-[55.5%] @min-[380px]:left-[45%] @min-[380px]:px-2 @min-[380px]:py-1 @min-[380px]:text-sm">on campus!</div>
          <div aria-hidden="true" className="absolute top-[75%] left-[46%] grid grid-cols-5 gap-1 @min-[380px]:top-[77%] @min-[380px]:left-[50%] @min-[380px]:gap-1.5">
            {Array.from({ length: 15 }, (_, i) => <span key={i} className="size-[4px] rounded-full bg-[#223e92] shadow-[inset_0_1px_1px_#141939]" />)}
          </div>
          <div className="absolute top-[54%] right-[6%] flex flex-col items-center gap-1.5 @min-[380px]:top-[57%] @min-[380px]:gap-2">
            <span aria-hidden="true" className="rounded-full bg-white px-1.5 py-0.5 font-arcade text-[11px] font-bold tracking-tight text-campus @min-[380px]:px-2 @min-[380px]:py-1 @min-[380px]:text-sm">PRESS ↓</span>
            <a href={nav[selected].href} onClick={openMode} aria-label={`Open ${nav[selected].label}`} className="grid aspect-square w-[clamp(52px,20cqw,104px)] place-items-center rounded-full border-[4px] border-campus bg-linear-to-br from-white to-[#dae4f3] font-arcade text-2xl font-extrabold text-campus shadow-[0_5px_0_#17151a,0_10px_12px_#174ea688,inset_0_2px_3px_white] transition-transform hover:-translate-y-0.5 active:translate-y-1 @min-[380px]:border-[5px] @min-[380px]:text-4xl">↗</a>
          </div>
          <div className="absolute inset-x-0 bottom-[3.5%] flex items-center justify-center gap-1.5 font-arcade text-xs font-bold tracking-tight text-[#271912] @min-[380px]:bottom-[4%] @min-[380px]:text-sm"><ChapterMark className="w-5 @min-[380px]:w-6" /> GDGC MSIT</div>
          {['top-[3%] left-[3%]', 'top-[3%] right-[3%]', 'bottom-[3%] left-[4%]', 'bottom-[3%] right-[4%]'].map((pos) => <span key={pos} aria-hidden="true" className={`absolute ${pos} size-2 rounded-full bg-linear-to-br from-[#fff5e1] via-[#77717a] to-[#211e29] shadow-sm`} />)}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(ellipse_at_var(--glare-x,50%)_var(--glare-y,50%),#fff9,transparent_68%)] mix-blend-soft-light" />
        </div>
      </div>
    </div>
    {createPortal(<div ref={zoom} aria-hidden="true" className={`${diving ? 'pointer-events-auto' : 'pointer-events-none'} fixed inset-0 z-40 origin-top-left bg-[#141b23] opacity-0`} />, document.body)}
    </>
  )
}
