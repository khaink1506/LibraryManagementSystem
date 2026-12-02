import {
  ArrowLeftRight,
  BookMarked,
  BookOpen,
  CalendarClock,
  Compass,
  ConciergeBell,
  CreditCard,
  FolderTree,
  Gem,
  Heart,
  LayoutDashboard,
  MessageSquareText,
  Library,
  Receipt,
  Settings,
  User,
  Users,
  Wallet,
} from 'lucide-react'
import { hasRole } from '../../features/auth/roles'

// role: null = visible to everyone, including visitors
export const READER_LINKS = [
  { to: '/', label: 'Khám phá', icon: Compass, role: null, end: true },
  { to: '/books', label: 'Kho sách', icon: Library, role: null },
  { to: '/plans', label: 'Gói thành viên', icon: Gem, role: null },
  { to: '/me/loans', label: 'Đang mượn', icon: BookMarked, role: 'MEMBER' },
  { to: '/me/reservations', label: 'Đã đặt', icon: CalendarClock, role: 'MEMBER' },
  { to: '/me/wishlist', label: 'Yêu thích', icon: Heart, role: 'MEMBER' },
]

// text links in the desktop navbar (wishlist has its own heart icon there)
export const TOP_LINKS = [
  { to: '/books', label: 'Sách', role: null },
  { to: '/#the-loai', label: 'Thể loại', role: null },
  { to: '/me/loans', label: 'Đang mượn', role: 'MEMBER' },
  { to: '/plans', label: 'Gói', role: null },
]

export const ACCOUNT_LINKS = [
  { to: '/me', label: 'Hồ sơ', icon: User, role: 'MEMBER', end: true },
  { to: '/me/fines', label: 'Phạt của tôi', icon: Receipt, role: 'MEMBER' },
  { to: '/plans', label: 'Gói của tôi', icon: Gem, role: 'MEMBER' },
]

// sidebar of the staff area, grouped into sections; badge: which useStaffCounts number to show on the link
export const STAFF_SECTIONS = [
  {
    title: 'Tổng quan',
    links: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, role: 'ADMIN', end: true }],
  },
  {
    title: 'Lưu thông',
    links: [
      // end: stay unhighlighted on /desk/loans
      { to: '/desk', label: 'Quầy thủ thư', icon: ConciergeBell, role: 'LIBRARIAN', badge: 'desk', end: true },
      { to: '/desk/loans', label: 'Mượn / Trả', icon: ArrowLeftRight, role: 'LIBRARIAN' },
      { to: '/desk/reservations', label: 'Đặt trước', icon: CalendarClock, role: 'LIBRARIAN' },
    ],
  },
  {
    title: 'Danh mục',
    links: [
      { to: '/admin/books', label: 'Sách', icon: BookOpen, role: 'ADMIN' },
      { to: '/admin/genres', label: 'Thể loại', icon: FolderTree, role: 'ADMIN' },
      { to: '/admin/reviews', label: 'Đánh giá', icon: MessageSquareText, role: 'ADMIN' },
    ],
  },
  {
    title: 'Bạn đọc',
    links: [
      { to: '/admin/users', label: 'Người dùng', icon: Users, role: 'ADMIN' },
      { to: '/admin/plans', label: 'Gói thành viên', icon: Gem, role: 'ADMIN' },
    ],
  },
  {
    title: 'Tài chính',
    links: [
      { to: '/admin/fines', label: 'Phạt', icon: Wallet, role: 'ADMIN', badge: 'fines' },
      { to: '/admin/payments', label: 'Thanh toán', icon: CreditCard, role: 'ADMIN' },
    ],
  },
  {
    title: 'Hệ thống',
    links: [{ to: '/admin/policy', label: 'Cài đặt', icon: Settings, role: 'ADMIN' }],
  },
]

export function visibleLinks(links, user) {
  return links.filter((link) => link.role === null || hasRole(user, link.role))
}

export function visibleSections(user) {
  return STAFF_SECTIONS.map((section) => ({ ...section, links: visibleLinks(section.links, user) })).filter(
    (section) => section.links.length > 0,
  )
}

// every page the user may open, flat; used by the command palette
export function allLinks(user) {
  const links = [
    ...visibleLinks(READER_LINKS, user),
    ...visibleLinks(ACCOUNT_LINKS, user),
    ...visibleSections(user).flatMap((section) => section.links),
  ]
  // /plans is both a reader link and an account link; list each page once
  return links.filter((link, i) => links.findIndex((other) => other.to === link.to) === i)
}

// first staff page the user can open, or null for members/visitors
export function staffHome(user) {
  if (hasRole(user, 'ADMIN')) return '/admin'
  if (hasRole(user, 'LIBRARIAN')) return '/desk'
  return null
}
