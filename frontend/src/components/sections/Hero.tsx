import { useState, type RefObject } from 'react'
import { frame, subtle } from '../../layout'
import ArcadeConsole from './ArcadeConsole'
import Ribbon from './Ribbon'
import type { PortalTab } from '../portal/PortalView'

export default function Hero({
  heading,
  entered,
  onOpenPortal,
}: {
  heading: RefObject<HTMLHeadingElement | null>
  entered: boolean
  onOpenPortal: (tab: PortalTab) => void
}) {
  const [paused, setPaused] = useState(false)

  return (
      <section id="top" className="relative isolate overflow-hidden border-b border-campus-line [background:var(--campus-hero)]">
        <div className={`pointer-events-none absolute inset-0 ${entered ? 'motion-safe:animate-[ribbon-enter_850ms_cubic-bezier(.33,1,.68,1)_160ms_both]' : 'motion-safe:invisible'}`}><Ribbon playing={entered && !paused} /></div>
        <div className={`${frame} relative grid gap-4 pt-10 pb-12 md:min-h-[min(680px,calc(100svh-68px))] md:grid-cols-[1.05fr_1fr] md:items-center md:gap-8 md:pt-7 md:pb-20`}>
          <div className="relative z-20 md:self-start md:pt-[clamp(34px,6vw,86px)]">
            <p className="mb-5 inline-flex max-w-full items-center gap-2 rounded-full border border-campus-line bg-campus-card px-3 py-1.5 text-xs font-extrabold sm:text-sm"><span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-campus-green" /> Google Developer Groups on Campus</p>
            <h1 ref={heading} tabIndex={-1} className="font-arcade text-[clamp(3rem,8.3vw,8rem)] leading-[.9] font-bold tracking-[-.075em] outline-none">
              {['Learn it.', 'Build it.'].map((line, index) => (
                <span key={line} className="block overflow-hidden pb-[.06em]">
                  <span style={{ animationDelay: `${80 + index * 90}ms` }} className={`block ${entered ? 'motion-safe:animate-[chapter-line_780ms_cubic-bezier(.16,1,.3,1)_both]' : 'motion-safe:invisible'}`}>{line}</span>
                </span>
              ))}
            </h1>
            <p className={`mt-2 w-fit -rotate-4 font-hand text-[clamp(1.28rem,2.6vw,2.2rem)] leading-tight font-bold text-campus-accent ${entered ? 'motion-safe:animate-[chapter-hand_520ms_cubic-bezier(.35,0,.25,1)_980ms_both]' : 'motion-safe:invisible'}`}>Together at MSIT!</p>
            <p className={`mt-5 max-w-[25rem] text-base leading-relaxed text-pretty ${subtle}`}>
              A campus community of learners, coders, and innovators at Meghnad Saha Institute of Technology, Kolkata.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button type="button" onClick={() => onOpenPortal('register')} className="inline-flex min-h-11 cursor-pointer items-center gap-3 rounded-full bg-campus-solid px-4 text-sm font-extrabold text-campus-on-solid hover:underline">Join as a Member <span aria-hidden="true">→</span></button>
              <button type="button" onClick={() => onOpenPortal('member-login')} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-campus-line bg-campus-card px-4 text-sm font-extrabold hover:bg-campus-hover">Member Login</button>
              <a href="#events" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-campus-line bg-campus-card px-4 text-sm font-extrabold hover:bg-campus-hover">Explore events <span aria-hidden="true">↓</span></a>
            </div>
          </div>
          <div className={entered ? 'motion-safe:animate-[console-enter_900ms_cubic-bezier(.16,1,.3,1)_220ms_both]' : 'motion-safe:invisible'}><ArcadeConsole playing={entered && !paused} /></div>
        </div>
        <div className={`${frame} relative z-20 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-2 pb-4 text-sm font-bold ${subtle} ${entered ? 'motion-safe:animate-[chapter-meta_480ms_cubic-bezier(.33,1,.68,1)_520ms_both]' : 'motion-safe:invisible'}`}>
          <span>GDGC MSIT · Kolkata, India</span><span>Choose a colored button, then press ↗</span>
          <button type="button" onClick={() => setPaused((value) => !value)} className="min-h-11 cursor-pointer underline decoration-campus-link underline-offset-4 hover:text-campus-ink motion-reduce:hidden">{paused ? 'Play motion' : 'Pause motion'}</button>
        </div>
      </section>
  )
}
