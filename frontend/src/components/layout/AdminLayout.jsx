import Drawer from '@mui/material/Drawer'
import ListItemIcon from '@mui/material/ListItemIcon'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Popover from '@mui/material/Popover'
import Tooltip from '@mui/material/Tooltip'
import {
  AlarmClock,
  ArrowRight,
  Bell,
  BellOff,
  BookPlus,
  Check,
  ChevronRight,
  ChevronsUpDown,
  Compass,
  HandCoins,
  LayoutDashboard,
  Menu as MenuIcon,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ScanLine,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, NavLink, matchPath, useLocation } from 'react-router'
import { hasRole, ROLE_LABELS } from '../../features/auth/roles'
import Avatar from '../Avatar'
import CommandPalette, { SearchTrigger } from './CommandPalette'
import { useCommandPaletteHotkey } from './hotkeys'
import { staffHome, visibleSections } from './navItems'
import PageTransition from './PageTransition'
import ThemeToggle, { ICON_BUTTON } from './ThemeToggle'
import UserMenu from './UserMenu'
import { badgeFor, useStaffCounts } from './useStaffCounts'

const COLLAPSED_KEY = 'admin-sidebar-collapsed'

const BADGE_TONES = {
  red: 'bg-[#d92d20] text-white',
  amber: 'bg-[#f79009] text-white',
  accent: 'accent-gradient text-white',
}

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}

export default function AdminLayout() {
  const user = useSelector((state) => state.auth.user)
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  useCommandPaletteHotkey(setPaletteOpen)
  const counts = useStaffCounts(user)

  const sections = visibleSections(user)
  const current = sections.flatMap((s) => s.links).find((link) => matchPath({ path: link.to, end: true }, pathname))

  function toggleCollapsed() {
    setCollapsed((value) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, value ? '0' : '1')
      } catch {
        // storage blocked: the choice just is not remembered
      }
      return !value
    })
  }

  return (
    <div className="min-h-screen">
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line bg-surface transition-[width] duration-200 lg:flex ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <SidebarContent sections={sections} user={user} counts={counts} collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      </aside>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} slotProps={{ paper: { className: 'w-72 !rounded-none !border-y-0 !border-l-0' } }}>
        <div className="absolute top-3.5 right-3">
          <button type="button" className={ICON_BUTTON} onClick={() => setDrawerOpen(false)} aria-label="Đóng menu">
            <X size={20} />
          </button>
        </div>
        <SidebarContent sections={sections} user={user} counts={counts} collapsed={false} onNavigate={() => setDrawerOpen(false)} />
      </Drawer>

      <div className={`transition-[padding] duration-200 ${collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-30 border-b border-line bg-[var(--glass)] backdrop-blur-md">
          <div className="flex h-16 items-center gap-2 px-4 sm:px-6 lg:px-8">
            <button type="button" className={`${ICON_BUTTON} -ml-2 lg:hidden`} onClick={() => setDrawerOpen(true)} aria-label="Mở menu">
              <MenuIcon size={20} />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              <Link to={staffHome(user)} className="hidden shrink-0 text-muted hover:text-fg sm:block">
                Khu làm việc
              </Link>
              <ChevronRight size={14} className="hidden shrink-0 text-muted sm:block" aria-hidden="true" />
              <span className="truncate font-semibold" aria-current="page">
                {current?.label ?? 'Khu làm việc'}
              </span>
            </nav>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <SearchTrigger onClick={() => setPaletteOpen(true)} className="max-sm:w-10 max-sm:justify-center max-sm:px-0 lg:w-64" />
              <NewMenu user={user} />
              <StaffBell counts={counts} />
              <UserMenu inStaffArea />
            </div>
          </div>
        </header>
        {/* isolate: the glow stays behind the page content */}
        <main id="main" className="relative isolate mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,var(--glow),transparent)]"
            aria-hidden="true"
          />
          <PageTransition />
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}

// "Khu làm việc" ⇄ "Trang bạn đọc"
function WorkspaceSwitcher({ user, collapsed, onNavigate }) {
  const [anchor, setAnchor] = useState(null)
  const close = () => setAnchor(null)
  const button = (
    <button
      type="button"
      onClick={(e) => setAnchor(e.currentTarget)}
      className={`flex w-full items-center gap-2.5 rounded-control p-1.5 text-left transition-colors hover:bg-surface-2 ${collapsed ? 'justify-center' : ''}`}
      aria-haspopup="menu"
      aria-expanded={Boolean(anchor)}
      aria-label="Chuyển khu vực"
    >
      <span className="accent-gradient flex size-9 shrink-0 items-center justify-center rounded-[10px] text-white shadow-soft">
        <LayoutDashboard size={18} aria-hidden="true" />
      </span>
      {!collapsed && (
        <>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold">Thư viện</span>
            <span className="block truncate text-xs text-muted">Khu làm việc</span>
          </span>
          <ChevronsUpDown size={16} className="shrink-0 text-muted" aria-hidden="true" />
        </>
      )}
    </button>
  )
  return (
    <>
      {collapsed ? (
        <Tooltip title="Chuyển khu vực" placement="right">
          {button}
        </Tooltip>
      ) : (
        button
      )}
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        slotProps={{ paper: { className: 'mt-1 min-w-56 !rounded-2xl', elevation: 1 } }}
      >
        <MenuItem component={Link} to={staffHome(user)} onClick={() => {
            close()
            onNavigate?.()
          }}>
          <ListItemIcon>
            <LayoutDashboard size={18} />
          </ListItemIcon>
          <span className="flex-1">Khu làm việc</span>
          <Check size={16} className="text-accent" aria-label="Đang ở đây" />
        </MenuItem>
        <MenuItem component={Link} to="/" onClick={() => {
            close()
            onNavigate?.()
          }}>
          <ListItemIcon>
            <Compass size={18} />
          </ListItemIcon>
          Trang bạn đọc
        </MenuItem>
      </Menu>
    </>
  )
}

function SidebarContent({ sections, user, counts, collapsed, onNavigate, onToggleCollapsed }) {
  const isAdmin = hasRole(user, 'ADMIN')
  return (
    <>
      <div className={`flex h-16 shrink-0 items-center border-b border-line ${collapsed ? 'justify-center px-2' : 'px-3'}`}>
        <WorkspaceSwitcher user={user} collapsed={collapsed} onNavigate={onNavigate} />
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto p-3" aria-label="Điều hướng quản trị">
        {sections.map((section) => (
          <div key={section.title}>
            {collapsed ? (
              <div className="mx-auto mb-2 h-px w-6 bg-line first:hidden" aria-hidden="true" />
            ) : (
              <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-muted uppercase">{section.title}</p>
            )}
            <ul className="space-y-0.5">
              {section.links.map((link) => (
                <li key={link.to}>
                  <SidebarLink link={link} badge={badgeFor(link.badge, counts)} collapsed={collapsed} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="flex flex-col gap-2 border-t border-line p-3">
        {isAdmin && !collapsed && counts?.activeLoans !== undefined && (
          <Link
            to="/desk"
            onClick={onNavigate}
            className="group rounded-control border border-line bg-surface-2/60 p-3.5 transition-colors hover:border-accent/40"
          >
            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">Hôm nay</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <p>
                <span className="tabular block text-xl font-bold">{counts.activeLoans}</span>
                <span className="text-xs text-muted">đang cho mượn</span>
              </p>
              <p>
                <span className={`tabular block text-xl font-bold ${counts.overdue > 0 ? 'text-[#d92d20] dark:text-[#f97066]' : ''}`}>{counts.overdue}</span>
                <span className="text-xs text-muted">quá hạn</span>
              </p>
            </div>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent">
              Mở quầy thủ thư <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        )}

        <div className={`flex items-center gap-1 ${collapsed ? 'flex-col' : ''}`}>
          <ThemeToggle />
          {onToggleCollapsed && (
            <Tooltip title={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'} placement="right">
              <button type="button" onClick={onToggleCollapsed} className={ICON_BUTTON} aria-label={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}>
                {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              </button>
            </Tooltip>
          )}
        </div>

        <Link
          to="/me"
          onClick={onNavigate}
          className={`flex items-center gap-3 rounded-control p-1.5 transition-colors hover:bg-surface-2 ${collapsed ? 'justify-center' : ''}`}
          aria-label={collapsed ? `Hồ sơ của ${user.fullName}` : undefined}
        >
          <Avatar name={user.fullName} src={user.avatarUrl} size={34} />
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{user.fullName}</span>
              <span className="block truncate text-xs text-muted">{ROLE_LABELS[user.role]}</span>
            </span>
          )}
        </Link>
      </div>
    </>
  )
}

function SidebarLink({ link, badge, collapsed, onNavigate }) {
  const { to, label, icon: Icon, end } = link
  const name = badge ? `${label}, ${badge.value} ${badge.label}` : label
  const item = (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      aria-label={collapsed ? name : undefined}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors ${
          collapsed ? 'justify-center' : ''
        } ${isActive ? 'bg-accent/10 text-accent' : 'text-muted hover:bg-surface-2 hover:text-fg'}`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="accent-gradient absolute top-1.5 bottom-1.5 -left-3 w-0.5 rounded-r-full" aria-hidden="true" />}
          <span className="relative">
            <Icon size={18} aria-hidden="true" />
            {collapsed && badge && (
              <span className={`absolute -top-1 -right-1 size-2 rounded-full ring-2 ring-[var(--surface)] ${BADGE_TONES[badge.tone]}`} aria-hidden="true" />
            )}
          </span>
          {!collapsed && <span className="flex-1">{label}</span>}
          {!collapsed && badge && (
            <span className={`tabular rounded-full px-1.5 text-[11px] leading-[18px] font-bold ${BADGE_TONES[badge.tone]}`} title={`${badge.value} ${badge.label}`}>
              {badge.value > 99 ? '99+' : badge.value}
            </span>
          )}
        </>
      )}
    </NavLink>
  )

  return collapsed ? (
    <Tooltip title={name} placement="right">
      {item}
    </Tooltip>
  ) : (
    item
  )
}

// "+ Tạo mới": a book (admins) or a desk loan
function NewMenu({ user }) {
  const [anchor, setAnchor] = useState(null)
  const close = () => setAnchor(null)
  const isAdmin = hasRole(user, 'ADMIN')
  return (
    <>
      <button
        type="button"
        onClick={(e) => setAnchor(e.currentTarget)}
        className="accent-gradient inline-flex h-10 items-center gap-1.5 rounded-control px-3 text-sm font-semibold text-white shadow-soft transition-transform active:scale-[0.98] max-sm:w-10 max-sm:justify-center max-sm:px-0"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-label="Tạo mới"
      >
        <Plus size={18} aria-hidden="true" />
        <span className="hidden sm:inline">Tạo mới</span>
      </button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { className: 'mt-2 min-w-56 !rounded-2xl', elevation: 1 } }}
      >
        {isAdmin && (
          <MenuItem component={Link} to="/admin/books?new=1" onClick={close}>
            <ListItemIcon>
              <BookPlus size={18} />
            </ListItemIcon>
            Sách mới
          </MenuItem>
        )}
        <MenuItem component={Link} to="/desk" onClick={close}>
          <ListItemIcon>
            <ScanLine size={18} />
          </ListItemIcon>
          Lượt mượn tại quầy
        </MenuItem>
      </Menu>
    </>
  )
}

// staff notifications, from the same numbers as the sidebar badges
function StaffBell({ counts }) {
  const [anchor, setAnchor] = useState(null)
  const close = () => setAnchor(null)
  const items = [
    counts?.overdue > 0 && { key: 'overdue', icon: AlarmClock, tone: 'red', to: '/desk', text: `${counts.overdue} sách đang quá hạn` },
    counts?.holds > 0 && { key: 'holds', icon: PackageCheck, tone: 'green', to: '/desk', text: `${counts.holds} sách đang giữ chờ bạn đọc nhận` },
    counts?.unpaidFines > 0 && { key: 'fines', icon: HandCoins, tone: 'amber', to: '/admin/fines', text: `${counts.unpaidFines} khoản phạt chưa xử lý` },
  ].filter(Boolean)
  const TONES = {
    red: 'bg-[#d92d20]/10 text-[#d92d20] dark:text-[#f97066]',
    amber: 'bg-[#f79009]/10 text-[#b54708] dark:text-[#fdb022]',
    green: 'bg-[#079455]/10 text-[#079455] dark:text-[#47cd89]',
  }

  return (
    <>
      <button
        type="button"
        className={`${ICON_BUTTON} relative`}
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label={items.length > 0 ? `Thông báo, ${items.length} mục` : 'Thông báo'}
        aria-haspopup="dialog"
        aria-expanded={Boolean(anchor)}
      >
        <Bell size={19} aria-hidden="true" />
        {items.length > 0 && (
          <span className="tabular absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f04438] px-1 text-[10px] leading-none font-bold text-white ring-2 ring-[var(--surface)]">
            {items.length}
          </span>
        )}
      </button>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { className: 'mt-2 w-[320px] max-w-[calc(100vw-32px)] !rounded-2xl', elevation: 1 } }}
      >
        <div className="border-b border-line px-4 py-3">
          <p className="font-semibold">Cần xử lý</p>
        </div>
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-sm text-muted">
            <BellOff size={22} aria-hidden="true" />
            Không có việc gì đang chờ.
          </div>
        ) : (
          <ul className="py-1.5">
            {items.map(({ key, icon: Icon, tone, to, text }) => (
              <li key={key}>
                <Link to={to} onClick={close} className="flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-surface-2">
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${TONES[tone]}`}>
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  {text}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Popover>
    </>
  )
}
