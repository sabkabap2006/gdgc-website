import { useRef } from 'react'
import type { CSSProperties, PointerEvent } from 'react'

const revisionCount = 1071
export const countDuration = 3500
const morphDelay = 120
const bladeDelay = 560
export const openDelay = 920
const curtainTravel = 1100
export const finishDuration = openDelay + curtainTravel
const ease = 'duration-[750ms] ease-[cubic-bezier(.7,0,.2,1)]'

function Digits({ digits, morph = false, blade = false, open = false }: {
  digits: string
  morph?: boolean
  blade?: boolean
  open?: boolean
}) {
  return (
    <div className="flex">
      {Array.from(digits, (digit, index) => (
        <span className="relative block" key={index}>
          <span className={`block transition-[scale,rotate,translate,opacity] ${ease} ${
            morph && index === 1 ? 'scale-x-0 rotate-[18deg] opacity-0' :
            morph && index === 2 ? '-translate-y-[45%] opacity-0' : ''
          }`}>{digit}</span>
          {index === 1 && (
            <span
              className={`absolute top-1/2 left-1/2 h-[.74em] w-[.085em] -translate-1/2 rotate-[18deg] transition-[scale,opacity] ${open ? 'opacity-0' : ''} ${
                blade
                  ? 'scale-y-[60] bg-[#ff8a1f]'
                  : `bg-paper ${morph ? 'scale-y-100' : 'scale-y-0'}`
              }`}
              style={{
                transitionDuration: `${blade ? 360 : 750}ms, 400ms`,
                transitionTimingFunction: `${blade ? 'cubic-bezier(.6,0,.9,.4)' : 'cubic-bezier(.7,0,.2,1)'}, ease`,
              }}
            />
          )}
          {index === 2 && (
            <span className={`absolute inset-0 transition-[translate,opacity] ${ease} ${
              morph ? 'translate-y-0 opacity-100' : 'translate-y-[45%] opacity-0'
            }`}>1</span>
          )}
        </span>
      ))}
    </div>
  )
}

export default function Curtain({ elapsed }: { elapsed: number }) {
  const counter = useRef<HTMLDivElement>(null)
  const raw = Math.min(1, elapsed / countDuration)
  const ratio = 1 - (1 - raw) ** 1.55
  const digits = String(Math.round(100 * ratio)).padStart(3, '0')
  const revision = String(Math.max(1, Math.round(revisionCount * ratio))).padStart(2, '0')
  const full = raw === 1
  const morph = elapsed >= countDuration + morphDelay
  const blade = elapsed >= countDuration + bladeDelay
  const open = elapsed >= countDuration + openDelay
  const fillOffset = full ? 0 : 7 + 88 * (1 - ratio)

  function tilt(event: PointerEvent<HTMLElement>) {
    if (full || event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = event.currentTarget.getBoundingClientRect()
    counter.current?.style.setProperty('--rx', `${(.5 - (event.clientY - rect.top) / rect.height) * 10}deg`)
    counter.current?.style.setProperty('--ry', `${((event.clientX - rect.left) / rect.width - .5) * 14}deg`)
  }

  function panel(side: 'left' | 'right') {
    const frame = 'absolute inset-x-[clamp(18px,3vw,48px)] z-10 flex flex-wrap justify-between gap-x-4 gap-y-1.5 text-[11px] font-bold uppercase tracking-[.12em] text-[#aaa8a3] sm:text-xs sm:tracking-[.18em] min-[820px]:tracking-[.28em]'
    // Follow the 18° blade from the middle digit to the top and bottom edges.
    const cutTop = 'calc(50% + min(16.1dvh, 42vw))'
    const cutBottom = 'calc(50% - min(16.4dvh, 42vw))'
    const clipPath = side === 'left'
      ? `polygon(0 0, ${cutTop} 0, ${cutBottom} 100%, 0 100%)`
      : `polygon(${cutTop} 0, 100% 0, 100% 100%, ${cutBottom} 100%)`
    const distance = side === 'left' ? 'calc(-50% - 16.4dvh - 60px)' : 'calc(50% + 16.4dvh + 60px)'
    return (
      <div
        key={side}
        aria-hidden="true"
        className="absolute inset-0 bg-slate text-paper will-change-transform"
        style={{
          clipPath: full ? clipPath : undefined,
          transform: open ? `translateX(${distance})` : 'translateX(0)',
          transition: `transform ${curtainTravel}ms cubic-bezier(.7,0,.2,1)`,
        }}
      >
        <p className={`${frame} top-[max(22px,4svh)]`}>
          <b className="tracking-[.34em] text-paper">Meraia</b>
          <span className="text-right">A work in the making</span>
        </p>
        <div
          ref={side === 'left' ? counter : undefined}
          className="absolute top-1/2 left-1/2 text-[min(34vw,44svh)] leading-[.8] font-extrabold tracking-[-.02em] whitespace-nowrap tabular-nums transition-transform duration-[400ms] ease-out min-[820px]:text-[min(38vw,60svh)]"
          style={{
            transform: full
              ? 'translate(-50%, -52%) perspective(1000px) rotateX(0deg) rotateY(0deg)'
              : 'translate(-50%, -52%) perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))',
            '--fill': `${fillOffset}%`,
            '--inverse-fill': `${-fillOffset}%`,
          } as CSSProperties}
        >
          <div className={`text-slate [paint-order:stroke_fill] [-webkit-text-stroke:2.4px_#c9704f] min-[820px]:[-webkit-text-stroke:3px_#c9704f] ${full ? 'invisible' : ''}`}>
            <Digits digits={digits} />
          </div>
          <div className={`absolute inset-y-0 -inset-x-[6%] px-[6%] translate-y-(--fill) ${full ? 'overflow-visible' : 'overflow-hidden transition-transform duration-500 ease-linear'}`}>
            <div className={`translate-y-(--inverse-fill) ${full ? '' : 'transition-transform duration-500 ease-linear'}`}>
              <Digits digits={digits} morph={morph} blade={blade} open={open} />
            </div>
            {!full && <div className="absolute -top-px left-0 h-5 w-[calc(100%+160px)] animate-[loader-wave_1.9s_linear_infinite] [background-image:url('data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%27160%27%20height=%2720%27%3E%3Cpath%20fill=%27%231b2327%27%20d=%27M0%200H160V10Q120%2020%2080%2010T0%2010Z%27/%3E%3C/svg%3E')] motion-reduce:animate-none" />}
          </div>
          <span className={`absolute top-[.46em] left-full ml-[.3em] text-[.13em] leading-none font-bold text-copper transition-opacity duration-300 ${morph ? 'opacity-0' : ''}`}>%</span>
        </div>
        <p className={`${frame} bottom-[max(22px,4svh)] flex-col min-[820px]:flex-row`}>
          <span>{full ? 'One of one' : <>Revision <b className="text-copper tabular-nums">{revision}</b> of {revisionCount}</>}</span>
          <span>You will never see the other 1070.</span>
        </p>
      </div>
    )
  }

  return (
    <section aria-label="Meraia loading screen" className={`fixed inset-0 z-50 overflow-hidden ${open ? '' : 'bg-slate'}`} onPointerMove={tilt}>
      <div
        role="progressbar"
        aria-label="Opening Meraia"
        aria-valuenow={Number(digits)}
        className="sr-only"
      />
      {[panel('left'), full ? panel('right') : null]}
    </section>
  )
}
