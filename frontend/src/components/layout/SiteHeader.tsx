import { useEffect, useRef, useState } from 'react'
import { nav } from '../../chapter'
import { frame, subtle, link } from '../../layout'
import ChapterMark from './ChapterMark'
import type { PortalTab } from '../portal/PortalView'

export default function SiteHeader({
  theme,
  onToggleTheme,
  onOpenPortal,
  onNavigateHome,
}: {
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  onOpenPortal: (tab: PortalTab) => void
  onNavigateHome: (targetHash?: string) => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [menuOpen])

  return (
      <header className="relative z-30 bg-campus after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[linear-gradient(100deg,#35a653,#e84336,#f9ba08,#4282f2)]">
        <div ref={container} className={`${frame} relative flex min-h-[68px] items-center justify-between gap-2 sm:gap-4`} onKeyDown={(event) => {
          if (event.key === 'Escape' && menuOpen) { setMenuOpen(false); menu.current?.focus() }
        }}>
          <a
            href="#top"
            onClick={(event) => { event.preventDefault(); onNavigateHome('#top') }}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 font-arcade text-lg font-extrabold tracking-tight sm:gap-2.5 sm:text-xl"
          >
            <ChapterMark className="w-7 sm:w-8" />
            GDGC MSIT
          </a>
          <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex">
            {nav.map(({ label, href }) => (
              <a
                key={href}
                href={href}
                onClick={(event) => { event.preventDefault(); onNavigateHome(href) }}
                className={`${link} ${subtle} text-sm font-bold hover:text-campus-link`}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button type="button" aria-label="Light mode" aria-pressed={theme === 'light'} onClick={onToggleTheme} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-campus-line bg-campus-card hover:bg-campus-hover">
              {theme === 'dark'
                ? <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4" /></svg>
                : <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M20.9 13.3A9 9 0 1 1 10.7 3.1a7 7 0 0 0 10.2 10.2Z" /></svg>}
            </button>
            <button
              type="button"
              onClick={() => onOpenPortal('admin-login')}
              className="hidden min-h-11 cursor-pointer items-center rounded-full border border-campus-line bg-campus-card px-4 text-sm font-bold hover:bg-campus-hover md:inline-flex"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => onOpenPortal('register')}
              className="hidden min-h-11 cursor-pointer items-center gap-2 rounded-full border border-campus-line bg-campus-solid px-4 text-sm font-extrabold text-campus-on-solid hover:underline sm:inline-flex"
            >
              Join GDGC
            </button>
            <button ref={menu} type="button" aria-expanded={menuOpen} aria-controls="mobile-nav" onClick={() => setMenuOpen(!menuOpen)} className="min-h-11 cursor-pointer rounded-full border border-campus-line px-3 text-sm font-bold sm:px-4 lg:hidden">{menuOpen ? 'Close' : 'Menu'}</button>
          </div>
          <nav id="mobile-nav" aria-label="Mobile navigation" className={`${menuOpen ? 'flex' : 'hidden'} absolute top-full right-5 left-5 z-30 mt-2 max-h-[calc(100svh-84px)] flex-col overflow-y-auto rounded-xl border border-campus-line bg-campus-card p-3 shadow-lg lg:hidden`}>
            {nav.map(({ label, href }) => (
              <a
                key={href}
                href={href}
                onClick={(event) => { event.preventDefault(); setMenuOpen(false); onNavigateHome(href) }}
                className={`${link} w-full px-3 text-sm font-bold`}
              >
                {label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => { setMenuOpen(false); onOpenPortal('register') }}
              className={`${link} w-full cursor-pointer px-3 text-left text-sm font-bold text-campus-link`}
            >
              Join GDGC (Member Portal)
            </button>
            <button
              type="button"
              onClick={() => { setMenuOpen(false); onOpenPortal('member-login') }}
              className={`${link} w-full cursor-pointer px-3 text-left text-sm font-bold`}
            >
              Member Login
            </button>
            <button
              type="button"
              onClick={() => { setMenuOpen(false); onOpenPortal('admin-login') }}
              className={`${link} w-full cursor-pointer px-3 text-left text-sm font-bold text-campus-accent`}
            >
              Admin Login
            </button>
          </nav>
        </div>
      </header>
  )
}
