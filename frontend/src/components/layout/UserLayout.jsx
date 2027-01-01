import Drawer from '@mui/material/Drawer'
import { BookMarked, LayoutDashboard, LogIn, Menu, Search, User, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, NavLink } from 'react-router'
import { hasRole } from '../../features/auth/roles'
import Brand from './Brand'
import CommandPalette, { SearchTrigger } from './CommandPalette'
import Footer from './Footer'
import { useCommandPaletteHotkey } from './hotkeys'
import { ACCOUNT_LINKS, READER_LINKS, TOP_LINKS, staffHome, visibleLinks } from './navItems'
import NotificationBell from './NotificationBell'
import PageTransition from './PageTransition'
import ThemeToggle, { ICON_BUTTON } from './ThemeToggle'
import UserMenu from './UserMenu'

export default function UserLayout() {
  const { user, status } = useSelector((state) => state.auth)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  // the home hero has its own search form; the header's is hidden while that one is on screen
  const [heroSearchVisible, setHeroSearchVisible] = useState(false)
  // invisible (not hidden) keeps the layout slot and still drops the button from the tab order
  const headerSearch = `transition-opacity duration-200 ${heroSearchVisible ? 'invisible opacity-0' : ''}`
  useCommandPaletteHotkey(setPaletteOpen)
  const isReader = hasRole(user, 'MEMBER')

  const links = visibleLinks(TOP_LINKS, user)

  return (
    // clip, not hidden: overflow-x-hidden would turn this into a scroll box and break every sticky child
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-surface px-4 py-2 shadow-lift focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Bỏ qua tới nội dung chính
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-[var(--glass)] backdrop-blur-md">
        {/* narrow phones: tighten so the brand and every button fit down to 320px */}
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-1 px-4 max-[390px]:gap-0 max-[390px]:px-3 max-[390px]:[&_.size-10]:w-9 sm:gap-2 sm:px-6">
          <button type="button" className={`${ICON_BUTTON} -ml-2 md:hidden`} onClick={() => setDrawerOpen(true)} aria-label="Mở menu">
            <Menu size={20} />
          </button>
          <Brand />

          <nav className="ml-4 hidden items-center gap-0.5 whitespace-nowrap lg:flex" aria-label="Điều hướng chính">
            {links.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className="relative rounded-full px-3 py-2 text-sm font-medium">
                {({ isActive: matches }) => {
                  // "Thể loại" (/#the-loai) is a section of the home page, never the active page
                  const isActive = matches && !to.includes('#')
                  return (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="reader-nav-pill"
                        className="absolute inset-0 rounded-full bg-accent/10"
                        transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                      />
                    )}
                    <span className={`relative ${isActive ? 'text-accent' : 'text-muted transition-colors hover:text-fg'}`}>{label}</span>
                  </>
                  )
                }}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-0.5 max-[390px]:gap-0 sm:gap-1.5">
            <SearchTrigger label="Tìm sách…" onClick={() => setPaletteOpen(true)} className={`w-56 max-xl:hidden ${headerSearch}`} />
            <button type="button" className={`${ICON_BUTTON} xl:hidden ${headerSearch}`} onClick={() => setPaletteOpen(true)} aria-label="Mở tìm kiếm nhanh">
              <Search size={19} aria-hidden="true" />
            </button>
            {/* phones reach the loans page from the bottom nav */}
            {isReader && (
              <Link to="/me/loans" className={`${ICON_BUTTON} max-md:hidden`} aria-label="Sách đang mượn" title="Sách đang mượn">
                <BookMarked size={19} aria-hidden="true" />
              </Link>
            )}
            {isReader && <NotificationBell />}
            <ThemeToggle />
            {status === 'ready' &&
              (user ? (
                <UserMenu />
              ) : (
                <div className="flex items-center gap-1.5">
                  <Link to="/login" className="hidden rounded-control px-3.5 py-2 text-sm font-semibold text-fg hover:bg-surface-2 sm:block">
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    className="accent-gradient rounded-control px-3 py-2 text-sm font-semibold whitespace-nowrap text-white sm:px-4 shadow-soft transition-transform active:scale-[0.98]"
                  >
                    Đăng ký
                  </Link>
                </div>
              ))}
          </div>
        </div>
      </header>

      {/* extra bottom padding on phones so the bottom nav never covers content */}
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 pb-28 sm:px-6 md:pb-16">
        <PageTransition context={{ setHeroSearchVisible }} />
      </main>

      <Footer />
      <BottomNav user={user} />
      <MobileDrawer user={user} open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}

function BottomNav({ user }) {
  // five slots at most: the catalog stays reachable from the home page and the drawer
  const items = user
    ? [
        ...visibleLinks(READER_LINKS, user).filter((l) => l.to !== '/books'),
        { to: '/me', label: 'Tài khoản', icon: User, end: true },
      ]
    : [...visibleLinks(READER_LINKS, user), { to: '/login', label: 'Đăng nhập', icon: LogIn }]

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-[var(--glass)] pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      aria-label="Điều hướng nhanh"
    >
      <ul className="mx-auto flex max-w-md justify-around px-2">
        {items.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink to={to} end={end} className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium">
              {({ isActive }) => (
                <>
                  <Icon size={20} className={isActive ? 'text-accent' : 'text-muted'} aria-hidden="true" />
                  <span className={isActive ? 'text-accent' : 'text-muted'}>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function MobileDrawer({ user, open, onClose }) {
  const staffTo = staffHome(user)
  const groups = [
    // the home page sections come from the navbar links
    { title: 'Khám phá', links: [...visibleLinks(READER_LINKS, user), ...TOP_LINKS.filter((l) => l.to.includes('#'))] },
    { title: 'Tài khoản', links: visibleLinks(ACCOUNT_LINKS, user) },
  ]
  if (staffTo) groups.push({ title: 'Nhân viên', links: [{ to: staffTo, label: 'Khu làm việc', icon: LayoutDashboard }] })

  return (
    <Drawer open={open} onClose={onClose} slotProps={{ paper: { className: 'w-72 !rounded-none !border-y-0 !border-l-0' } }}>
      <div className="flex h-16 items-center justify-between border-b border-line px-4">
        <Brand onClick={onClose} />
        <button type="button" className={ICON_BUTTON} onClick={onClose} aria-label="Đóng menu">
          <X size={20} />
        </button>
      </div>
      <nav className="space-y-5 p-3" aria-label="Menu">
        {groups
          .filter((g) => g.links.length > 0)
          .map((group) => (
            <div key={group.title}>
              <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-muted uppercase">{group.title}</p>
              {group.links.map(({ to, label, icon: Icon, end }) => {
                // a hash link is never "the active page", so it is a plain Link
                const Item = to.includes('#') ? Link : NavLink
                const style = (isActive) =>
                  `flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-accent/10 text-accent' : 'text-fg hover:bg-surface-2'
                  }`
                return (
                  <Item
                    key={to}
                    to={to}
                    end={Item === NavLink ? end : undefined}
                    onClick={onClose}
                    className={Item === NavLink ? ({ isActive }) => style(isActive) : style(false)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    {label}
                  </Item>
                )
              })}
            </div>
          ))}
      </nav>
    </Drawer>
  )
}
