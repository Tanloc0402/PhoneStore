import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiShoppingCart } from 'react-icons/fi';
import ProductImage from '../common/ProductImage';
import PriceTag from '../common/PriceTag';
import useAuth from '../../hooks/useAuth';
import useCart from '../../hooks/useCart';
import useToast from '../../hooks/useToast';
import { getErrorMessage } from '../../utils/format';

export default function ProductCard({ product }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const { addItem } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const outOfStock = product.stockQuantity <= 0;

  const onAdd = async () => {
    if (!isAuthenticated) {
      toast.info('Vui lòng đăng nhập để thêm vào giỏ hàng');
      navigate('/login', { state: { from: `/products/${product.slug}` } });
      return;
    }
    setAdding(true);
    try {
      await addItem(product.id, 1);
      toast.success(`Đã thêm "${product.name}" vào giỏ hàng`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="card ps-product-card h-100">
      {product.discountPercent > 0 && <span className="ps-ribbon">Giảm {product.discountPercent}%</span>}
      {product.featured && <span className="ps-ribbon ps-ribbon-hot">Nổi bật</span>}
      <Link to={`/products/${product.slug}`} className="ps-product-thumb">
        <ProductImage src={product.thumbnailUrl} alt={product.name} />
      </Link>
      <div className="card-body d-flex flex-column">
        <small className="text-primary fw-semibold">{product.brandName}</small>
        <Link to={`/products/${product.slug}`} className="ps-product-name">{product.name}</Link>
        <PriceTag price={product.price} finalPrice={product.finalPrice} discountPercent={product.discountPercent} />
        <div className="mt-auto pt-2 d-flex justify-content-between align-items-center">
          <small className={outOfStock ? 'text-danger' : 'text-secondary'}>
            {outOfStock ? 'Hết hàng' : `Còn ${product.stockQuantity} sản phẩm`}
          </small>
          {!isAdmin && (
            <button type="button" className="btn btn-sm btn-primary" disabled={outOfStock || adding} onClick={onAdd} title="Thêm vào giỏ">
              {adding ? <span className="spinner-border spinner-border-sm" /> : <FiShoppingCart />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
