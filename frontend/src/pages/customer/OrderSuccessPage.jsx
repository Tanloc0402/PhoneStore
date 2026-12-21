import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiCheckCircle } from 'react-icons/fi';
import Loading from '../../components/common/Loading';
import orderService from '../../services/orderService';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { formatDateTime, formatVnd, getErrorMessage } from '../../utils/format';

export default function OrderSuccessPage() {
  useDocumentTitle('Đặt hàng thành công');
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    orderService.getMyOrder(id).then(setOrder).catch((e) => setError(getErrorMessage(e)));
  }, [id]);

  if (error) return <div className="container py-5"><div className="alert alert-danger">{error}</div></div>;
  if (!order) return <Loading fullPage />;

  return (
    <div className="container py-5">
      <div className="card ps-card mx-auto text-center" style={{ maxWidth: 620 }}>
        <div className="card-body p-4 p-md-5">
          <FiCheckCircle size={64} className="text-success mb-3" />
          <h3 className="fw-bold">Đặt hàng thành công!</h3>
          <p className="text-secondary">Cảm ơn bạn đã mua sắm tại PHONEStore. Chúng tôi sẽ liên hệ xác nhận đơn hàng sớm nhất.</p>
          <div className="bg-light rounded-3 p-3 text-start small my-4">
            <div className="d-flex justify-content-between mb-1"><span className="text-secondary">Mã đơn hàng</span><b>{order.orderCode}</b></div>
            <div className="d-flex justify-content-between mb-1"><span className="text-secondary">Thời gian đặt</span><span>{formatDateTime(order.placedAt)}</span></div>
            <div className="d-flex justify-content-between mb-1"><span className="text-secondary">Người nhận</span><span>{order.recipientName} · {order.recipientPhone}</span></div>
            <div className="d-flex justify-content-between mb-1 gap-3"><span className="text-secondary text-nowrap">Địa chỉ</span><span className="text-end">{order.shippingAddress}</span></div>
            <div className="d-flex justify-content-between mb-1"><span className="text-secondary">Thanh toán</span><span>Thanh toán khi nhận hàng (COD)</span></div>
            <div className="d-flex justify-content-between"><span className="text-secondary">Tổng tiền cần thanh toán</span><b className="text-danger fs-5">{formatVnd(order.totalAmount)}</b></div>
          </div>
          <div className="d-flex gap-2 justify-content-center flex-wrap">
            <Link to={`/account/orders/${order.id}`} className="btn btn-primary">Xem chi tiết đơn hàng</Link>
            <Link to="/products" className="btn btn-outline-primary">Tiếp tục mua sắm</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
