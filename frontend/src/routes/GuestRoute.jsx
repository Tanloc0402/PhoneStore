import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import Loading from '../components/common/Loading';

/** Trang dang nhap / dang ky: neu da dang nhap thi chuyen di. */
export default function GuestRoute() {
  const { isAuthenticated, isAdmin, initializing } = useAuth();
  if (initializing) return <Loading fullPage />;
  if (isAuthenticated) return <Navigate to={isAdmin ? '/admin' : '/'} replace />;
  return <Outlet />;
}
