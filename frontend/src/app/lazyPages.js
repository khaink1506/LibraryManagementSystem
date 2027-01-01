import { lazy } from 'react'

// pages loaded on demand. Staff pages: readers never download them.
// CatalogPage: keeps the MUI Autocomplete/Slider/Radio of its filters out of the first download.
// The Suspense fallback lives in PageTransition.
export const DeskPage = lazy(() => import('../features/desk/pages/DeskPage.jsx'))
export const DeskLoansPage = lazy(() => import('../features/desk/pages/DeskLoansPage.jsx'))
export const AdminDashboardPage = lazy(() => import('../features/admin/pages/AdminDashboardPage.jsx'))
export const AdminAuthorsPage = lazy(() => import('../features/admin/pages/AdminAuthorsPage.jsx'))
export const AdminBooksPage = lazy(() => import('../features/admin/pages/AdminBooksPage.jsx'))
export const AdminGenresPage = lazy(() => import('../features/admin/pages/AdminGenresPage.jsx'))
export const AdminUsersPage = lazy(() => import('../features/admin/pages/AdminUsersPage.jsx'))
export const AdminFinesPage = lazy(() => import('../features/admin/pages/AdminFinesPage.jsx'))
export const AdminPolicyPage = lazy(() => import('../features/admin/pages/AdminPolicyPage.jsx'))
export const CatalogPage = lazy(() => import('../features/catalog/pages/CatalogPage.jsx'))
export const MyFinesPage = lazy(() => import('../features/fines/pages/MyFinesPage.jsx'))
export const ProfilePage = lazy(() => import('../features/me/pages/ProfilePage.jsx'))
