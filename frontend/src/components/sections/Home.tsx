import { useEffect, useState } from 'react'
import { chapter } from '../../chapter'
import { frame } from '../../layout'
import SiteHeader from '../layout/SiteHeader'
import Hero from './Hero'
import WhatWeShift from './WhatWeShift'
import About from './About'
import PastEvents from './PastEvents'
import ChapterGlobe from './ChapterGlobe'
import ChapterGallery from './ChapterGallery'
import ChapterNotes from './ChapterNotes'
import Faq from './Faq'
import Connect from './Connect'
import SiteFooter from '../layout/SiteFooter'
import PortalView, { type PortalTab } from '../portal/PortalView'

function tabFromHash(hash: string): PortalTab | null {
  if (hash === '#join' || hash === '#register') return 'register'
  if (hash === '#member-login') return 'member-login'
  if (hash === '#admin') return 'admin-login'
  return null
}

function hashForTab(tab: PortalTab): string {
  if (tab === 'admin-login') return '#admin'
  if (tab === 'member-login') return '#member-login'
  return '#join'
}

export default function Home({ onReplay, heading, entered }: { onReplay: () => void; heading: React.RefObject<HTMLHeadingElement | null>; entered: boolean }) {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try { return localStorage.getItem('gdgc-theme') === 'light' ? 'light' : 'dark' } catch { return 'dark' }
  })
  const [portalTab, setPortalTab] = useState<PortalTab | null>(() => tabFromHash(window.location.hash))

  useEffect(() => {
    try { localStorage.setItem('gdgc-theme', theme) } catch { /* The toggle still works without storage. */ }
  }, [theme])

  useEffect(() => {
    const onHashChange = () => setPortalTab(tabFromHash(window.location.hash))
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  function openPortal(tab: PortalTab) {
    setPortalTab(tab)
    const nextHash = hashForTab(tab)
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash)
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function closePortal(targetHash?: string) {
    setPortalTab(null)
    if (targetHash) {
      window.history.pushState(null, '', targetHash)
      requestAnimationFrame(() => {
        document.getElementById(targetHash.slice(1))?.scrollIntoView({ block: 'start' })
      })
    } else {
      window.history.pushState(null, '', '#top')
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }

  return (
    <div data-campus-theme={theme} className="min-h-svh overflow-x-clip bg-campus text-campus-ink">
      <SiteHeader
        theme={theme}
        onToggleTheme={() => setTheme((value) => value === 'dark' ? 'light' : 'dark')}
        onOpenPortal={openPortal}
        onNavigateHome={closePortal}
      />
      {portalTab ? (
        <PortalView initialTab={portalTab} onBack={() => closePortal()} />
      ) : (
        <>
          <Hero heading={heading} entered={entered} onOpenPortal={openPortal} />
          <WhatWeShift />
          <About />
          <PastEvents frame={frame} />
          <ChapterGlobe chapterUrl={chapter} />
          <ChapterGallery frame={frame} />
          <ChapterNotes />
          <Faq />
          <Connect onOpenPortal={openPortal} />
        </>
      )}
      <SiteFooter onReplay={onReplay} onOpenPortal={openPortal} />
    </div>
  )
}
