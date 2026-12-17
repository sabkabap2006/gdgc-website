import { useEffect, useRef, useState } from 'react'
import { chapter } from '../../chapter'

const pastEvents = [
  { title: 'Build your first AI Agent', date: '2025-02-12', image: 'ai-agent', type: 'AI Workshop' },
  { title: 'Tech Winter Break', date: '2024-12-01', image: 'winter-break', type: 'Study Program' },
  { title: 'Workshop Intro to Figma', date: '2024-11-15', image: 'figma', type: 'Design Workshop' },
  { title: 'Workshop Cloud ft. Web', date: '2024-11-12', image: 'cloud', type: 'Tech Workshop' },
  { title: 'Guides to Hacktoberfest', date: '2024-10-04', image: 'hacktoberfest', type: 'Open Source' },
  { title: 'Gen AI Study Jam', date: '2024-09-23', image: 'study-jam', type: 'Study Jam' },
]
const eventDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

function EventPoster({ event }: { event: (typeof pastEvents)[number] }) {
  const [failed, setFailed] = useState(false)
  return failed
    ? <div className="grid aspect-[16/10] place-items-center bg-campus-card p-4 text-center text-sm font-bold">Poster unavailable</div>
    : <img src={`/events/${event.image}.webp`} alt="" loading="lazy" onError={() => setFailed(true)} className="aspect-[16/10] w-full bg-campus-card object-cover" />
}

export default function PastEvents({ frame }: { frame: string }) {
  const track = useRef<HTMLUListElement>(null)
  const [at, setAt] = useState(0)
  const [lastVisible, setLastVisible] = useState(0)
  const [atEnd, setAtEnd] = useState(false)
  function update() {
    const row = track.current
    if (!row) return
    const start = row.getBoundingClientRect().left
    const cards = Array.from(row.children)
    const nearest = cards.findIndex((card) => card.getBoundingClientRect().left >= start - 2)
    const fullyVisible = cards.filter((card) => card.getBoundingClientRect().right <= start + row.clientWidth + 2).length
    setAt(Math.max(0, nearest))
    setLastVisible(Math.max(nearest, fullyVisible - 1))
    setAtEnd(row.scrollLeft + row.clientWidth >= row.scrollWidth - 2)
  }
  useEffect(() => {
    if (!track.current) return
    const observer = new ResizeObserver(update)
    observer.observe(track.current)
    return () => observer.disconnect()
  }, [])
  function step(direction: -1 | 1) {
    const row = track.current
    if (!row) return
    const card = row.children[at + direction]
    if (!card) return
    const target = card.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft
    row.scrollTo({ left: target, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  return (
    <section id="events" aria-labelledby="events-title" className={`${frame} scroll-mt-4 border-t border-campus-line py-12 md:py-16`}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-2 font-mono text-sm font-bold text-campus-accent">02 / THE EVENT ARCHIVE</p><h2 id="events-title" className="font-arcade text-[clamp(2.5rem,6vw,5rem)] leading-none font-bold tracking-[-.06em]">Past events</h2><p className="mt-3 text-base text-campus-muted">Workshops and study jams from the GDGC MSIT community.</p></div>
        <div className="flex items-center gap-2">
          <span className="mr-1 font-mono text-sm font-bold text-campus-muted tabular-nums" aria-live="polite">{at + 1}{lastVisible > at ? `–${lastVisible + 1}` : ''} / {pastEvents.length}</span>
          <button type="button" aria-label="Previous event" aria-controls="event-track" onClick={() => step(-1)} disabled={at === 0} className="size-11 cursor-pointer rounded-full border border-campus-line bg-campus-card text-lg hover:bg-campus-hover disabled:cursor-default disabled:text-campus-muted">←</button>
          <button type="button" aria-label="Next event" aria-controls="event-track" onClick={() => step(1)} disabled={atEnd} className="size-11 cursor-pointer rounded-full border border-campus-line bg-campus-solid text-lg text-campus-on-solid hover:underline disabled:cursor-default disabled:bg-campus-card disabled:text-campus-muted">→</button>
        </div>
      </div>
      <ul ref={track} id="event-track" onScroll={update} className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:thin]">
        {pastEvents.map((event) => (
          <li key={event.image} className="flex w-[86%] shrink-0 snap-start flex-col overflow-hidden rounded-[20px] border border-campus-line bg-campus-card sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-3rem)/4)]">
            <EventPoster event={event} />
            <div className="flex grow flex-col items-start p-4">
              <p className="text-sm font-bold text-campus-link">{event.type}</p>
              <h3 className="mt-1 text-lg leading-tight font-extrabold">{event.title}</h3>
              <time className="mt-2 text-sm text-campus-muted" dateTime={event.date}>{eventDate.format(new Date(event.date))}</time>
            </div>
          </li>
        ))}
      </ul>
      <a href={chapter} className="mt-4 inline-flex min-h-11 items-center text-sm font-extrabold text-campus-link underline-offset-4 hover:underline">See the official chapter calendar ↗</a>
    </section>
  )
}
