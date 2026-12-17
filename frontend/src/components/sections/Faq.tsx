import { questions } from '../../chapter'
import { frame, subtle, meta } from '../../layout'

export default function Faq() {
  return (
      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-4 border-t border-campus-line">
        <div className={`${frame} grid gap-6 py-10 md:grid-cols-[1fr_1.35fr] md:py-14`}>
          <div><p className={`${meta} mb-3 font-bold text-campus-accent`}>05 / FAQ</p><h2 id="faq-title" className="font-arcade text-4xl font-bold tracking-[-.055em]">Good to know.</h2></div>
          <div>
            {questions.map(([question, answer]) => (
              <details key={question} className="group border-b border-campus-line">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-2 text-base font-bold [&::-webkit-details-marker]:hidden">{question}<span aria-hidden="true" className="shrink-0 font-mono text-campus-link transition-transform group-open:rotate-45">+</span></summary>
                <p className={`pb-4 leading-relaxed ${subtle}`}>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
  )
}
