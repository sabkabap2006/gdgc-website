import { article } from '../../chapter'
import { frame, subtle, panel, meta, link } from '../../layout'

export default function ChapterNotes() {
  return (
      <div className={`${frame} py-12 md:py-16`}>
        <section id="blog" aria-labelledby="blog-title" className={`${panel} scroll-mt-4`}>
          <p className={`${meta} flex justify-between gap-3 border-b border-campus-line px-4 py-3 font-bold text-campus-accent`}><span>CHAPTER NOTES</span><span>04</span></p>
          <div className="p-5 md:p-6">
            <h2 id="blog-title" className="text-2xl font-semibold tracking-tight">Tech Winter Break</h2>
            <p className={`mt-2 leading-relaxed ${subtle}`}>The GDGC MSIT content team shares how Tech Winter Break prepared members for the 2025 Solution Challenge.</p>
            <a href={article} className={`${link} mt-2 text-sm font-bold text-campus-link`}>Read the article ↗</a>
          </div>
        </section>
      </div>
  )
}
