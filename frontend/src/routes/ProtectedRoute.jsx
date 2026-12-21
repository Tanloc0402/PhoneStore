import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import Loading from '../components/common/Loading';

/**
 * Chi cho khach hang (CUSTOMER) da dang nhap truy cap.
 * Day chi la trai nghiem nguoi dung - Backend van kiem tra quyen o moi API.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, isAdmin, initializing } = useAuth();
  const location = useLocation();
  if (initializing) return <Loading fullPage />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  return <Outlet />;
}
