import { useEffect, useRef, useState } from 'react'

type GlobePoint = [number, number, number]
const globeTopics = [
  { word: 'CAMPUS COMMUNITY', yaw: -.3, pitch: .23 },
  { word: 'CLOUD WORKSHOPS', yaw: 1.55, pitch: -.3 },
  { word: 'GEN AI STUDY JAM', yaw: 3.05, pitch: .34 },
  { word: 'INTRO TO FIGMA', yaw: 4.45, pitch: -.12 },
]
const circle = Math.PI * 2
const globePoints: GlobePoint[] = Array.from({ length: 3100 }, (_, i) => {
  const y = 1 - 2 * (i + .5) / 3100
  const angle = i * 2.399963 + Math.sin(i * 47.19) * .28
  const radius = Math.sqrt(1 - y * y)
  return [radius * Math.sin(angle), y, radius * Math.cos(angle)]
})
const globeGrid: GlobePoint[] = []
for (let degrees = -60; degrees <= 60; degrees += 30) {
  const lat = degrees * Math.PI / 180
  for (let n = 0; n < 225; n++) {
    const lon = n * circle / 225
    globeGrid.push([Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)])
  }
}
for (let meridian = 0; meridian < 6; meridian++) {
  const lon = meridian * Math.PI / 6
  for (let n = 0; n < 250; n++) {
    const lat = n * circle / 250
    globeGrid.push([Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)])
  }
}
const globeTurns = globeTopics.map((topic) => 1 + topic.word.length * .13 + 2.4 + .45 + .2)
const globeLoop = globeTurns.reduce((sum, value) => sum + value, 0)
const globeLinks = globeTopics.map(({ yaw, pitch }) => {
  // Choose nodes on the hemisphere that faces the viewer for this query.
  const direction: GlobePoint = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)]
  return globePoints
    .filter(([x, y, z], i) => i % 19 === 0 && x * direction[0] + y * direction[1] + z * direction[2] > .42)
    .map((point, i) => ({ point, order: (i * 0.61803398875) % 1 }))
    .sort((a, b) => a.order - b.order)
    .slice(0, 20)
    .map(({ point }) => point)
})

function drawChapterGlobe(ctx: CanvasRenderingContext2D, time: number) {
  const size = 280
  const center = size / 2
  const radius = 132
  let phase = time % globeLoop
  let index = 0
  while (phase >= globeTurns[index] && index < globeTurns.length - 1) phase -= globeTurns[index++]
  const current = globeTopics[index]
  const previous = globeTopics[(index + globeTopics.length - 1) % globeTopics.length]
  const turn = Math.min(1, phase)
  const ease = turn * turn * (3 - 2 * turn)
  const diff = current.yaw - previous.yaw
  const yaw = previous.yaw + Math.atan2(Math.sin(diff), Math.cos(diff)) * ease + .14 * Math.sin(time * .35)
  const pitch = previous.pitch + (current.pitch - previous.pitch) * ease
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
  const typeTime = current.word.length * .13
  const typing = phase - 1
  const hold = typing - typeTime
  const erasing = Math.max(0, (hold - 2.4) / .45)
  const letters = typing < 0 ? 0 : Math.max(0, Math.min(current.word.length, 1 + Math.floor(typing / .13)) - Math.floor(erasing * current.word.length))
  const project = ([x, y, z]: GlobePoint): GlobePoint => {
    const depth = z * cy - x * sy
    return [center + radius * (x * cy + z * sy), center - radius * (y * cp - depth * sp), depth * cp + y * sp]
  }
  function pixel(x: number, y: number, size = 1) {
    ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size)
  }
  ctx.clearRect(0, 0, size, size)
  ctx.fillStyle = '#606064'
  for (let a = 0; a < circle; a += .008) pixel(center + Math.cos(a) * radius, center + Math.sin(a) * radius)
  globeGrid.forEach((point, i) => {
    const [x, y, z] = project(point)
    if (i % (z > 0 ? 3 : 6)) return
    ctx.fillStyle = z > 0 ? '#444447' : '#28282a'
    pixel(x, y)
  })
  globePoints.forEach((point, i) => {
    const [x, y, z] = project(point)
    const bright = i % 4 === 0
    ctx.fillStyle = z > 0 ? bright ? '#aaa9a3' : '#5a5959' : bright ? '#424242' : '#292929'
    pixel(x, y, bright && z > 0 ? 2 : 1)
  })
  if (letters) {
    const links = globeLinks[index]
    const count = Math.min(links.length, letters)
    for (let i = 0; i < count; i++) {
      const [x, y, z] = project(links[i])
      if (z <= 0) continue
      const length = Math.hypot(x - center, y - center)
      const last = i === count - 1 && typing < typeTime
      const extent = last ? Math.min(1, (typing % .13) / .12) : 1
      ctx.fillStyle = last ? '#e8f0fe' : '#8ca5d2'
      for (let step = 0; step < length * extent; step += 2) pixel(center + (x - center) * step / length, center + (y - center) * step / length)
      if (extent >= 1) pixel(x, y, 4)
    }
    if (hold >= 0 && hold < .45) {
      const wave = 5 + hold / .45 * radius * .81
      ctx.fillStyle = '#a9c8ff'
      for (let a = 0; a < circle; a += 3 / wave) pixel(center + Math.cos(a) * wave, center + Math.sin(a) * wave)
    }
  }
  const text = current.word.slice(0, letters)
  ctx.fillStyle = '#222224'
  ctx.fillRect(75, 132, 130, 16)
  ctx.strokeStyle = '#b9b7ae'
  ctx.lineWidth = 1
  ctx.strokeRect(82.5, 136.5, 5, 5)
  ctx.fillStyle = '#b9b7ae'
  pixel(88, 142, 2)
  ctx.font = 'bold 8px monospace'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#f6f3e9'
  ctx.fillText(text, 93, 140)
  if (Math.floor(time * 2.5) % 2 === 0 || typing >= 0 && typing < typeTime) ctx.fillRect(94 + ctx.measureText(text).width, 136, 2, 8)
}

export default function ChapterGlobe({ chapterUrl }: { chapterUrl: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const clock = useRef(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    const element = canvas.current
    const ctx = element?.getContext('2d')
    if (!element || !ctx) return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let id = 0
    let last = 0
    let visible = false
    function tick(now: number) {
      if (last) clock.current += Math.min(.05, (now - last) / 1000)
      last = now
      drawChapterGlobe(ctx!, clock.current)
      id = requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(id)
      last = 0
      if (visible && !paused && !preference.matches) id = requestAnimationFrame(tick)
      else drawChapterGlobe(ctx!, preference.matches || !clock.current ? 3.65 : clock.current)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(element)
    preference.addEventListener('change', sync)
    sync()
    return () => {
      observer.disconnect()
      preference.removeEventListener('change', sync)
      cancelAnimationFrame(id)
    }
  }, [paused])

  return (
    <section aria-labelledby="globe-title" className="relative isolate overflow-hidden bg-[#191414] px-5 pt-7 pb-14 text-center text-white md:pt-10 md:pb-20">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-3 gap-y-1 text-left font-mono text-sm text-[#d1cfd3]">
        <span><span className="text-campus-yellow" aria-hidden="true">■</span> GDGC MSIT / KOLKATA</span>
        <button type="button" aria-pressed={paused} onClick={() => setPaused((value) => !value)} className="min-h-11 cursor-pointer px-2 underline-offset-4 hover:text-white hover:underline motion-reduce:hidden">{paused ? '▶ Play globe' : 'Ⅱ Pause globe'}</button>
      </div>
      <canvas ref={canvas} width="280" height="280" role="img" aria-label="Pixel globe mapping connections between GDGC MSIT campus activities" className="mx-auto mt-2 block aspect-square w-full max-w-[490px] [image-rendering:pixelated]">A dotted globe representing the GDGC MSIT community.</canvas>
      <div className="relative z-10 mx-auto -mt-[clamp(10px,4.4vw,62px)] max-w-screen-xl">
        <h2 id="globe-title" className="text-[clamp(2.35rem,7.3vw,6.75rem)] leading-[.96] font-medium tracking-[-.075em] text-balance">Learn. Build. Connect.</h2>
        <p className="mx-auto mt-5 max-w-[34rem] text-base leading-relaxed text-pretty text-[#d1cfd3] md:text-lg">A campus community of developers, designers, and writers at Meghnad Saha Institute of Technology.</p>
        <a href={chapterUrl} className="mt-6 inline-flex min-h-11 items-center gap-3 border border-[#a9c8ff] px-4 text-sm font-extrabold text-[#a9c8ff] hover:bg-[#a9c8ff] hover:text-[#262527]">Explore the chapter <span aria-hidden="true">↗</span></a>
      </div>
    </section>
  )
}
