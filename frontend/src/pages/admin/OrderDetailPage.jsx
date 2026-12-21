import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft, FiCheck, FiTruck, FiX, FiDollarSign, FiRotateCcw, FiFlag } from 'react-icons/fi';
import PageHeader from '../../components/admin/PageHeader';
import Loading from '../../components/common/Loading';
import StatusBadge from '../../components/common/StatusBadge';
import ProductImage from '../../components/common/ProductImage';
import ConfirmModal from '../../components/common/ConfirmModal';
import OrderTimeline from '../../components/common/OrderTimeline';
import adminService from '../../services/adminService';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { ORDER_STATUS, formatDateTime, formatVnd, getErrorMessage } from '../../utils/format';

const ACTIONS = {
  CONFIRMED: { label: 'Xác nhận đơn', icon: <FiCheck />, variant: 'info' },
  SHIPPING: { label: 'Bắt đầu giao hàng', icon: <FiTruck />, variant: 'primary' },
  COMPLETED: { label: 'Hoàn tất đơn', icon: <FiFlag />, variant: 'success' },
  CANCELLED: { label: 'Hủy đơn', icon: <FiX />, variant: 'danger' },
};

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [pending, setPending] = useState(null); // { kind: 'status'|'payment', value }
  const [note, setNote] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [busy, setBusy] = useState(false);
  useDocumentTitle(order ? `Đơn ${order.orderCode}` : 'Chi tiết đơn hàng');

  const apply = (o) => { setOrder(o); setAdminNote(o.adminNote || ''); };
  const load = useCallback(() => {
    adminService.orders.get(id).then(apply).catch((e) => toast.error(getErrorMessage(e)));
  }, [id, toast]);
  useEffect(load, [load]);

  const confirmAction = async () => {
    setBusy(true);
    try {
      const updated = pending.kind === 'status'
        ? await adminService.orders.updateStatus(id, pending.value, note.trim() || null)
        : await adminService.orders.updatePayment(id, pending.value, note.trim() || null);
      apply(updated);
      toast.success('Cập nhật đơn hàng thành công');
      setPending(null);
      setNote('');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const saveNote = async () => {
    try {
      apply(await adminService.orders.updateNote(id, adminNote.trim() || null));
      toast.success('Đã lưu ghi chú nội bộ');
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  if (!order) return <Loading />;
  const canMarkPaid = order.orderStatus === 'SHIPPING' && order.paymentStatus === 'UNPAID';
  const canUndoPaid = order.orderStatus === 'SHIPPING' && order.paymentStatus === 'PAID';

  return (
    <>
      <PageHeader
        title={`Đơn hàng #${order.orderCode}`}
        subtitle={`Đặt lúc ${formatDateTime(order.placedAt)}`}
        actions={<Link to="/admin/orders" className="btn btn-light"><FiArrowLeft className="me-1" />Danh sách đơn</Link>}
      />
      <div className="row g-3">
        <div className="col-xl-8">
          <div className="card ps-card mb-3">
            <div className="card-body">
              <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
                <span>Trạng thái:</span><StatusBadge value={order.orderStatus} />
                <span className="ms-3">Thanh toán:</span><StatusBadge type="payment" value={order.paymentStatus} />
              </div>
              <OrderTimeline order={order} />
            </div>
          </div>
          <div className="card ps-card">
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead><tr><th>Sản phẩm</th><th className="text-end">Đơn giá</th><th className="text-center">SL</th><th className="text-end">Thành tiền</th></tr></thead>
                <tbody>
                  {order.items.map((i) => (
                    <tr key={i.id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <div className="ps-cart-thumb ps-cart-thumb-sm"><ProductImage src={i.thumbnailUrl} alt={i.productName} /></div>
                          <div><div className="fw-semibold">{i.productName}</div><small className="text-secondary">SKU: {i.productSku}</small></div>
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
                <div className="d-flex justify-content-between fs-6 mt-1"><b>Tổng cộng (COD)</b><b className="text-danger">{formatVnd(order.totalAmount)}</b></div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-xl-4">
          <div className="card ps-card mb-3">
            <div className="card-header bg-white fw-semibold">Xử lý đơn hàng</div>
            <div className="card-body d-grid gap-2">
              {order.nextStatuses.length === 0 && <p className="text-secondary small mb-0">Đơn hàng đã kết thúc, không thể chuyển trạng thái.</p>}
              {order.nextStatuses.map((s) => (
                <button type="button" key={s} className={`btn btn-${ACTIONS[s].variant}`} onClick={() => setPending({ kind: 'status', value: s })}>
                  <span className="me-1">{ACTIONS[s].icon}</span>{ACTIONS[s].label}
                </button>
              ))}
              {canMarkPaid && (
                <button type="button" className="btn btn-outline-success" onClick={() => setPending({ kind: 'payment', value: 'PAID' })}><FiDollarSign className="me-1" />Xác nhận đã thu tiền COD</button>
              )}
              {canUndoPaid && (
                <button type="button" className="btn btn-outline-secondary" onClick={() => setPending({ kind: 'payment', value: 'UNPAID' })}><FiRotateCcw className="me-1" />Hoàn tác thu tiền</button>
              )}
              {order.orderStatus === 'SHIPPING' && order.paymentStatus !== 'PAID' && (
                <small className="text-secondary">Cần xác nhận đã thu tiền COD trước khi hoàn tất đơn.</small>
              )}
            </div>
          </div>

          <div className="card ps-card mb-3">
            <div className="card-header bg-white fw-semibold">Khách hàng & giao hàng</div>
            <div className="card-body small">
              <div className="mb-2"><span className="text-secondary">Tài khoản:</span> <Link to={`/admin/users/${order.userId}`}>{order.customerName}</Link><div className="text-secondary">{order.customerEmail}</div></div>
              <div className="mb-2"><span className="text-secondary">Người nhận:</span> <b>{order.recipientName}</b> · {order.recipientPhone}</div>
              <div className="mb-2"><span className="text-secondary">Địa chỉ:</span> {order.shippingAddress}</div>
              {order.customerNote && <div className="alert alert-warning py-2 mb-0"><b>Ghi chú KH:</b> {order.customerNote}</div>}
            </div>
          </div>

          <div className="card ps-card mb-3">
            <div className="card-header bg-white fw-semibold">Thanh toán COD</div>
            <div className="card-body small">
              <div>Số tiền: <b>{formatVnd(order.payment?.amount)}</b></div>
              <div>Trạng thái: <StatusBadge type="payment" value={order.payment?.status} /></div>
              {order.payment?.paidAt && <div>Thu tiền lúc: {formatDateTime(order.payment.paidAt)}</div>}
              {order.payment?.note && <div className="text-secondary">{order.payment.note}</div>}
            </div>
          </div>

          <div className="card ps-card">
            <div className="card-header bg-white fw-semibold">Ghi chú nội bộ</div>
            <div className="card-body">
              <textarea className="form-control mb-2" rows={3} maxLength={500} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} placeholder="Chỉ quản trị viên nhìn thấy" />
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={saveNote}>Lưu ghi chú</button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        show={!!pending}
        title="Xác nhận thao tác"
        variant={pending?.value === 'CANCELLED' ? 'danger' : 'primary'}
        confirmText="Xác nhận"
        loading={busy}
        onConfirm={confirmAction}
        onClose={() => { setPending(null); setNote(''); }}
      >
        {pending && (
          <>
            <p>
              {pending.kind === 'status'
                ? <>Chuyển đơn hàng sang trạng thái <b>{ORDER_STATUS[pending.value].label}</b>?</>
                : pending.value === 'PAID' ? 'Xác nhận shipper đã thu đủ tiền COD?' : 'Hoàn tác trạng thái đã thu tiền?'}
            </p>
            {pending.value === 'CANCELLED' && <div className="alert alert-warning small py-2">Hủy đơn sẽ hoàn lại tồn kho và lượt dùng mã giảm giá.</div>}
            <label className="form-label small">Ghi chú (không bắt buộc)</label>
            <input className="form-control" maxLength={255} value={note} onChange={(e) => setNote(e.target.value)} />
          </>
        )}
      </ConfirmModal>
    </>
  );
}
