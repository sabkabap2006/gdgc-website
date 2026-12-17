import { metrics } from '../../chapter'
import { frame, subtle, panel, meta } from '../../layout'

const domains = [
  { title: 'Web & Cloud', description: 'Build for the web and explore cloud tools, as in the chapter’s Cloud ft. Web workshop.', color: '#4282f2', icon: '</>' },
  { title: 'AI & Machine Learning', description: 'Learn alongside other students at Gen AI Study Jams and hands-on AI agent workshops.', color: '#35a653', icon: '✦' },
  { title: 'Design & Content', description: 'Explore interface design with Figma or help tell the stories behind chapter projects and events.', color: '#e84336', icon: '◈' },
]

export default function About() {
  return (
      <section id="about" aria-labelledby="about-title" className={`${frame} scroll-mt-4 py-10 md:py-14`}>
        <div className="grid gap-7 md:grid-cols-[1fr_1.35fr] md:items-end">
          <div>
            <p className={`${meta} mb-3 font-bold text-campus-accent`}>01 / THE CHAPTER</p>
            <h2 id="about-title" className="font-arcade text-4xl leading-tight font-bold tracking-[-.055em] md:text-5xl">Find your people.</h2>
            <p className={`mt-3 max-w-md leading-relaxed ${subtle}`}>We bring developers, designers, and writers together to learn Google technologies and build projects that solve real problems.</p>
          </div>
          <dl className={`grid grid-cols-3 divide-x divide-campus-line ${panel}`}>
            {metrics.map(([value, label]) => <div key={label} className="flex min-w-0 flex-col-reverse gap-1.5 px-2 py-3.5 min-[380px]:px-3 sm:gap-2 sm:px-5 sm:py-4">
              <dt className={`text-xs leading-tight min-[400px]:text-sm ${subtle}`}>{label}</dt><dd className="font-arcade text-[clamp(1.1rem,3.2vw,2.6rem)] leading-none font-bold tracking-tight">{value}</dd>
            </div>)}
          </dl>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {domains.map(({ title, description, icon, color }) => (
            <article key={title} className={`${panel} border-t-4 p-5 motion-safe:transition-transform motion-safe:hover:-translate-y-1`} style={{ borderTopColor: color }}>
              <span aria-hidden="true" className="font-mono text-xl font-bold text-campus-link">{icon}</span>
              <h3 className="mt-2 text-lg font-extrabold">{title}</h3>
              <p className={`mt-2 text-sm leading-relaxed ${subtle}`}>{description}</p>
            </article>
          ))}
        </div>
      </section>
  )
}
