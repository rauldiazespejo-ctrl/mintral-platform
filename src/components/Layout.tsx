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

  if (isLoading) return <div className="min-h-screen bg-[#0a0a0a] p-6 text-sm text-[#a1a1a1]">Validando sesión…</div>
  if (!isAuthenticated) return null

  return (
    <div
      className="flex min-h-[100dvh]"
      style={{ background: '#0a0a0a' }}
    >
      <div className="hidden md:block">
        <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
      </div>

      <header
        className="md:hidden fixed top-0 left-0 right-0 z-30 h-14 flex items-center px-4"
        style={{
          background: 'rgba(10,10,10,0.95)',
          backdropFilter: 'blur(12px) saturate(180%)',
          WebkitBackdropFilter: 'blur(12px) saturate(180%)',
          borderBottom: '1px solid #1f1f1f',
        }}
      >
        <div className="flex items-center gap-2.5">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="shrink-0">
            <path d="M4 20L8 8L12 14L16 4L20 20H4Z" stroke="#d4a373" strokeWidth="1.5" strokeLinejoin="round" fill="rgba(212,163,115,0.15)"/>
          </svg>
          <h1 className="text-[15px] font-semibold tracking-tight" style={{ color: '#ededed' }}>
            Mintral
          </h1>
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
          <div className="p-4 md:p-6">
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
