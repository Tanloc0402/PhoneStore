import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiMapPin, FiPlus, FiTag, FiTruck, FiDollarSign, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import ProductImage from '../../components/common/ProductImage';
import Loading from '../../components/common/Loading';
import AddressFormModal from '../../components/customer/AddressFormModal';
import addressService from '../../services/addressService';
import orderService from '../../services/orderService';
import couponService from '../../services/couponService';
import useAuth from '../../hooks/useAuth';
import useCart from '../../hooks/useCart';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { formatVnd, getErrorMessage } from '../../utils/format';

/**
 * Thanh toan COD. Moi so tien hien thi deu lay tu API /orders/preview (Backend tinh).
 * Khi dat hang chi gui addressId, couponCode, customerNote - khong gui tien.
 */
export default function CheckoutPage() {
  useDocumentTitle('Thanh toán');
  const { user } = useAuth();
  const { refresh: refreshCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState(null);
  const [addressId, setAddressId] = useState(null);
  const [preview, setPreview] = useState(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [coupons, setCoupons] = useState([]);
  const [note, setNote] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  const loadAddresses = useCallback(async (selectId) => {
    const list = await addressService.list();
    setAddresses(list);
    setAddressId((cur) => selectId || cur || list.find((a) => a.isDefault)?.id || list[0]?.id || null);
  }, []);

  const loadPreview = useCallback(async (code) => {
    try {
      const p = await orderService.preview(code || null);
      setPreview(p);
      setError('');
      return p;
    } catch (e) {
      setError(getErrorMessage(e));
      return null;
    }
  }, []);

  useEffect(() => {
    loadAddresses().catch((e) => toast.error(getErrorMessage(e)));
    loadPreview('');
    couponService.getAvailable().then(setCoupons).catch(() => setCoupons([]));
  }, [loadAddresses, loadPreview, toast]);

  const applyCoupon = async (code) => {
    const value = (code ?? couponInput).trim();
    if (!value) return;
    const p = await loadPreview(value);
    if (p?.couponApplied) {
      setAppliedCoupon(p.couponCode);
      setCouponInput(p.couponCode);
      toast.success(p.couponMessage);
    } else if (p) {
      setAppliedCoupon('');
      toast.warning(p.couponMessage || 'Không áp dụng được mã giảm giá');
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon('');
    setCouponInput('');
    loadPreview('');
  };

  const placeOrder = async () => {
    if (!addressId) {
      toast.warning('Vui lòng chọn hoặc thêm địa chỉ giao hàng');
      return;
    }
    setPlacing(true);
    try {
      const order = await orderService.place({ addressId, couponCode: appliedCoupon || null, customerNote: note.trim() || null });
      await refreshCart();
      navigate(`/order-success/${order.id}`, { replace: true });
    } catch (e) {
      toast.error(getErrorMessage(e, 'Đặt hàng thất bại'));
      loadPreview(appliedCoupon);
    } finally {
      setPlacing(false);
    }
  };

  if (!preview && !error) return <Loading fullPage />;
  if (preview && preview.items.length === 0) {
    return (
      <div className="container py-5 text-center">
        <h5>Giỏ hàng của bạn đang trống</h5>
        <Link to="/products" className="btn btn-primary mt-2">Tiếp tục mua sắm</Link>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <h4 className="fw-bold mb-3">Thanh toán</h4>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card ps-card mb-3">
            <div className="card-body">
              <h6 className="fw-bold mb-3">Thông tin khách hàng</h6>
              <div className="row small">
                <div className="col-sm-4"><span className="text-secondary">Họ tên:</span> <b>{user.fullName}</b></div>
                <div className="col-sm-4"><span className="text-secondary">Email:</span> {user.email}</div>
                <div className="col-sm-4"><span className="text-secondary">Điện thoại:</span> {user.phone}</div>
              </div>
            </div>
          </div>

          <div className="card ps-card mb-3">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0"><FiMapPin className="me-1" />Địa chỉ giao hàng</h6>
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setShowAddressForm(true)}><FiPlus className="me-1" />Thêm địa chỉ</button>
              </div>
              {addresses === null ? <Loading /> : addresses.length === 0 ? (
                <div className="alert alert-warning mb-0 small">Bạn chưa có địa chỉ giao hàng. Vui lòng thêm địa chỉ để đặt hàng.</div>
              ) : (
                <div className="d-grid gap-2">
                  {addresses.map((a) => (
                    <label key={a.id} className={`ps-address-option ${addressId === a.id ? 'active' : ''}`}>
                      <input type="radio" name="address" className="form-check-input me-2" checked={addressId === a.id} onChange={() => setAddressId(a.id)} />
                      <span>
                        <b>{a.recipientName}</b> · {a.phone}
                        {a.isDefault && <span className="badge text-bg-primary ms-2">Mặc định</span>}
                        <small className="d-block text-secondary">{a.fullAddress}</small>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card ps-card mb-3">
            <div className="card-body">
              <h6 className="fw-bold mb-3">Phương thức thanh toán</h6>
              <div className="ps-address-option active">
                <input type="radio" className="form-check-input me-2" checked readOnly />
                <span><FiDollarSign className="me-1 text-success" /><b>Thanh toán khi nhận hàng (COD)</b>
                  <small className="d-block text-secondary">Bạn thanh toán bằng tiền mặt cho nhân viên giao hàng khi nhận sản phẩm.</small>
                </span>
              </div>
            </div>
          </div>

          <div className="card ps-card">
            <div className="card-body">
              <h6 className="fw-bold mb-2">Ghi chú đơn hàng</h6>
              <textarea className="form-control" rows={3} maxLength={500} placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao..."
                value={note} onChange={(e) => setNote(e.target.value)} />
              <small className="text-secondary">{note.length}/500</small>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card ps-card ps-summary">
            <div className="card-body">
              <h6 className="fw-bold mb-3">Đơn hàng ({preview?.totalQuantity || 0} sản phẩm)</h6>
              <div className="ps-checkout-items mb-3">
                {preview?.items.map((i) => (
                  <div className="d-flex gap-2 align-items-center mb-2" key={i.id}>
                    <div className="ps-cart-thumb ps-cart-thumb-sm position-relative">
                      <ProductImage src={i.thumbnailUrl} alt={i.productName} />
                      <span className="ps-qty-badge">{i.quantity}</span>
                    </div>
                    <div className="flex-grow-1 small min-w-0">
                      <div className="fw-semibold text-truncate">{i.productName}</div>
                      <span className="text-secondary">{formatVnd(i.unitPrice)} × {i.quantity}</span>
                      {i.warning && <div className="text-danger">{i.warning}</div>}
                    </div>
                    <div className="fw-semibold small text-nowrap">{formatVnd(i.lineTotal)}</div>
                  </div>
                ))}
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold"><FiTag className="me-1" />Mã giảm giá</label>
                {appliedCoupon ? (
                  <div className="alert alert-success py-2 small d-flex justify-content-between align-items-center mb-0">
                    <span><FiCheckCircle className="me-1" />Đã áp dụng <b>{appliedCoupon}</b></span>
                    <button type="button" className="btn btn-sm btn-link text-danger p-0" onClick={removeCoupon}><FiXCircle /> Bỏ</button>
                  </div>
                ) : (
                  <div className="input-group">
                    <input className="form-control text-uppercase" placeholder="Nhập mã giảm giá" value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && applyCoupon()} />
                    <button type="button" className="btn btn-outline-primary" onClick={() => applyCoupon()}>Áp dụng</button>
                  </div>
                )}
                {!appliedCoupon && coupons.length > 0 && (
                  <div className="d-flex flex-wrap gap-1 mt-2">
                    {coupons.map((c) => (
                      <button type="button" key={c.id} className="btn btn-sm btn-light border ps-coupon-btn" title={c.description} onClick={() => applyCoupon(c.code)}>
                        {c.code}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="d-flex justify-content-between mb-2 small"><span>Tạm tính</span><span>{formatVnd(preview?.subtotal)}</span></div>
              <div className="d-flex justify-content-between mb-2 small"><span>Giảm giá</span><span className="text-success">-{formatVnd(preview?.discountAmount)}</span></div>
              <div className="d-flex justify-content-between mb-2 small">
                <span><FiTruck className="me-1" />Phí giao hàng</span>
                <span>{Number(preview?.shippingFee) === 0 ? <span className="text-success">Miễn phí</span> : formatVnd(preview?.shippingFee)}</span>
              </div>
              {preview && Number(preview.shippingFee) > 0 && (
                <small className="text-secondary d-block mb-2">Miễn phí giao hàng cho đơn từ {formatVnd(preview.freeShippingThreshold)}</small>
              )}
              <hr />
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="fw-bold">Tổng thanh toán</span>
                <span className="fs-4 fw-bold text-danger">{formatVnd(preview?.totalAmount)}</span>
              </div>
              <button type="button" className="btn btn-primary btn-lg w-100" disabled={placing || !addressId || !preview} onClick={placeOrder}>
                {placing && <span className="spinner-border spinner-border-sm me-2" />}Xác nhận đặt hàng (COD)
              </button>
              <Link to="/cart" className="btn btn-link w-100 mt-1">Quay lại giỏ hàng</Link>
            </div>
          </div>
        </div>
      </div>

      <AddressFormModal show={showAddressForm} onClose={() => setShowAddressForm(false)} onSaved={(a) => loadAddresses(a.id)} />
    </div>
  );
}
