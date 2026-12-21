import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FiGrid, FiBox, FiFolder, FiTag, FiShoppingBag, FiUsers, FiPercent, FiStar, FiBarChart2, FiLogOut, FiMenu, FiExternalLink,
} from 'react-icons/fi';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import Loading from '../components/common/Loading';

const MENU = [
  { to: '/admin', label: 'Dashboard', icon: <FiGrid />, end: true },
  { to: '/admin/products', label: 'Quản lý sản phẩm', icon: <FiBox /> },
  { to: '/admin/categories', label: 'Danh mục', icon: <FiFolder /> },
  { to: '/admin/brands', label: 'Thương hiệu', icon: <FiTag /> },
  { to: '/admin/orders', label: 'Đơn hàng', icon: <FiShoppingBag /> },
  { to: '/admin/users', label: 'Khách hàng', icon: <FiUsers /> },
  { to: '/admin/coupons', label: 'Mã giảm giá', icon: <FiPercent /> },
  { to: '/admin/reviews', label: 'Đánh giá', icon: <FiStar /> },
  { to: '/admin/statistics', label: 'Thống kê', icon: <FiBarChart2 /> },
];

/** Giao dien quan tri rieng: sidebar trai + thanh tren. */
export default function AdminLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const onLogout = async () => {
    await logout();
    toast.info('Bạn đã đăng xuất');
    navigate('/login');
  };

  return (
    <div className="ps-admin">
      <aside className={`ps-sidebar ${open ? 'open' : ''}`}>
        <Link to="/admin" className="ps-logo text-white text-decoration-none px-3 py-3 d-block" onClick={() => setOpen(false)}>
          <span className="ps-logo-icon">P</span><span>PHONE<b>Store</b></span>
          <small className="d-block text-white-50 fw-normal mt-1" style={{ fontSize: 12 }}>Trang quản trị</small>
        </Link>
        <nav className="nav flex-column px-2">
          {MENU.map((m) => (
            <NavLink key={m.to} to={m.to} end={m.end} className="nav-link" onClick={() => setOpen(false)}>
              <span className="me-2">{m.icon}</span>{m.label}
            </NavLink>
          ))}
          <hr className="border-secondary" />
          <Link to="/" className="nav-link"><span className="me-2"><FiExternalLink /></span>Xem cửa hàng</Link>
          <button type="button" className="nav-link text-start border-0 bg-transparent" onClick={onLogout}>
            <span className="me-2"><FiLogOut /></span>Đăng xuất
          </button>
        </nav>
      </aside>
      {open && <div className="ps-sidebar-backdrop" onClick={() => setOpen(false)} />}

      <div className="ps-admin-main">
        <header className="ps-admin-topbar">
          <button type="button" className="btn btn-light d-lg-none" onClick={() => setOpen(true)} aria-label="Mở menu"><FiMenu /></button>
          <div className="ms-auto d-flex align-items-center gap-2">
            <span className="ps-avatar">{user?.fullName?.charAt(0)}</span>
            <div className="lh-sm">
              <div className="fw-semibold small">{user?.fullName}</div>
              <small className="text-secondary">{user?.email}</small>
            </div>
          </div>
        </header>
        <div className="ps-admin-content">
          {/* Trang quan tri duoc lazy-load trong App.jsx */}
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
