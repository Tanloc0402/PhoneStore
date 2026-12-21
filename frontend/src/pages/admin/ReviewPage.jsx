import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiSearch, FiEye, FiEyeOff } from 'react-icons/fi';
import PageHeader from '../../components/admin/PageHeader';
import Pagination from '../../components/common/Pagination';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import StarRating from '../../components/common/StarRating';
import adminService from '../../services/adminService';
import useToast from '../../hooks/useToast';
import useDebounce from '../../hooks/useDebounce';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { formatDateTime, getErrorMessage } from '../../utils/format';

/** Quan ly danh gia: tim kiem, loc, an / hien. */
export default function ReviewPage() {
  useDocumentTitle('Đánh giá');
  const toast = useToast();
  const [filters, setFilters] = useState({ keyword: '', visible: '', rating: '', page: 0 });
  const keyword = useDebounce(filters.keyword);
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    adminService.reviews.search({ keyword, visible: filters.visible, rating: filters.rating, page: filters.page, size: 10 })
      .then(setData).catch((e) => toast.error(getErrorMessage(e)));
  }, [keyword, filters.visible, filters.rating, filters.page, toast]);
  useEffect(load, [load]);

  const toggle = async (r) => {
    try {
      await adminService.reviews.setVisible(r.id, !r.visible);
      toast.success(r.visible ? 'Đã ẩn đánh giá' : 'Đã hiện đánh giá');
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader title="Quản lý đánh giá" subtitle="Ẩn / hiện đánh giá của khách hàng đã mua sản phẩm" />
      <div className="card ps-card">
        <div className="card-body border-bottom">
          <div className="row g-2">
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white"><FiSearch /></span>
                <input className="form-control" placeholder="Tìm theo sản phẩm, khách hàng, nội dung..." value={filters.keyword} onChange={(e) => setFilters({ ...filters, keyword: e.target.value, page: 0 })} />
              </div>
            </div>
            <div className="col-6 col-md-3">
              <select className="form-select" value={filters.rating} onChange={(e) => setFilters({ ...filters, rating: e.target.value, page: 0 })}>
                <option value="">Tất cả số sao</option>
                {[5, 4, 3, 2, 1].map((s) => <option key={s} value={s}>{s} sao</option>)}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <select className="form-select" value={filters.visible} onChange={(e) => setFilters({ ...filters, visible: e.target.value, page: 0 })}>
                <option value="">Tất cả</option>
                <option value="true">Đang hiển thị</option>
                <option value="false">Đã ẩn</option>
              </select>
            </div>
          </div>
        </div>
        {!data ? <Loading /> : data.content.length === 0 ? <EmptyState title="Chưa có đánh giá" description="Đánh giá chỉ được tạo bởi khách hàng đã nhận hàng thành công." /> : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 ps-table">
              <thead><tr><th>Sản phẩm</th><th>Khách hàng</th><th>Đánh giá</th><th>Ngày</th><th>Trạng thái</th><th className="text-end">Thao tác</th></tr></thead>
              <tbody>
                {data.content.map((r) => (
                  <tr key={r.id} className={r.visible ? '' : 'opacity-75'}>
                    <td className="small"><Link to={`/admin/products/${r.productId}/edit`}>{r.productName}</Link></td>
                    <td className="small">{r.userName}</td>
                    <td style={{ maxWidth: 360 }}>
                      <StarRating value={r.rating} size={13} />
                      <div className="small">{r.comment || <span className="text-secondary">(Không có bình luận)</span>}</div>
                    </td>
                    <td className="small text-nowrap">{formatDateTime(r.createdAt)}</td>
                    <td><span className={`badge ${r.visible ? 'text-bg-success' : 'text-bg-secondary'}`}>{r.visible ? 'Hiển thị' : 'Đã ẩn'}</span></td>
                    <td className="text-end">
                      <button type="button" className="btn btn-sm btn-light" title={r.visible ? 'Ẩn đánh giá' : 'Hiện đánh giá'} onClick={() => toggle(r)}>
                        {r.visible ? <FiEyeOff /> : <FiEye />}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && (
          <div className="card-body d-flex justify-content-between align-items-center flex-wrap">
            <small className="text-secondary">Tổng: {data.totalElements} đánh giá</small>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => setFilters({ ...filters, page: p })} />
          </div>
        )}
      </div>
    </>
  );
}
