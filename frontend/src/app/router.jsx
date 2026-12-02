import { Suspense } from 'react'
import { createBrowserRouter } from 'react-router'
import NotFoundPage from '../components/NotFoundPage.jsx'
import RequireRole from '../components/RequireRole.jsx'
import { LoadingState } from '../components/StatusStates.jsx'
import AdminLayout from '../components/layout/AdminLayout.jsx'
import AuthLayout from '../components/layout/AuthLayout.jsx'
import UserLayout from '../components/layout/UserLayout.jsx'
import ForgotPasswordPage from '../features/auth/pages/ForgotPasswordPage.jsx'
import LoginPage from '../features/auth/pages/LoginPage.jsx'
import RegisterPage from '../features/auth/pages/RegisterPage.jsx'
import BookDetailPage from '../features/catalog/pages/BookDetailPage.jsx'
import HomePage from '../features/catalog/pages/HomePage.jsx'
import MyLoansPage from '../features/loans/pages/MyLoansPage.jsx'
import MyReservationsPage from '../features/reservations/pages/MyReservationsPage.jsx'
import {
  AdminBooksPage,
  AdminDashboardPage,
  AdminFinesPage,
  AdminPaymentsPage,
  AdminGenresPage,
  AdminPlansPage,
  AdminReviewsPage,
  AdminPolicyPage,
  AdminUsersPage,
  CatalogPage,
  DeskLoansPage,
  DeskPage,
  DeskReservationsPage,
  MyFinesPage,
  PlansPage,
  ProfilePage,
  ReceiptPage,
  WishlistPage,
} from './lazyPages'

// wraps a page in the role guard; role defaults to MEMBER (any signed-in user)
function guarded(path, page, role) {
  return { path, element: <RequireRole role={role}>{page}</RequireRole> }
}

export const router = createBrowserRouter([
  {
    // reader site: glass navbar, footer, bottom nav on phones
    element: <UserLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'books', element: <CatalogPage /> },
      { path: 'books/:id', element: <BookDetailPage /> },
      { path: 'plans', element: <PlansPage /> },
      guarded('me', <ProfilePage />),
      guarded('me/loans', <MyLoansPage />),
      guarded('me/reservations', <MyReservationsPage />),
      guarded('me/fines', <MyFinesPage />),
      guarded('me/wishlist', <WishlistPage />),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    // sign-in pages: split screen with the brand panel, no navbar
    element: <AuthLayout />,
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
    ],
  },
  // printable receipt: no layout, so only the receipt is printed
  guarded(
    'me/fines/receipts/:code',
    // outside every layout, so it brings its own Suspense for the lazily loaded page
    <Suspense fallback={<LoadingState />}>
      <ReceiptPage />
    </Suspense>,
  ),
  {
    // staff area: sidebar layout, only for LIBRARIAN and above
    element: (
      <RequireRole role="LIBRARIAN">
        <AdminLayout />
      </RequireRole>
    ),
    children: [
      guarded('desk', <DeskPage />, 'LIBRARIAN'),
      guarded('desk/loans', <DeskLoansPage />, 'LIBRARIAN'),
      guarded('desk/reservations', <DeskReservationsPage />, 'LIBRARIAN'),
      guarded('admin', <AdminDashboardPage />, 'ADMIN'),
      guarded('admin/books', <AdminBooksPage />, 'ADMIN'),
      guarded('admin/genres', <AdminGenresPage />, 'ADMIN'),
      guarded('admin/reviews', <AdminReviewsPage />, 'ADMIN'),
      guarded('admin/users', <AdminUsersPage />, 'ADMIN'),
      guarded('admin/plans', <AdminPlansPage />, 'ADMIN'),
      guarded('admin/fines', <AdminFinesPage />, 'ADMIN'),
      guarded('admin/payments', <AdminPaymentsPage />, 'ADMIN'),
      guarded('admin/policy', <AdminPolicyPage />, 'ADMIN'),
    ],
  },
])
