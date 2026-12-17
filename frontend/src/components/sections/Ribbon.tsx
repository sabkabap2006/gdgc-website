import { useEffect, useRef } from 'react'

export default function Ribbon({ playing }: { playing: boolean }) {
  const track = useRef<SVGPathElement>(null)
  const ribbon = useRef<SVGSVGElement>(null)
  const phrase = 'LEARN ✦ BUILD ✦ CONNECT ✦ GDGC MSIT ✦'
  const repeat = 730

  useEffect(() => {
    if (!playing || !track.current || !ribbon.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const path = track.current
    const text = Array.from(ribbon.current.querySelectorAll('textPath'))
    const stickers = Array.from(ribbon.current.querySelectorAll('[data-ribbon-sticker]'))
    const length = path.getTotalLength()
    let frame = 0
    const started = performance.now()
    function tick(now: number) {
      const distance = ((now - started) * .042) % repeat
      text.forEach((node, i) => node.setAttribute('startOffset', String((i - 1) * repeat - distance)))
      stickers.forEach((node, i) => {
        const at = (i - 1) * repeat + repeat - 31 - distance
        node.setAttribute('visibility', at < 0 || at > length ? 'hidden' : 'visible')
        if (at < 0 || at > length) return
        const point = path.getPointAtLength(at)
        const next = path.getPointAtLength(Math.min(length, at + 2))
        const angle = Math.atan2(next.y - point.y, next.x - point.x) * 180 / Math.PI
        node.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle - 12})`)
      })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  return (
    <svg ref={ribbon} aria-hidden="true" viewBox="0 0 1440 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-[9%] h-[46%] w-full overflow-visible max-md:bottom-[12%] max-md:h-[35%]">
      <path ref={track} id="chapter-ribbon" d="M-130 219C155 285 331 370 625 271S1054 71 1570 130" fill="none" stroke="#174ea6" strokeWidth="76" />
      {['#e84336', '#4282f2', '#f9ba08', '#35a653', '#e84336'].map((tint, i) => (
        <g key={`${tint}-${i}`}>
          <text fill="#fffaf4" dy="11" fontFamily="Tektur, monospace" fontSize="29" fontWeight="700">
            <textPath href="#chapter-ribbon" startOffset={(i - 1) * repeat} textLength={repeat - 65} lengthAdjust="spacing">{phrase}</textPath>
          </text>
          <g data-ribbon-sticker="" visibility="hidden">
            <path d="M0-25 7-8 25 0 7 8 0 25-7 8-25 0-7-8Z" fill={tint} stroke="#fffaf4" strokeWidth="4" strokeLinejoin="round" />
          </g>
        </g>
      ))}
    </svg>
  )
}
