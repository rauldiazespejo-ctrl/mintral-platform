import { useState, useCallback } from 'react'
import { Outlet } from 'react-router'
import { motion } from 'framer-motion'
import Sidebar from './Sidebar'
import Navbar from './Navbar'
import Footer from './Footer'
import MobileNav from './MobileNav'
import { useIsMobile } from '@/hooks/use-mobile'
import { useAuth } from '@/hooks/useAuth'

export default function Layout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const isMobile = useIsMobile()
  const { isAuthenticated, isLoading } = useAuth({ redirectOnUnauthenticated: true })

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => !prev)
  }, [])

  if (isLoading) return <div className="min-h-screen grid place-items-center bg-[#090d0f]"><div className="metal-panel rounded-xl px-6 py-5 text-sm text-[#aeb9be]"><span className="mr-3 inline-block size-2 animate-pulse rounded-full bg-[#c8753d]" />Validando sesión segura…</div></div>
  if (!isAuthenticated) return null

  return (
    <div className="app-shell flex min-h-[100dvh]">
      <div className="hidden md:block">
        <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
      </div>

      <header
        className="md:hidden fixed top-0 left-0 right-0 z-30 h-14 flex items-center px-4 bg-[rgba(9,13,15,0.9)] backdrop-blur-xl border-b border-[#2a353a]"
        style={{
          WebkitBackdropFilter: 'blur(18px) saturate(150%)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 place-items-center rounded-md border border-[#c8753d]/40 bg-[#c8753d]/10 font-display text-lg font-bold text-[#df9664]">M</div>
          <div><h1 className="font-display text-lg font-bold uppercase leading-none tracking-[0.08em] text-[#edf1f2]">Mintral</h1><p className="font-mono text-[8px] uppercase tracking-[0.18em] text-[#748188]">Control minero</p></div>
        </div>
      </header>

      <motion.div
        initial={false}
        animate={{ marginLeft: isMobile ? 0 : sidebarCollapsed ? 64 : 220 }}
        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
        className="flex-1 flex flex-col min-w-0"
      >
        <Navbar />

        <main className="flex-1 overflow-x-hidden pt-14 md:pt-0 pb-20 md:pb-0">
          <div className="app-content">
            <Outlet />
          </div>
        </main>

        <div className="hidden md:block">
          <Footer />
        </div>
      </motion.div>

      <MobileNav />
    </div>
  )
}
