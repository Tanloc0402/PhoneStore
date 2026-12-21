import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import Loading from '../../components/common/Loading';
import StatusBadge from '../../components/common/StatusBadge';
import ProductImage from '../../components/common/ProductImage';
import ConfirmModal from '../../components/common/ConfirmModal';
import OrderTimeline from '../../components/common/OrderTimeline';
import orderService from '../../services/orderService';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { formatDateTime, formatVnd, getErrorMessage } from '../../utils/format';

export default function OrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [showCancel, setShowCancel] = useState(false);
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  useDocumentTitle(order ? `Đơn hàng ${order.orderCode}` : 'Chi tiết đơn hàng');

  const load = useCallback(() => {
    orderService.getMyOrder(id).then(setOrder).catch((e) => setError(getErrorMessage(e)));
  }, [id]);

  useEffect(load, [load]);

  const onCancel = async () => {
    setCancelling(true);
    try {
      const updated = await orderService.cancel(id, reason.trim() || null);
      setOrder(updated);
      toast.success('Đã hủy đơn hàng');
      setShowCancel(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setCancelling(false);
    }
  };

  if (error) return <div className="alert alert-danger">{error} <Link to="/account/orders">Quay lại</Link></div>;
  if (!order) return <Loading />;

  return (
    <>
      <div className="card ps-card mb-3">
        <div className="card-body">
          <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
            <div>
              <Link to="/account/orders" className="small text-decoration-none"><FiArrowLeft /> Đơn hàng của tôi</Link>
              <h5 className="fw-bold mb-0 mt-1">Đơn hàng #{order.orderCode}</h5>
              <small className="text-secondary">Đặt lúc {formatDateTime(order.placedAt)}</small>
            </div>
            <div className="d-flex align-items-start gap-1">
              <StatusBadge value={order.orderStatus} />
              <StatusBadge type="payment" value={order.paymentStatus} />
            </div>
          </div>
          <OrderTimeline order={order} />
        </div>
      </div>

      <div className="row g-3">
        <div className="col-md-6">
          <div className="card ps-card h-100">
            <div className="card-body small">
              <h6 className="fw-bold">Thông tin nhận hàng</h6>
              <div><b>{order.recipientName}</b> · {order.recipientPhone}</div>
              <div className="text-secondary">{order.shippingAddress}</div>
              {order.customerNote && <div className="mt-2"><span className="text-secondary">Ghi chú:</span> {order.customerNote}</div>}
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card ps-card h-100">
            <div className="card-body small">
              <h6 className="fw-bold">Thanh toán</h6>
              <div>Phương thức: <b>Thanh toán khi nhận hàng (COD)</b></div>
              <div>Trạng thái: <StatusBadge type="payment" value={order.paymentStatus} /></div>
              {order.payment?.paidAt && <div>Thanh toán lúc: {formatDateTime(order.payment.paidAt)}</div>}
            </div>
          </div>
        </div>
      </div>

      <div className="card ps-card mt-3">
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead><tr><th>Sản phẩm</th><th className="text-end">Đơn giá</th><th className="text-center">SL</th><th className="text-end">Thành tiền</th></tr></thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <div className="ps-cart-thumb ps-cart-thumb-sm"><ProductImage src={i.thumbnailUrl} alt={i.productName} /></div>
                      <div>
                        {i.productSlug ? <Link to={`/products/${i.productSlug}`} className="fw-semibold text-decoration-none">{i.productName}</Link> : <span className="fw-semibold">{i.productName}</span>}
                        <small className="d-block text-secondary">SKU: {i.productSku}</small>
                        {order.orderStatus === 'COMPLETED' && i.productSlug && (
                          <Link to={`/products/${i.productSlug}`} className="small">Đánh giá sản phẩm</Link>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="text-end">{formatVnd(i.unitPrice)}</td>
                  <td className="text-center">{i.quantity}</td>
                  <td className="text-end fw-semibold">{formatVnd(i.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-body">
          <div className="ms-auto small" style={{ maxWidth: 320 }}>
            <div className="d-flex justify-content-between"><span>Tạm tính</span><span>{formatVnd(order.subtotal)}</span></div>
            <div className="d-flex justify-content-between"><span>Giảm giá {order.couponCode && `(${order.couponCode})`}</span><span className="text-success">-{formatVnd(order.discountAmount)}</span></div>
            <div className="d-flex justify-content-between"><span>Phí giao hàng</span><span>{formatVnd(order.shippingFee)}</span></div>
            <div className="d-flex justify-content-between fs-6 mt-1"><b>Tổng cộng</b><b className="text-danger">{formatVnd(order.totalAmount)}</b></div>
          </div>
          {order.cancellable && (
            <div className="text-end mt-3">
              <button type="button" className="btn btn-outline-danger" onClick={() => setShowCancel(true)}>Hủy đơn hàng</button>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal show={showCancel} title="Hủy đơn hàng" confirmText="Xác nhận hủy" loading={cancelling} onConfirm={onCancel} onClose={() => setShowCancel(false)}>
        <p>Bạn có chắc muốn hủy đơn hàng <b>#{order.orderCode}</b>?</p>
        <label className="form-label small">Lý do hủy (không bắt buộc)</label>
        <textarea className="form-control" rows={2} maxLength={255} value={reason} onChange={(e) => setReason(e.target.value)} />
      </ConfirmModal>
    </>
  );
}
