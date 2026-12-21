import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft, FiShoppingBag, FiDollarSign, FiMapPin } from 'react-icons/fi';
import PageHeader from '../../components/admin/PageHeader';
import ActiveBadge from '../../components/admin/ActiveBadge';
import StatCard from '../../components/admin/StatCard';
import Loading from '../../components/common/Loading';
import Pagination from '../../components/common/Pagination';
import StatusBadge from '../../components/common/StatusBadge';
import adminService from '../../services/adminService';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { formatDate, formatDateTime, formatVnd, getErrorMessage } from '../../utils/format';

/** Chi tiet khach hang + lich su don hang. */
export default function UserDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [detail, setDetail] = useState(null);
  const [orders, setOrders] = useState(null);
  const [page, setPage] = useState(0);
  useDocumentTitle(detail?.user.fullName || 'Chi tiết khách hàng');

  useEffect(() => {
    adminService.users.get(id).then(setDetail).catch((e) => toast.error(getErrorMessage(e)));
  }, [id, toast]);

  useEffect(() => {
    adminService.users.orders(id, { page, size: 5 }).then(setOrders).catch((e) => toast.error(getErrorMessage(e)));
  }, [id, page, toast]);

  if (!detail) return <Loading />;
  const u = detail.user;

  return (
    <>
      <PageHeader title={u.fullName} subtitle={u.email} actions={<Link to="/admin/users" className="btn btn-light"><FiArrowLeft className="me-1" />Danh sách</Link>} />
      <div className="row g-3 mb-3">
        <div className="col-md-4"><StatCard label="Số đơn hàng" value={detail.orderCount} color="primary" icon={<FiShoppingBag />} /></div>
        <div className="col-md-4"><StatCard label="Tổng chi tiêu" value={formatVnd(detail.totalSpent)} color="success" icon={<FiDollarSign />} /></div>
        <div className="col-md-4"><StatCard label="Địa chỉ đã lưu" value={detail.addressCount} color="info" icon={<FiMapPin />} /></div>
      </div>
      <div className="row g-3">
        <div className="col-lg-4">
          <div className="card ps-card">
            <div className="card-header bg-white fw-semibold">Thông tin tài khoản</div>
            <div className="card-body small">
              <dl className="row mb-0">
                <dt className="col-5">ID</dt><dd className="col-7">#{u.id}</dd>
                <dt className="col-5">Họ tên</dt><dd className="col-7">{u.fullName}</dd>
                <dt className="col-5">Email</dt><dd className="col-7 text-break">{u.email}</dd>
                <dt className="col-5">Điện thoại</dt><dd className="col-7">{u.phone}</dd>
                <dt className="col-5">Vai trò</dt><dd className="col-7">{u.role === 'ADMIN' ? 'Quản trị viên' : 'Khách hàng'}</dd>
                <dt className="col-5">Ngày tạo</dt><dd className="col-7">{formatDate(u.createdAt)}</dd>
                <dt className="col-5">Trạng thái</dt><dd className="col-7"><ActiveBadge active={u.active} on="Hoạt động" off="Đã khóa" /></dd>
              </dl>
            </div>
          </div>
        </div>
        <div className="col-lg-8">
          <div className="card ps-card">
            <div className="card-header bg-white fw-semibold">Lịch sử đơn hàng</div>
            {!orders ? <Loading /> : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 small">
                  <thead><tr><th>Mã đơn</th><th>Ngày đặt</th><th className="text-end">Tổng tiền</th><th>Trạng thái</th><th>Thanh toán</th></tr></thead>
                  <tbody>
                    {orders.content.length === 0 && <tr><td colSpan={5} className="text-center text-secondary py-4">Chưa có đơn hàng</td></tr>}
                    {orders.content.map((o) => (
                      <tr key={o.id}>
                        <td><Link to={`/admin/orders/${o.id}`} className="fw-semibold">{o.orderCode}</Link></td>
                        <td>{formatDateTime(o.placedAt)}</td>
                        <td className="text-end">{formatVnd(o.totalAmount)}</td>
                        <td><StatusBadge value={o.orderStatus} /></td>
                        <td><StatusBadge type="payment" value={o.paymentStatus} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {orders && <div className="card-body py-2"><Pagination page={orders.page} totalPages={orders.totalPages} onChange={setPage} /></div>}
          </div>
        </div>
      </div>
    </>
  );
}
