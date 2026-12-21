import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiSearch, FiEye } from 'react-icons/fi';
import PageHeader from '../../components/admin/PageHeader';
import Pagination from '../../components/common/Pagination';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import adminService from '../../services/adminService';
import useToast from '../../hooks/useToast';
import useDebounce from '../../hooks/useDebounce';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { ORDER_STATUS, PAYMENT_STATUS, formatDateTime, formatVnd, getErrorMessage } from '../../utils/format';

export default function OrderListPage() {
  useDocumentTitle('Quản lý đơn hàng');
  const toast = useToast();
  const [filters, setFilters] = useState({ keyword: '', status: '', paymentStatus: '', page: 0 });
  const keyword = useDebounce(filters.keyword);
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    adminService.orders.search({ keyword, status: filters.status, paymentStatus: filters.paymentStatus, page: filters.page, size: 10 })
      .then(setData).catch((e) => toast.error(getErrorMessage(e)));
  }, [keyword, filters.status, filters.paymentStatus, filters.page, toast]);

  useEffect(load, [load]);

  return (
    <>
      <PageHeader title="Quản lý đơn hàng" subtitle="Xác nhận, giao hàng, thu tiền COD và hoàn tất đơn hàng" />
      <div className="card ps-card">
        <div className="card-body border-bottom">
          <ul className="nav nav-pills ps-status-tabs mb-3 flex-nowrap overflow-auto">
            {[['', 'Tất cả'], ...Object.entries(ORDER_STATUS).map(([k, v]) => [k, v.label])].map(([k, label]) => (
              <li className="nav-item" key={k}>
                <button type="button" className={`nav-link text-nowrap ${filters.status === k ? 'active' : ''}`} onClick={() => setFilters({ ...filters, status: k, page: 0 })}>{label}</button>
              </li>
            ))}
          </ul>
          <div className="row g-2">
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white"><FiSearch /></span>
                <input className="form-control" placeholder="Mã đơn, tên / SĐT người nhận, email khách hàng..." value={filters.keyword}
                  onChange={(e) => setFilters({ ...filters, keyword: e.target.value, page: 0 })} />
              </div>
            </div>
            <div className="col-md-3">
              <select className="form-select" value={filters.paymentStatus} onChange={(e) => setFilters({ ...filters, paymentStatus: e.target.value, page: 0 })}>
                <option value="">Tất cả thanh toán</option>
                {Object.entries(PAYMENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
          </div>
        </div>
        {!data ? <Loading /> : data.content.length === 0 ? <EmptyState title="Không có đơn hàng phù hợp" /> : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 ps-table">
              <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Người nhận</th><th className="text-center">SL</th><th className="text-end">Tổng tiền</th><th>Trạng thái</th><th>Thanh toán</th><th /></tr></thead>
              <tbody>
                {data.content.map((o) => (
                  <tr key={o.id}>
                    <td><Link to={`/admin/orders/${o.id}`} className="fw-semibold">{o.orderCode}</Link><div className="small text-secondary">{formatDateTime(o.placedAt)}</div></td>
                    <td className="small">{o.customerName}<div className="text-secondary">{o.customerEmail}</div></td>
                    <td className="small">{o.recipientName}<div className="text-secondary">{o.recipientPhone}</div></td>
                    <td className="text-center">{o.totalQuantity}</td>
                    <td className="text-end fw-semibold text-nowrap">{formatVnd(o.totalAmount)}</td>
                    <td><StatusBadge value={o.orderStatus} /></td>
                    <td><StatusBadge type="payment" value={o.paymentStatus} /></td>
                    <td className="text-end"><Link to={`/admin/orders/${o.id}`} className="btn btn-sm btn-light" title="Xem chi tiết"><FiEye /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && (
          <div className="card-body d-flex justify-content-between align-items-center flex-wrap">
            <small className="text-secondary">Tổng: {data.totalElements} đơn hàng</small>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => setFilters({ ...filters, page: p })} />
          </div>
        )}
      </div>
    </>
  );
}
