import { frame, subtle, meta } from '../../layout'
import type { PortalTab } from '../portal/PortalView'

export default function SiteFooter({
  onReplay,
  onOpenPortal,
}: {
  onReplay: () => void
  onOpenPortal: (tab: PortalTab) => void
}) {
  return (
      <footer className="border-t border-campus-line bg-campus-footer">
        <div className={`${frame} flex flex-wrap items-center justify-between gap-x-5 gap-y-1 py-4 ${meta} ${subtle}`}>
          <span>GDGC MSIT · Kolkata, India</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <button type="button" onClick={() => onOpenPortal('register')} className="min-h-11 cursor-pointer hover:text-campus-link">Join GDGC</button>
            <button type="button" onClick={() => onOpenPortal('member-login')} className="min-h-11 cursor-pointer hover:text-campus-link">Member Login</button>
            <button type="button" onClick={() => onOpenPortal('admin-login')} className="min-h-11 cursor-pointer hover:text-campus-link">Admin Login</button>
            <button type="button" onClick={onReplay} className="min-h-11 cursor-pointer hover:text-campus-link motion-reduce:hidden">Replay intro ↺</button>
          </div>
        </div>
      </footer>
  )
}
