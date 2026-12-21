import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiTruck, FiShield, FiDollarSign } from 'react-icons/fi';
import ProductCard from '../../components/customer/ProductCard';
import Loading from '../../components/common/Loading';
import ProductImage from '../../components/common/ProductImage';
import productService from '../../services/productService';
import brandService from '../../services/brandService';
import couponService from '../../services/couponService';
import useDocumentTitle from '../../hooks/useDocumentTitle';

function ProductSection({ title, subtitle, link, products }) {
  return (
    <section className="container mt-5">
      <div className="d-flex justify-content-between align-items-end mb-3">
        <div>
          <h4 className="ps-section-title mb-0">{title}</h4>
          {subtitle && <small className="text-secondary">{subtitle}</small>}
        </div>
        <Link to={link} className="fw-semibold text-decoration-none small">Xem tất cả <FiArrowRight /></Link>
      </div>
      {products === null ? <Loading /> : products.length === 0 ? (
        <p className="text-secondary">Chưa có sản phẩm.</p>
      ) : (
        <div className="row g-3">
          {products.map((p) => <div className="col-6 col-md-4 col-lg-3" key={p.id}><ProductCard product={p} /></div>)}
        </div>
      )}
    </section>
  );
}

export default function HomePage() {
  useDocumentTitle('');
  const [featured, setFeatured] = useState(null);
  const [newest, setNewest] = useState(null);
  const [onSale, setOnSale] = useState(null);
  const [brands, setBrands] = useState([]);
  const [hero, setHero] = useState(null);
  const [coupons, setCoupons] = useState([]);

  useEffect(() => {
    productService.search({ featured: true, size: 8, sort: 'featured' }).then((r) => {
      setFeatured(r.content);
      setHero(r.content[0] || null);
    }).catch(() => setFeatured([]));
    productService.search({ size: 8 }).then((r) => setNewest(r.content)).catch(() => setNewest([]));
    productService.search({ onSale: true, size: 4, sort: 'price_desc' }).then((r) => setOnSale(r.content)).catch(() => setOnSale([]));
    brandService.getActive().then(setBrands).catch(() => setBrands([]));
    couponService.getAvailable().then(setCoupons).catch(() => setCoupons([]));
  }, []);

  return (
    <>
      <section className="ps-hero">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-6">
              <span className="badge bg-white text-primary mb-3 px-3 py-2 rounded-pill">Ưu đãi cuối năm</span>
              <h1 className="display-5 fw-bold text-white">Điện thoại chính hãng<br />giá tốt mỗi ngày</h1>
              <p className="lead text-white-50">iPhone, Samsung Galaxy, Xiaomi, OPPO, vivo – giao tận nơi, kiểm tra hàng rồi mới thanh toán.</p>
              <div className="d-flex gap-2 flex-wrap">
                <Link to="/products" className="btn btn-light btn-lg fw-semibold text-primary">Mua sắm ngay</Link>
                <Link to="/products?onSale=true" className="btn btn-outline-light btn-lg">Xem khuyến mãi</Link>
              </div>
              <div className="d-flex gap-4 mt-4 text-white small flex-wrap">
                <span><FiTruck className="me-1" />Freeship từ 2 triệu</span>
                <span><FiDollarSign className="me-1" />Thanh toán COD</span>
                <span><FiShield className="me-1" />Bảo hành 12 tháng</span>
              </div>
            </div>
            <div className="col-lg-6 text-center d-none d-lg-block">
              {hero && (
                <Link to={`/products/${hero.slug}`} className="ps-hero-product text-decoration-none">
                  <ProductImage src={hero.thumbnailUrl} alt={hero.name} />
                  <div className="ps-hero-product-info">
                    <div className="fw-semibold">{hero.name}</div>
                    <div className="text-danger fw-bold">{new Intl.NumberFormat('vi-VN').format(hero.finalPrice)}₫</div>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="container mt-5">
        <h4 className="ps-section-title">Thương hiệu nổi bật</h4>
        <div className="row g-3">
          {brands.map((b) => (
            <div className="col-4 col-md" key={b.id}>
              <Link to={`/products?brandId=${b.id}`} className="ps-brand-tile">
                {b.logoUrl && <img src={b.logoUrl} alt={b.name} onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
                <span>{b.name}</span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      <ProductSection title="Sản phẩm nổi bật" subtitle="Được nhiều khách hàng quan tâm" link="/products?featured=true" products={featured} />

      {coupons.length > 0 && (
        <section className="container mt-5">
          <div className="ps-promo-banner">
            <div>
              <h5 className="fw-bold mb-2">Mã giảm giá đang áp dụng</h5>
              <div className="d-flex flex-wrap gap-2">
                {coupons.slice(0, 3).map((c) => (
                  <div className="ps-coupon-chip" key={c.id}>
                    <b>{c.code}</b>
                    <small className="d-block">{c.description}</small>
                  </div>
                ))}
              </div>
            </div>
            <Link to="/products" className="btn btn-warning fw-semibold">Mua ngay</Link>
          </div>
        </section>
      )}

      <ProductSection title="Đang khuyến mãi" subtitle="Giá giảm sâu, số lượng có hạn" link="/products?onSale=true" products={onSale} />
      <ProductSection title="Sản phẩm mới" subtitle="Vừa cập nhật tại PHONEStore" link="/products" products={newest} />
    </>
  );
}
