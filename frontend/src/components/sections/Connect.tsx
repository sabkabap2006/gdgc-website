import { socialLinks } from '../../chapter'
import { frame, subtle, meta } from '../../layout'
import type { PortalTab } from '../portal/PortalView'

export default function Connect({ onOpenPortal }: { onOpenPortal: (tab: PortalTab) => void }) {
  return (
      <section id="connect" aria-labelledby="connect-title" className="border-t border-campus-line bg-campus-card">
        <div className={`${frame} grid items-center gap-5 py-10 md:grid-cols-[1.2fr_1fr] md:py-14`}>
          <div>
            <p className={`${meta} mb-3 font-bold text-campus-accent`}>06 / GET INVOLVED</p>
            <h2 id="connect-title" className="font-arcade text-[clamp(2.3rem,5vw,4.5rem)] leading-none font-bold tracking-[-.06em]">Come build with us.</h2>
            <p className={`mt-4 max-w-xl ${subtle}`}>Register as a GDGC MSIT member, follow chapter updates, or sign in to the chapter portal.</p>
          </div>
          <div className="flex flex-wrap gap-2 md:justify-end">
            <button type="button" onClick={() => onOpenPortal('register')} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-campus-solid px-4 text-sm font-extrabold text-campus-on-solid hover:underline">Join as a Member →</button>
            <button type="button" onClick={() => onOpenPortal('admin-login')} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-campus-line bg-campus px-4 text-sm font-bold hover:bg-campus-hover">Admin Portal</button>
            {socialLinks.map(([label, href]) => <a key={label} href={href} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-campus-line bg-campus px-4 text-sm font-bold hover:bg-campus-hover">{label} <span aria-hidden="true">↗</span></a>)}
          </div>
        </div>
      </section>
  )
}
