import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiPackage } from 'react-icons/fi';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import StatusBadge from '../../components/common/StatusBadge';
import ProductImage from '../../components/common/ProductImage';
import orderService from '../../services/orderService';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { ORDER_STATUS, formatDateTime, formatVnd, getErrorMessage } from '../../utils/format';

export default function OrderHistoryPage() {
  useDocumentTitle('Đơn hàng của tôi');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setData(null);
    orderService.myOrders({ status, page, size: 5 }).then(setData).catch((e) => setError(getErrorMessage(e)));
  }, [status, page]);

  return (
    <div className="card ps-card">
      <div className="card-body">
        <h5 className="fw-bold mb-3">Lịch sử mua hàng</h5>
        <ul className="nav nav-pills ps-status-tabs mb-3 flex-nowrap overflow-auto">
          {[['', 'Tất cả'], ...Object.entries(ORDER_STATUS).map(([k, v]) => [k, v.label])].map(([k, label]) => (
            <li className="nav-item" key={k}>
              <button type="button" className={`nav-link text-nowrap ${status === k ? 'active' : ''}`} onClick={() => { setStatus(k); setPage(0); }}>{label}</button>
            </li>
          ))}
        </ul>
        {error && <div className="alert alert-danger">{error}</div>}
        {!data ? <Loading /> : data.content.length === 0 ? (
          <EmptyState icon={<FiPackage />} title="Chưa có đơn hàng nào" action={<Link to="/products" className="btn btn-primary">Mua sắm ngay</Link>} />
        ) : data.content.map((o) => (
          <div className="ps-order-card" key={o.id}>
            <div className="d-flex justify-content-between flex-wrap gap-2 mb-2">
              <div>
                <b>#{o.orderCode}</b>
                <small className="text-secondary ms-2">{formatDateTime(o.placedAt)}</small>
              </div>
              <div className="d-flex gap-1">
                <StatusBadge value={o.orderStatus} />
                <StatusBadge type="payment" value={o.paymentStatus} />
              </div>
            </div>
            {o.items?.slice(0, 2).map((i) => (
              <div className="d-flex align-items-center gap-2 mb-2" key={i.id}>
                <div className="ps-cart-thumb ps-cart-thumb-sm"><ProductImage src={i.thumbnailUrl} alt={i.productName} /></div>
                <div className="small flex-grow-1">{i.productName} <span className="text-secondary">× {i.quantity}</span></div>
                <div className="small">{formatVnd(i.lineTotal)}</div>
              </div>
            ))}
            {o.items?.length > 2 && <small className="text-secondary">và {o.items.length - 2} sản phẩm khác</small>}
            <div className="d-flex justify-content-between align-items-center border-top pt-2 mt-2">
              <span className="small">Tổng tiền: <b className="text-danger">{formatVnd(o.totalAmount)}</b></span>
              <Link to={`/account/orders/${o.id}`} className="btn btn-sm btn-outline-primary">Xem chi tiết</Link>
            </div>
          </div>
        ))}
        {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
      </div>
    </div>
  );
}
