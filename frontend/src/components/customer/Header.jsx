import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { FiSearch, FiShoppingCart, FiUser, FiLogOut, FiPackage, FiMapPin, FiGrid, FiPhoneCall, FiTruck } from 'react-icons/fi';
import useAuth from '../../hooks/useAuth';
import useCart from '../../hooks/useCart';
import useToast from '../../hooks/useToast';

export default function Header({ brands = [], categories = [] }) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [keyword, setKeyword] = useState(params.get('keyword') || '');

  useEffect(() => { setKeyword(params.get('keyword') || ''); }, [params]);

  const onSearch = (e) => {
    e.preventDefault();
    const q = keyword.trim();
    navigate(q ? `/products?keyword=${encodeURIComponent(q)}` : '/products');
  };

  const onLogout = async () => {
    await logout();
    toast.info('Bạn đã đăng xuất');
    navigate('/');
  };

  return (
    <header className="ps-header sticky-top">
      <div className="ps-topbar d-none d-md-block">
        <div className="container d-flex justify-content-between small">
          <span><FiPhoneCall className="me-1" />Hotline: 1800 6060 (miễn phí)</span>
          <span><FiTruck className="me-1" />Miễn phí giao hàng đơn từ 2 triệu · Thanh toán khi nhận hàng (COD)</span>
        </div>
      </div>

      <div className="ps-mainbar">
        <div className="container d-flex align-items-center gap-3 py-2 flex-wrap flex-lg-nowrap">
          <Link to="/" className="ps-logo text-decoration-none">
            <span className="ps-logo-icon">P</span>
            <span>PHONE<b>Store</b></span>
          </Link>

          <form className="ps-search flex-grow-1 order-3 order-lg-2" onSubmit={onSearch} role="search">
            <input
              className="form-control"
              type="search"
              placeholder="Bạn muốn tìm điện thoại gì? (iPhone, Galaxy, Redmi...)"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              aria-label="Tìm kiếm sản phẩm"
            />
            <button className="btn" type="submit" aria-label="Tìm kiếm"><FiSearch /></button>
          </form>

          <div className="d-flex align-items-center gap-2 ms-auto order-2 order-lg-3">
            {!isAdmin && (
              <Link to="/cart" className="ps-header-btn position-relative" title="Giỏ hàng">
                <FiShoppingCart size={20} />
                <span className="d-none d-sm-inline ms-1">Giỏ hàng</span>
                {cart.totalQuantity > 0 && <span className="ps-cart-count">{cart.totalQuantity}</span>}
              </Link>
            )}

            {isAuthenticated ? (
              <div className="dropdown">
                <button className="ps-header-btn dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
                  <FiUser size={20} />
                  <span className="d-none d-sm-inline ms-1 text-truncate" style={{ maxWidth: 140 }}>{user.fullName}</span>
                </button>
                <ul className="dropdown-menu dropdown-menu-end shadow border-0">
                  {isAdmin ? (
                    <li><Link className="dropdown-item" to="/admin"><FiGrid className="me-2" />Trang quản trị</Link></li>
                  ) : (
                    <>
                      <li><Link className="dropdown-item" to="/account/profile"><FiUser className="me-2" />Tài khoản của tôi</Link></li>
                      <li><Link className="dropdown-item" to="/account/orders"><FiPackage className="me-2" />Đơn hàng của tôi</Link></li>
                      <li><Link className="dropdown-item" to="/account/addresses"><FiMapPin className="me-2" />Sổ địa chỉ</Link></li>
                    </>
                  )}
                  <li><hr className="dropdown-divider" /></li>
                  <li><button className="dropdown-item text-danger" type="button" onClick={onLogout}><FiLogOut className="me-2" />Đăng xuất</button></li>
                </ul>
              </div>
            ) : (
              <>
                <Link to="/login" className="ps-header-btn"><FiUser size={20} /><span className="d-none d-sm-inline ms-1">Đăng nhập</span></Link>
                <Link to="/register" className="btn btn-light btn-sm fw-semibold d-none d-md-inline-block">Đăng ký</Link>
              </>
            )}
          </div>
        </div>
      </div>

      <nav className="ps-navbar navbar navbar-expand-md py-0">
        <div className="container">
          <button className="navbar-toggler my-1" type="button" data-bs-toggle="collapse" data-bs-target="#psMainNav" aria-controls="psMainNav" aria-expanded="false" aria-label="Mở menu">
            <span className="navbar-toggler-icon" />
          </button>
          <div className="collapse navbar-collapse" id="psMainNav">
            <ul className="navbar-nav me-auto">
              <li className="nav-item"><NavLink end className="nav-link" to="/">Trang chủ</NavLink></li>
              <li className="nav-item"><NavLink end className="nav-link" to="/products">Tất cả điện thoại</NavLink></li>
              <li className="nav-item dropdown">
                <button className="nav-link dropdown-toggle btn btn-link" type="button" data-bs-toggle="dropdown" aria-expanded="false">Danh mục</button>
                <ul className="dropdown-menu shadow border-0">
                  {categories.map((c) => (
                    <li key={c.id}><Link className="dropdown-item" to={`/products?categoryId=${c.id}`}>{c.name}</Link></li>
                  ))}
                </ul>
              </li>
              <li className="nav-item dropdown">
                <button className="nav-link dropdown-toggle btn btn-link" type="button" data-bs-toggle="dropdown" aria-expanded="false">Thương hiệu</button>
                <ul className="dropdown-menu shadow border-0">
                  {brands.map((b) => (
                    <li key={b.id}><Link className="dropdown-item" to={`/products?brandId=${b.id}`}>{b.name}</Link></li>
                  ))}
                </ul>
              </li>
              <li className="nav-item"><Link className="nav-link" to="/products?onSale=true">Khuyến mãi</Link></li>
              <li className="nav-item"><Link className="nav-link" to="/products?featured=true">Nổi bật</Link></li>
            </ul>
          </div>
        </div>
      </nav>
    </header>
  );
}
