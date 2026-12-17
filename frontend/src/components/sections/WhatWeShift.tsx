import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

const shifts = [
  ['01 / LEARN', 'From watching tutorials to building with what you learn.'],
  ['02 / CONNECT', 'From working alone to finding people to build with.'],
  ['03 / MAKE', 'From an idea on paper to a project you can share.'],
  ['04 / PRACTICE', 'From curious about tech to trying it in a workshop.'],
  ['05 / CONTRIBUTE', 'From campus projects to solving problems that matter.'],
]

function ShiftArtwork() {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 850" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
      <defs>
        <linearGradient id="shift-sky" x2="1" y2="1"><stop stopColor="#18334c" /><stop offset="1" stopColor="#174ea6" /></linearGradient>
        <linearGradient id="shift-orb" x1="0" x2="1" y2="1"><stop stopColor="#ffda69" /><stop offset=".57" stopColor="#f9ba08" /><stop offset="1" stopColor="#e84336" /></linearGradient>
        <pattern id="shift-grid" width="54" height="54" patternUnits="userSpaceOnUse"><path d="M54 0H0v54" stroke="#d6f3da" strokeOpacity=".14" fill="none" /></pattern>
      </defs>
      <rect width="1440" height="850" fill="url(#shift-sky)" />
      <path d="M0 420Q220 210 424 350T835 333T1440 254V850H0Z" fill="#227456" />
      <path d="M0 595Q255 390 505 564T1020 515T1440 416V850H0Z" fill="#154e41" />
      <rect width="1440" height="850" fill="url(#shift-grid)" />
      <circle cx="740" cy="408" r="245" fill="url(#shift-orb)" />
      <g fill="none" stroke="#ffead0" strokeOpacity=".48">
        <ellipse cx="740" cy="408" rx="106" ry="245" transform="rotate(-24 740 408)" />
        <ellipse cx="740" cy="408" rx="163" ry="245" transform="rotate(-24 740 408)" />
        <ellipse cx="740" cy="408" rx="365" ry="94" transform="rotate(-24 740 408)" />
        <ellipse cx="740" cy="408" rx="435" ry="152" transform="rotate(-24 740 408)" strokeDasharray="5 12" />
      </g>
      <path d="M415 275 270 408l145 133m658-266 145 133-145 133" fill="none" stroke="#f9e7b9" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="#ffe3a8"><circle cx="396" cy="181" r="7" /><circle cx="1102" cy="661" r="9" /><path d="m1035 165 14 31 32 15-32 14-14 32-14-32-32-14 32-15z" /></g>
    </svg>
  )
}

export default function WhatWeShift() {
  const section = useRef<HTMLElement>(null)
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    const element = section.current
    if (!element) return
    let frame = 0
    function update() {
      frame = 0
      const box = element!.getBoundingClientRect()
      setProgress(Math.max(0, Math.min(1, -box.top / Math.max(1, box.height - window.innerHeight))))
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])
  const between = (start: number, end: number) => Math.max(0, Math.min(1, (progress - start) / (end - start)))
  const zoom = 1 + 12 * between(.05, .55) ** 2.5
  const fade = (1 - between(.4, .58)) ** 2
  const placements = ['md:top-[29%] md:left-[5%]', 'md:top-[55%] md:left-[23%]', 'md:top-[27%] md:left-[41%]', 'md:top-[52%] md:left-[59%]', 'md:top-[21%] md:left-[77%]']

  return (
    <section ref={section} id="shift" aria-labelledby="shift-title" className="relative h-[275svh] bg-white text-[#111410] md:h-[340svh] motion-reduce:h-auto [@media(max-height:520px)]:h-auto">
      <div className="sticky top-0 isolate flex h-svh flex-col justify-center overflow-hidden motion-reduce:relative motion-reduce:h-auto motion-reduce:min-h-[70svh] motion-reduce:py-14 [@media(max-height:520px)]:relative [@media(max-height:520px)]:h-auto [@media(max-height:520px)]:py-12">
        <ShiftArtwork />
        <h2 id="shift-title" className="sr-only motion-reduce:not-sr-only motion-reduce:relative motion-reduce:mb-7 motion-reduce:px-6 motion-reduce:text-center motion-reduce:text-5xl motion-reduce:font-extrabold motion-reduce:text-white [@media(max-height:520px)]:not-sr-only [@media(max-height:520px)]:relative [@media(max-height:520px)]:mb-6 [@media(max-height:520px)]:px-5 [@media(max-height:520px)]:text-center [@media(max-height:520px)]:text-4xl [@media(max-height:520px)]:font-extrabold [@media(max-height:520px)]:text-white">What We Shift</h2>
        <div className="relative mx-auto grid w-full max-w-xl grid-cols-2 gap-2.5 px-5 pb-12 md:absolute md:inset-0 md:block md:max-w-none md:px-0 md:pb-0 motion-reduce:!relative motion-reduce:!inset-auto motion-reduce:!grid motion-reduce:!max-w-[1100px] motion-reduce:!gap-4 motion-reduce:!px-5 motion-reduce:!pb-0 motion-reduce:md:grid-cols-5 [@media(max-height:520px)]:!relative [@media(max-height:520px)]:!inset-auto [@media(max-height:520px)]:!grid [@media(max-height:520px)]:!max-w-[1100px] [@media(max-height:520px)]:!gap-3 [@media(max-height:520px)]:!px-5 [@media(max-height:520px)]:!pb-0 [@media(max-height:520px)]:md:grid-cols-5">
          {shifts.map(([label, copy], i) => {
            const start = .58 + i * .066
            const arrive = 1 - (1 - between(start, start + .095)) ** 2
            return (
              <div key={label} style={{ '--note-opacity': arrive, '--note-x': `${(1 - arrive) * 80}px`, '--note-angle': `${[-3, 2, -2, 3, -3][i]}deg`, backgroundColor: ['#d4e3ff', '#ffdad6', '#fff2b7', '#d1f0da', '#f8f9fa'][i] } as CSSProperties} className={`${placements[i]} flex min-h-[96px] flex-col justify-between gap-2 p-2.5 text-campus shadow-[0_12px_30px_#0005] last:col-span-2 min-[390px]:p-3 min-[400px]:min-h-[110px] md:absolute md:min-h-[min(24svh,255px)] md:w-[17%] md:p-5 md:last:col-span-1 motion-safe:opacity-(--note-opacity) motion-safe:translate-x-(--note-x) motion-safe:rotate-(--note-angle) motion-reduce:!static motion-reduce:!w-auto motion-reduce:last:col-span-1 [@media(max-height:520px)]:!static [@media(max-height:520px)]:!w-auto [@media(max-height:520px)]:!opacity-100 [@media(max-height:520px)]:!translate-x-0 [@media(max-height:520px)]:!rotate-0 [@media(max-height:520px)]:last:col-span-1`}>
                <p className="flex items-center gap-1.5 font-mono text-[11px] leading-tight font-bold text-[#234434] min-[390px]:gap-2 min-[390px]:text-xs md:text-sm"><span aria-hidden="true" className="size-2 shrink-0 bg-[#234434]" />{label}</p>
                <p className="text-[13px] leading-tight font-bold min-[390px]:text-sm md:text-[clamp(15px,1.4vw,22px)]">{copy}</p>
              </div>
            )
          })}
        </div>
        <svg aria-hidden="true" viewBox="0 0 1000 560" className="pointer-events-none absolute inset-0 size-full overflow-visible motion-reduce:hidden [@media(max-height:520px)]:hidden" style={{ transform: `scale(${zoom})`, opacity: fade }}>
          <defs><mask id="shift-title-cutout" x="-2000" y="-2000" width="5000" height="5000" maskUnits="userSpaceOnUse">
            <rect x="-2000" y="-2000" width="5000" height="5000" fill="white" />
            <text x="500" y="318" textAnchor="middle" fontSize="115" fontWeight="800" textLength="890" lengthAdjust="spacingAndGlyphs" fill="black">WHAT WE SHIFT</text>
          </mask></defs>
          <rect x="-2000" y="-2000" width="5000" height="5000" fill="white" mask="url(#shift-title-cutout)" />
        </svg>
        <div aria-hidden="true" style={{ opacity: 1 - between(0, .06) }} className="pointer-events-none absolute inset-x-0 top-[63%] flex flex-col items-center gap-2 text-sm font-bold tracking-[.2em] uppercase motion-reduce:hidden [@media(max-height:520px)]:hidden">Scroll<span className="h-8 w-px bg-[#111410]" /></div>
        <a href="#events" className={`absolute right-5 bottom-4 inline-flex min-h-11 items-center rounded-full border border-[#232823] bg-white px-4 text-sm font-bold hover:bg-[#f2e6c9] ${progress > .12 ? 'pointer-events-none opacity-0 focus:pointer-events-auto focus:opacity-100' : ''} motion-reduce:hidden [@media(max-height:520px)]:hidden`}>Skip to past events ↓</a>
      </div>
    </section>
  )
}
