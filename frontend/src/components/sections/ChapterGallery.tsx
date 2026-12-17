import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const chapterPhotos = [
  { id: '01', title: 'For curious minds', description: 'Find other students who want to learn new tools, ask questions, and get their first projects off the ground.', action: 'Meet the chapter', href: '#about', alt: 'GDGC MSIT students taking a group selfie indoors' },
  { id: '02', title: 'For builders', description: 'Get hands-on with cloud, web, and AI through chapter workshops and study jams.', action: 'Explore past events', href: '#events', alt: 'Chapter members smiling and posing together in a classroom' },
  { id: '03', title: 'For creatives', description: 'Work alongside designers, developers, and writers. There’s more than one way to contribute to a project.', action: 'Read chapter notes', href: '#blog', alt: 'GDGC MSIT participants gathered in a lecture hall' },
  { id: '04', title: 'For the campus', description: 'Meet the community behind GDGC MSIT and find out what the chapter does at Meghnad Saha Institute of Technology.', action: 'Get to know us', href: '#faq', alt: 'Large group of GDGC MSIT students and guests posing together indoors' },
  { id: '05', title: 'For your next step', description: 'Follow GDGC MSIT for chapter updates, upcoming events, and ways to get involved.', action: 'Connect with us', href: '#connect', alt: 'Students from the GDGC MSIT community posing for a group photo' },
]

function GalleryPhoto({ photo, reverse }: { photo: (typeof chapterPhotos)[number]; reverse: boolean }) {
  const [failed, setFailed] = useState(false)
  return (
    <article data-for-you-panel className="origin-bottom bg-[#f2e5ca] text-[#1d3b2a] shadow-[0_-1px_0_#1d3b2a22,0_18px_45px_#1d3b2a26] md:grid md:min-h-[60svh] md:grid-cols-2 md:grid-rows-[1fr]">
      <div className={`flex flex-col justify-center px-5 pt-6 pb-7 sm:px-10 sm:pt-8 sm:pb-10 md:row-start-1 md:px-[10%] md:py-12 ${reverse ? 'md:col-start-2' : 'md:col-start-1'}`}>
        <p className="mb-4 font-mono text-sm font-bold tracking-[.13em] text-[#156b5b]">GDGC MSIT / {photo.id}</p>
        <h3 className="text-[clamp(2rem,4.2vw,3.3rem)] leading-none font-semibold tracking-[-.055em]">{photo.title}</h3>
        <p className="mt-4 max-w-[25rem] text-base leading-relaxed font-semibold md:text-lg">{photo.description}</p>
        <a href={photo.href} className="mt-5 inline-flex min-h-12 w-fit max-w-full items-center gap-3 rounded-full border border-[#156b5b]/40 bg-[#156b5b]/10 py-1 pr-1 pl-4 text-sm font-extrabold text-[#125548] transition-colors hover:bg-[#156b5b]/20">
          {photo.action}<span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#156b5b] text-xl text-white">→</span>
        </a>
      </div>
      <figure className={`relative isolate flex min-h-[210px] items-center justify-center bg-[#1d3b2a] px-5 py-6 sm:min-h-[250px] sm:px-6 sm:py-7 md:row-start-1 md:min-h-0 md:p-8 ${reverse ? 'md:col-start-1' : 'md:col-start-2'}`}>
        <div className="pointer-events-none absolute inset-[10%] -z-10 border border-[#f2e5ca]/25 before:absolute before:inset-[8%] before:border before:border-[#f2e5ca]/15 after:absolute after:inset-[16%] after:border after:border-[#f2e5ca]/15" aria-hidden="true" />
        <div data-for-you-photo className="relative flex w-full origin-center items-center justify-center">
          {failed ? <p className="p-4 text-center text-sm font-bold text-[#f2e5ca]">Photo unavailable · {photo.title}</p> :
            <img src={`/gallery/chapter-${photo.id}.webp`} alt={photo.alt} onError={() => setFailed(true)} className="block max-h-[min(42svh,360px)] max-w-full object-contain drop-shadow-xl md:max-h-[min(56svh,520px)]" />}
        </div>
      </figure>
    </article>
  )
}

export default function ChapterGallery({ frame }: { frame: string }) {
  const section = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = section.current
    if (!root) return
    const media = gsap.matchMedia()
    media.add({
      desktop: '(prefers-reduced-motion: no-preference) and (min-width: 768px)',
      mobile: '(prefers-reduced-motion: no-preference) and (max-width: 767px)',
    }, (context) => {
      const desktop = Boolean(context.conditions?.desktop)
      const markers = root.querySelectorAll<HTMLElement>('[data-for-you-marker]')
      const panels = root.querySelectorAll<HTMLElement>('[data-for-you-panel]')
      const photos = root.querySelectorAll<HTMLElement>('[data-for-you-photo]')
      panels.forEach((panel, i) => {
        const trigger = markers[i]
        const viewport = () => document.documentElement.clientHeight
        gsap.fromTo(panel, { rotation: desktop ? 30 : 14, y: desktop ? 40 : 24 }, {
          rotation: 0,
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger,
            start: 'top bottom',
            end: () => `+=${Math.round((viewport() + panel.offsetHeight) * .1)}`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        })
        gsap.fromTo(photos[i], { scale: 1 }, {
          scale: .5,
          ease: 'none',
          scrollTrigger: {
            trigger,
            start: 'top bottom',
            end: () => `+=${Math.round((viewport() + panel.offsetHeight) * .5)}`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        })
      })
    }, root)
    return () => media.revert()
  }, [])

  return (
    <section ref={section} id="gallery" aria-labelledby="gallery-title" className="relative isolate overflow-clip bg-[linear-gradient(180deg,#f2e5ca_0%,#ebcd91_53%,#e8a628_100%)] pt-7 text-[#1d3b2a] md:pt-12">
      <h2 id="gallery-title" className="sr-only">For You · Life at GDGC MSIT</h2>
      <p className="relative z-10 text-center font-mono text-sm font-bold tracking-[.16em] uppercase">Life at GDGC MSIT</p>
      <svg aria-hidden="true" viewBox="0 0 1200 320" className="pointer-events-none absolute top-10 left-0 w-full text-[#156b5b] md:top-12">
        <text x="600" y="290" textAnchor="middle" textLength="1140" lengthAdjust="spacingAndGlyphs" fill="currentColor" fontSize="360" fontFamily="Tektur, Manrope, sans-serif" fontWeight="900">FOR YOU</text>
      </svg>
      <div className={`${frame} relative pt-[clamp(6.5rem,25vw,10rem)] pb-[14svh] md:pt-[max(12rem,25vw)] md:pb-[30svh] motion-reduce:pb-10`}>
        {chapterPhotos.map((photo, index) => (
          <div key={photo.id} className="contents">
            {index > 0 && <div aria-hidden="true" className="h-[12svh] md:h-[30svh] motion-reduce:h-6" />}
            <div data-for-you-marker aria-hidden="true" className="h-0" />
            <div className="relative motion-safe:[@media(min-height:760px)]:sticky motion-safe:[@media(min-height:760px)]:top-16 motion-safe:md:[@media(min-height:600px)]:sticky motion-safe:md:[@media(min-height:600px)]:top-20" style={{ zIndex: index + 1 }}>
              <GalleryPhoto photo={photo} reverse={index % 2 === 1} />
            </div>
          </div>
        ))}
      </div>
      <div className={`${frame} relative z-10 pb-6`}>
        <a href="https://gdgcmsit.netlify.app/#About" className="inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4">Photography: official GDGC MSIT website ↗</a>
      </div>
    </section>
  )
}
