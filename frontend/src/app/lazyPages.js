import { lazy } from 'react'

// pages loaded on demand. Staff pages: readers never download them (or Recharts, used only by the dashboard).
// CatalogPage: keeps the MUI Autocomplete/Slider/Radio of its filters out of the first download.
// The Suspense fallback lives in PageTransition.
export const DeskPage = lazy(() => import('../features/desk/pages/DeskPage.jsx'))
export const DeskLoansPage = lazy(() => import('../features/desk/pages/DeskLoansPage.jsx'))
export const DeskReservationsPage = lazy(() => import('../features/desk/pages/DeskReservationsPage.jsx'))
export const AdminDashboardPage = lazy(() => import('../features/analytics/pages/AdminDashboardPage.jsx'))
export const AdminBooksPage = lazy(() => import('../features/admin/pages/AdminBooksPage.jsx'))
export const AdminGenresPage = lazy(() => import('../features/admin/pages/AdminGenresPage.jsx'))
export const AdminUsersPage = lazy(() => import('../features/admin/pages/AdminUsersPage.jsx'))
export const AdminPlansPage = lazy(() => import('../features/admin/pages/AdminPlansPage.jsx'))
export const AdminFinesPage = lazy(() => import('../features/admin/pages/AdminFinesPage.jsx'))
export const AdminPaymentsPage = lazy(() => import('../features/admin/pages/AdminPaymentsPage.jsx'))
export const AdminReviewsPage = lazy(() => import('../features/admin/pages/AdminReviewsPage.jsx'))
export const AdminPolicyPage = lazy(() => import('../features/admin/pages/AdminPolicyPage.jsx'))
export const CatalogPage = lazy(() => import('../features/catalog/pages/CatalogPage.jsx'))
// fines: the pay dialog and the simulated checkout are only needed by readers who owe something
export const MyFinesPage = lazy(() => import('../features/fines/pages/MyFinesPage.jsx'))
export const ReceiptPage = lazy(() => import('../features/fines/pages/ReceiptPage.jsx'))
// plans: the purchase dialog shares the simulated checkout with the fines page
export const PlansPage = lazy(() => import('../features/membership/pages/PlansPage.jsx'))
export const WishlistPage = lazy(() => import('../features/wishlist/pages/WishlistPage.jsx'))
export const ProfilePage = lazy(() => import('../features/me/pages/ProfilePage.jsx'))
