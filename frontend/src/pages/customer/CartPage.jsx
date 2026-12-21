import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiTrash2, FiMinus, FiPlus, FiShoppingCart, FiArrowLeft, FiAlertTriangle } from 'react-icons/fi';
import ProductImage from '../../components/common/ProductImage';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import Loading from '../../components/common/Loading';
import useCart from '../../hooks/useCart';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { formatVnd, getErrorMessage } from '../../utils/format';

export default function CartPage() {
  useDocumentTitle('Giỏ hàng');
  const { cart, loading, updateItem, removeItem, clear } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const changeQty = async (item, qty) => {
    if (qty < 1) return;
    setBusyId(item.id);
    try {
      await updateItem(item.id, qty);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const onRemove = async (item) => {
    setBusyId(item.id);
    try {
      await removeItem(item.id);
      toast.success('Đã xóa sản phẩm khỏi giỏ hàng');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const onClear = async () => {
    try {
      await clear();
      toast.success('Đã xóa toàn bộ giỏ hàng');
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
    setConfirmClear(false);
  };

  if (loading && cart.items.length === 0) return <Loading fullPage />;

  return (
    <div className="container py-4">
      <h4 className="fw-bold mb-3"><FiShoppingCart className="me-2" />Giỏ hàng của bạn</h4>
      {cart.items.length === 0 ? (
        <div className="card ps-card">
          <EmptyState icon={<FiShoppingCart />} title="Giỏ hàng đang trống" description="Hãy chọn cho mình một chiếc điện thoại ưng ý nhé!"
            action={<Link to="/products" className="btn btn-primary">Mua sắm ngay</Link>} />
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card ps-card">
              <div className="table-responsive">
                <table className="table align-middle mb-0 ps-cart-table">
                  <thead>
                    <tr><th>Sản phẩm</th><th className="text-end">Đơn giá</th><th className="text-center">Số lượng</th><th className="text-end">Thành tiền</th><th /></tr>
                  </thead>
                  <tbody>
                    {cart.items.map((item) => (
                      <tr key={item.id} className={item.available ? '' : 'table-warning'}>
                        <td>
                          <div className="d-flex align-items-center gap-3">
                            <Link to={`/products/${item.productSlug}`} className="ps-cart-thumb"><ProductImage src={item.thumbnailUrl} alt={item.productName} /></Link>
                            <div className="min-w-0">
                              <Link to={`/products/${item.productSlug}`} className="fw-semibold text-dark text-decoration-none d-block">{item.productName}</Link>
                              <small className="text-secondary">{item.brandName} · Còn {item.stockQuantity}</small>
                              {item.warning && <div className="small text-danger"><FiAlertTriangle className="me-1" />{item.warning}</div>}
                            </div>
                          </div>
                        </td>
                        <td className="text-end text-nowrap">
                          <div className="fw-semibold">{formatVnd(item.unitPrice)}</div>
                          {Number(item.originalPrice) > Number(item.unitPrice) && <small className="text-secondary text-decoration-line-through">{formatVnd(item.originalPrice)}</small>}
                        </td>
                        <td>
                          <div className="input-group input-group-sm ps-qty mx-auto" style={{ width: 110 }}>
                            <button className="btn btn-outline-secondary" type="button" disabled={busyId === item.id || item.quantity <= 1} onClick={() => changeQty(item, item.quantity - 1)} aria-label="Giảm"><FiMinus /></button>
                            <input className="form-control text-center" value={item.quantity} readOnly aria-label="Số lượng" />
                            <button className="btn btn-outline-secondary" type="button" disabled={busyId === item.id || item.quantity >= item.stockQuantity} onClick={() => changeQty(item, item.quantity + 1)} aria-label="Tăng"><FiPlus /></button>
                          </div>
                        </td>
                        <td className="text-end fw-bold text-danger text-nowrap">{formatVnd(item.lineTotal)}</td>
                        <td className="text-end">
                          <button type="button" className="btn btn-sm btn-light text-danger" disabled={busyId === item.id} onClick={() => onRemove(item)} title="Xóa"><FiTrash2 /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card-body d-flex justify-content-between">
                <Link to="/products" className="btn btn-light"><FiArrowLeft className="me-1" />Tiếp tục mua hàng</Link>
                <button type="button" className="btn btn-outline-danger" onClick={() => setConfirmClear(true)}><FiTrash2 className="me-1" />Xóa giỏ hàng</button>
              </div>
            </div>
          </div>
          <div className="col-lg-4">
            <div className="card ps-card ps-summary">
              <div className="card-body">
                <h6 className="fw-bold mb-3">Tóm tắt đơn hàng</h6>
                <div className="d-flex justify-content-between mb-2"><span>Số lượng</span><span>{cart.totalQuantity} sản phẩm</span></div>
                <div className="d-flex justify-content-between mb-2"><span>Tạm tính</span><span className="fw-semibold">{formatVnd(cart.subtotal)}</span></div>
                <small className="text-secondary d-block mb-3">Phí giao hàng và mã giảm giá được tính ở bước thanh toán.</small>
                <hr />
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="fw-semibold">Tổng tạm tính</span><span className="fs-5 fw-bold text-danger">{formatVnd(cart.subtotal)}</span>
                </div>
                {!cart.allAvailable && <div className="alert alert-warning small py-2">Một số sản phẩm không đủ hàng. Vui lòng điều chỉnh trước khi đặt hàng.</div>}
                <button type="button" className="btn btn-primary w-100 btn-lg" disabled={!cart.allAvailable} onClick={() => navigate('/checkout')}>Tiến hành đặt hàng</button>
              </div>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal show={confirmClear} title="Xóa giỏ hàng" message="Bạn có chắc muốn xóa toàn bộ sản phẩm trong giỏ hàng?" confirmText="Xóa tất cả"
        onConfirm={onClear} onClose={() => setConfirmClear(false)} />
    </div>
  );
}
