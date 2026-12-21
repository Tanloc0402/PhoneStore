import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiShoppingCart, FiMinus, FiPlus, FiTruck, FiShield, FiDollarSign, FiCheckCircle } from 'react-icons/fi';
import ProductImage from '../../components/common/ProductImage';
import PriceTag from '../../components/common/PriceTag';
import StarRating from '../../components/common/StarRating';
import Loading from '../../components/common/Loading';
import ProductCard from '../../components/customer/ProductCard';
import ReviewSection from '../../components/customer/ReviewSection';
import productService from '../../services/productService';
import useAuth from '../../hooks/useAuth';
import useCart from '../../hooks/useCart';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { getErrorMessage } from '../../utils/format';
import NotFoundPage from './NotFoundPage';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { isAuthenticated, isAdmin } = useAuth();
  const { addItem } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [related, setRelated] = useState([]);
  const [activeImage, setActiveImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState('desc');
  useDocumentTitle(product?.name);

  const load = useCallback(() => {
    productService.getBySlug(slug).then((p) => {
      setProduct(p);
      setActiveImage((prev) => prev || p.thumbnailUrl || p.images[0]?.imageUrl || '');
      productService.getRelated(p.id, 4).then(setRelated).catch(() => setRelated([]));
    }).catch((e) => {
      if (e.response?.status === 404) setNotFound(true);
      else toast.error(getErrorMessage(e));
    });
  }, [slug, toast]);

  useEffect(() => {
    setProduct(null);
    setNotFound(false);
    setActiveImage('');
    setQuantity(1);
    load();
  }, [load]);

  if (notFound) return <NotFoundPage message="Sản phẩm không tồn tại hoặc đã ngừng kinh doanh." />;
  if (!product) return <Loading fullPage />;

  const outOfStock = product.stockQuantity <= 0;
  const images = [product.thumbnailUrl, ...product.images.map((i) => i.imageUrl)].filter((v, i, a) => v && a.indexOf(v) === i);

  const doAdd = async (buyNow) => {
    if (!isAuthenticated) {
      toast.info('Vui lòng đăng nhập để mua hàng');
      navigate('/login', { state: { from: `/products/${slug}` } });
      return;
    }
    setAdding(true);
    try {
      await addItem(product.id, quantity);
      if (buyNow) navigate('/cart');
      else toast.success(`Đã thêm ${quantity} "${product.name}" vào giỏ hàng`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="container py-4">
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb small">
          <li className="breadcrumb-item"><Link to="/">Trang chủ</Link></li>
          <li className="breadcrumb-item"><Link to={`/products?brandId=${product.brand.id}`}>{product.brand.name}</Link></li>
          <li className="breadcrumb-item active text-truncate">{product.name}</li>
        </ol>
      </nav>

      <div className="card ps-card">
        <div className="card-body p-md-4">
          <div className="row g-4">
            <div className="col-md-5">
              <div className="ps-gallery-main">
                <ProductImage src={activeImage} alt={product.name} />
                {product.discountPercent > 0 && <span className="ps-ribbon">Giảm {product.discountPercent}%</span>}
              </div>
              {images.length > 1 && (
                <div className="d-flex gap-2 mt-2 flex-wrap">
                  {images.map((url) => (
                    <button type="button" key={url} className={`ps-thumb ${url === activeImage ? 'active' : ''}`} onClick={() => setActiveImage(url)}>
                      <ProductImage src={url} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="col-md-7">
              <Link to={`/products?brandId=${product.brand.id}`} className="badge text-bg-primary-subtle text-primary text-decoration-none mb-2">{product.brand.name}</Link>
              <span className="badge text-bg-light border ms-1 mb-2">{product.category.name}</span>
              <h1 className="h3 fw-bold">{product.name}</h1>
              <div className="d-flex align-items-center gap-2 small text-secondary mb-3 flex-wrap">
                <StarRating value={product.averageRating} />
                <span>{product.averageRating.toFixed(1)} ({product.reviewCount} đánh giá)</span>
                <span>·</span>
                <span>SKU: {product.sku}</span>
              </div>
              <div className="ps-price-box mb-3">
                <PriceTag price={product.price} finalPrice={product.finalPrice} discountPercent={product.discountPercent} size="lg" />
                {product.discountPercent > 0 && (
                  <small className="text-success">Tiết kiệm {new Intl.NumberFormat('vi-VN').format(product.price - product.finalPrice)}₫</small>
                )}
              </div>
              {product.shortDescription && <p className="text-secondary">{product.shortDescription}</p>}

              <div className="mb-3">
                {outOfStock ? (
                  <span className="badge text-bg-danger">Tạm hết hàng</span>
                ) : (
                  <span className="text-success small fw-semibold"><FiCheckCircle className="me-1" />Còn {product.stockQuantity} sản phẩm</span>
                )}
              </div>

              {!isAdmin && (
                <>
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <span className="fw-medium">Số lượng:</span>
                    <div className="input-group ps-qty" style={{ width: 140 }}>
                      <button className="btn btn-outline-secondary" type="button" disabled={quantity <= 1 || outOfStock} onClick={() => setQuantity(quantity - 1)}><FiMinus /></button>
                      <input className="form-control text-center" value={quantity} readOnly aria-label="Số lượng" />
                      <button className="btn btn-outline-secondary" type="button" disabled={quantity >= Math.min(product.stockQuantity, 99) || outOfStock} onClick={() => setQuantity(quantity + 1)}><FiPlus /></button>
                    </div>
                  </div>
                  <div className="d-flex gap-2 flex-wrap">
                    <button type="button" className="btn btn-outline-primary btn-lg flex-fill" disabled={outOfStock || adding} onClick={() => doAdd(false)}>
                      <FiShoppingCart className="me-2" />Thêm vào giỏ
                    </button>
                    <button type="button" className="btn btn-primary btn-lg flex-fill" disabled={outOfStock || adding} onClick={() => doAdd(true)}>
                      {adding && <span className="spinner-border spinner-border-sm me-2" />}Mua ngay
                    </button>
                  </div>
                </>
              )}

              <div className="row g-2 mt-3 small">
                <div className="col-sm-4"><div className="ps-policy"><FiTruck />Giao hàng toàn quốc</div></div>
                <div className="col-sm-4"><div className="ps-policy"><FiDollarSign />Thanh toán khi nhận hàng</div></div>
                <div className="col-sm-4"><div className="ps-policy"><FiShield />Bảo hành chính hãng</div></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mt-1">
        <div className="col-lg-8">
          <div className="card ps-card">
            <div className="card-header bg-white">
              <ul className="nav nav-tabs card-header-tabs">
                {[['desc', 'Mô tả sản phẩm'], ['reviews', `Đánh giá (${product.reviewCount})`]].map(([k, label]) => (
                  <li className="nav-item" key={k}>
                    <button type="button" className={`nav-link ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{label}</button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="card-body">
              {tab === 'desc' ? (
                <div className="ps-description">{product.description || 'Đang cập nhật mô tả.'}</div>
              ) : (
                <ReviewSection productId={product.id} onChanged={load} />
              )}
            </div>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card ps-card">
            <div className="card-header bg-white fw-bold">Thông số kỹ thuật</div>
            {product.specifications.length === 0 ? <div className="card-body text-secondary">Đang cập nhật.</div> : (
              <table className="table table-striped mb-0 small ps-spec-table">
                <tbody>
                  {product.specifications.map((s) => (
                    <tr key={s.id}><th className="fw-medium text-secondary" style={{ width: '42%' }}>{s.name}</th><td>{s.value}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-5">
          <h4 className="ps-section-title">Sản phẩm tương tự</h4>
          <div className="row g-3">
            {related.map((p) => <div className="col-6 col-md-3" key={p.id}><ProductCard product={p} /></div>)}
          </div>
        </section>
      )}
    </div>
  );
}
