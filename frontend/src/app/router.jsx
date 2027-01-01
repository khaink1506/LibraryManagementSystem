import { createBrowserRouter } from 'react-router'
import NotFoundPage from '../components/NotFoundPage.jsx'
import RequireRole from '../components/RequireRole.jsx'
import RouteErrorPage from '../components/RouteErrorPage.jsx'
import AdminLayout from '../components/layout/AdminLayout.jsx'
import AuthLayout from '../components/layout/AuthLayout.jsx'
import UserLayout from '../components/layout/UserLayout.jsx'
import ForgotPasswordPage from '../features/auth/pages/ForgotPasswordPage.jsx'
import ResetPasswordPage from '../features/auth/pages/ResetPasswordPage.jsx'
import LoginPage from '../features/auth/pages/LoginPage.jsx'
import RegisterPage from '../features/auth/pages/RegisterPage.jsx'
import BookDetailPage from '../features/catalog/pages/BookDetailPage.jsx'
import HomePage from '../features/catalog/pages/HomePage.jsx'
import MyLoansPage from '../features/loans/pages/MyLoansPage.jsx'
import {
  AdminAuthorsPage,
  AdminBooksPage,
  AdminDashboardPage,
  AdminFinesPage,
  AdminGenresPage,
  AdminPolicyPage,
  AdminUsersPage,
  CatalogPage,
  DeskLoansPage,
  DeskPage,
  MyFinesPage,
  ProfilePage,
} from './lazyPages'

// wraps a page in the role guard; role defaults to MEMBER (any signed-in user)
function guarded(path, page, role) {
  return { path, element: <RequireRole role={role}>{page}</RequireRole> }
}

// errorElement on the layout catches its own crash; on each page it keeps the layout around the error.
// Not a pathless wrapper route: that would drop the outlet context UserLayout hands to HomePage.
function withErrorPage({ element, children }) {
  const errorElement = <RouteErrorPage />
  return { element, errorElement, children: children.map((route) => ({ ...route, errorElement })) }
}

export const router = createBrowserRouter(
  [
    {
      // reader site: glass navbar, footer, bottom nav on phones
      element: <UserLayout />,
      children: [
        { index: true, element: <HomePage /> },
        { path: 'books', element: <CatalogPage /> },
        { path: 'books/:id', element: <BookDetailPage /> },
        guarded('me', <ProfilePage />),
        guarded('me/loans', <MyLoansPage />),
        guarded('me/fines', <MyFinesPage />),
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
        { path: 'reset-password', element: <ResetPasswordPage /> },
      ],
    },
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
        guarded('admin', <AdminDashboardPage />, 'ADMIN'),
        guarded('admin/books', <AdminBooksPage />, 'ADMIN'),
        guarded('admin/genres', <AdminGenresPage />, 'ADMIN'),
        guarded('admin/authors', <AdminAuthorsPage />, 'LIBRARIAN'),
        guarded('admin/users', <AdminUsersPage />, 'ADMIN'),
        guarded('admin/fines', <AdminFinesPage />, 'ADMIN'),
        guarded('admin/policy', <AdminPolicyPage />, 'ADMIN'),
      ],
    },
  ].map(withErrorPage),
)
