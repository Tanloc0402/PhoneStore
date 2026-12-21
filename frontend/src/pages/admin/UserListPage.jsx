import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiSearch, FiEye, FiLock, FiUnlock } from 'react-icons/fi';
import PageHeader from '../../components/admin/PageHeader';
import ActiveBadge from '../../components/admin/ActiveBadge';
import Pagination from '../../components/common/Pagination';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import adminService from '../../services/adminService';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import useDebounce from '../../hooks/useDebounce';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function UserListPage() {
  useDocumentTitle('Khách hàng');
  const { user: me } = useAuth();
  const toast = useToast();
  const [filters, setFilters] = useState({ keyword: '', role: 'CUSTOMER', active: '', page: 0 });
  const keyword = useDebounce(filters.keyword);
  const [data, setData] = useState(null);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    adminService.users.search({ keyword, role: filters.role, active: filters.active, page: filters.page, size: 10 })
      .then(setData).catch((e) => toast.error(getErrorMessage(e)));
  }, [keyword, filters.role, filters.active, filters.page, toast]);
  useEffect(load, [load]);

  const toggle = async () => {
    setBusy(true);
    try {
      await adminService.users.setActive(target.id, !target.active);
      toast.success(target.active ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản');
      setTarget(null);
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Quản lý khách hàng" subtitle="Xem thông tin, lịch sử đơn hàng, khóa / mở khóa tài khoản" />
      <div className="card ps-card">
        <div className="card-body border-bottom">
          <div className="row g-2">
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white"><FiSearch /></span>
                <input className="form-control" placeholder="Tìm theo tên, email, số điện thoại..." value={filters.keyword} onChange={(e) => setFilters({ ...filters, keyword: e.target.value, page: 0 })} />
              </div>
            </div>
            <div className="col-6 col-md-3">
              <select className="form-select" value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value, page: 0 })}>
                <option value="">Tất cả vai trò</option>
                <option value="CUSTOMER">Khách hàng</option>
                <option value="ADMIN">Quản trị viên</option>
              </select>
            </div>
            <div className="col-6 col-md-3">
              <select className="form-select" value={filters.active} onChange={(e) => setFilters({ ...filters, active: e.target.value, page: 0 })}>
                <option value="">Tất cả trạng thái</option>
                <option value="true">Đang hoạt động</option>
                <option value="false">Đã khóa</option>
              </select>
            </div>
          </div>
        </div>
        {!data ? <Loading /> : data.content.length === 0 ? <EmptyState title="Không tìm thấy tài khoản" /> : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 ps-table">
              <thead><tr><th>Họ tên</th><th>Email</th><th>Điện thoại</th><th>Vai trò</th><th>Ngày tham gia</th><th>Trạng thái</th><th className="text-end">Thao tác</th></tr></thead>
              <tbody>
                {data.content.map((u) => (
                  <tr key={u.id}>
                    <td className="fw-semibold text-nowrap"><span className="ps-avatar me-2">{u.fullName.charAt(0)}</span>{u.fullName}</td>
                    <td className="small">{u.email}</td>
                    <td className="small">{u.phone}</td>
                    <td><span className={`badge ${u.role === 'ADMIN' ? 'text-bg-dark' : 'text-bg-light border'}`}>{u.role === 'ADMIN' ? 'Quản trị viên' : 'Khách hàng'}</span></td>
                    <td className="small">{formatDate(u.createdAt)}</td>
                    <td><ActiveBadge active={u.active} on="Hoạt động" off="Đã khóa" /></td>
                    <td className="text-end text-nowrap">
                      <Link to={`/admin/users/${u.id}`} className="btn btn-sm btn-light me-1" title="Xem chi tiết"><FiEye /></Link>
                      {u.role !== 'ADMIN' && u.id !== me.id && (
                        <button type="button" className={`btn btn-sm btn-light ${u.active ? 'text-danger' : 'text-success'}`} title={u.active ? 'Khóa' : 'Mở khóa'} onClick={() => setTarget(u)}>
                          {u.active ? <FiLock /> : <FiUnlock />}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && (
          <div className="card-body d-flex justify-content-between align-items-center flex-wrap">
            <small className="text-secondary">Tổng: {data.totalElements} tài khoản</small>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => setFilters({ ...filters, page: p })} />
          </div>
        )}
      </div>
      <ConfirmModal
        show={!!target}
        title={target?.active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
        variant={target?.active ? 'danger' : 'success'}
        confirmText={target?.active ? 'Khóa' : 'Mở khóa'}
        loading={busy}
        onConfirm={toggle}
        onClose={() => setTarget(null)}
        message={target?.active ? `Khóa tài khoản "${target?.fullName}"? Người dùng sẽ bị đăng xuất và không thể đăng nhập.` : `Mở khóa tài khoản "${target?.fullName}"?`}
      />
    </>
  );
}
