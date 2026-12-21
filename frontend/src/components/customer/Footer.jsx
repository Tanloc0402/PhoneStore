import { Link } from 'react-router-dom';
import { FiMapPin, FiPhone, FiMail, FiTruck, FiShield, FiRefreshCw, FiDollarSign } from 'react-icons/fi';

export default function Footer({ brands = [], categories = [] }) {
  return (
    <footer className="ps-footer mt-5">
      <div className="ps-footer-benefits">
        <div className="container">
          <div className="row g-3 py-4 text-center text-md-start">
            {[
              [<FiTruck key="t" />, 'Giao hàng toàn quốc', 'Miễn phí đơn từ 2.000.000₫'],
              [<FiDollarSign key="d" />, 'Thanh toán COD', 'Nhận hàng rồi mới trả tiền'],
              [<FiShield key="s" />, 'Hàng chính hãng', 'Bảo hành 12 tháng'],
              [<FiRefreshCw key="r" />, 'Đổi trả 30 ngày', 'Lỗi là đổi mới'],
            ].map(([icon, title, desc]) => (
              <div className="col-6 col-md-3 d-flex flex-column flex-md-row align-items-center gap-2" key={title}>
                <span className="ps-benefit-icon">{icon}</span>
                <div><div className="fw-semibold">{title}</div><small className="text-secondary">{desc}</small></div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="container py-4">
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="ps-logo mb-2 text-white"><span className="ps-logo-icon">P</span><span>PHONE<b>Store</b></span></div>
            <p className="small text-white-50 mb-2">Website bán điện thoại chính hãng – Đồ án môn học. Giá tốt, giao nhanh, thanh toán khi nhận hàng.</p>
            <p className="small mb-1"><FiMapPin className="me-2" />12 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh</p>
            <p className="small mb-1"><FiPhone className="me-2" />1800 6060</p>
            <p className="small mb-0"><FiMail className="me-2" />hotro@phonestore.vn</p>
          </div>
          <div className="col-6 col-lg-2">
            <h6 className="text-white fw-semibold">Danh mục</h6>
            <ul className="list-unstyled small">
              {categories.map((c) => <li key={c.id}><Link to={`/products?categoryId=${c.id}`}>{c.name}</Link></li>)}
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <h6 className="text-white fw-semibold">Thương hiệu</h6>
            <ul className="list-unstyled small">
              {brands.map((b) => <li key={b.id}><Link to={`/products?brandId=${b.id}`}>{b.name}</Link></li>)}
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <h6 className="text-white fw-semibold">Tài khoản</h6>
            <ul className="list-unstyled small">
              <li><Link to="/account/profile">Thông tin cá nhân</Link></li>
              <li><Link to="/account/orders">Đơn hàng của tôi</Link></li>
              <li><Link to="/account/addresses">Sổ địa chỉ</Link></li>
              <li><Link to="/cart">Giỏ hàng</Link></li>
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <h6 className="text-white fw-semibold">Mua sắm</h6>
            <ul className="list-unstyled small">
              <li><Link to="/products">Tất cả sản phẩm</Link></li>
              <li><Link to="/products?onSale=true">Đang khuyến mãi</Link></li>
              <li><Link to="/products?featured=true">Sản phẩm nổi bật</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="ps-footer-bottom text-center small py-3">© {new Date().getFullYear()} PHONEStore. Đồ án môn học – Xây dựng website bán điện thoại trực tuyến.</div>
    </footer>
  );
}
