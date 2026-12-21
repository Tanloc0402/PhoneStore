import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus, FiEdit2, FiTrash2, FiSearch, FiStar, FiEye } from 'react-icons/fi';
import PageHeader from '../../components/admin/PageHeader';
import ActiveBadge from '../../components/admin/ActiveBadge';
import Pagination from '../../components/common/Pagination';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import Modal from '../../components/common/Modal';
import ProductImage from '../../components/common/ProductImage';
import adminService from '../../services/adminService';
import brandService from '../../services/brandService';
import categoryService from '../../services/categoryService';
import useToast from '../../hooks/useToast';
import useDebounce from '../../hooks/useDebounce';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { formatVnd, getErrorMessage } from '../../utils/format';

export default function AdminProductListPage() {
  useDocumentTitle('Quản lý sản phẩm');
  const toast = useToast();
  const [filters, setFilters] = useState({ keyword: '', brandId: '', categoryId: '', active: '', featured: '', sort: '', page: 0 });
  const keyword = useDebounce(filters.keyword);
  const [data, setData] = useState(null);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [deleting, setDeleting] = useState(null);
  const [stockEdit, setStockEdit] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    brandService.getActive().then(setBrands).catch(() => {});
    categoryService.getActive().then(setCategories).catch(() => {});
  }, []);

  const load = useCallback(() => {
    adminService.products.search({ ...filters, keyword, size: 10 }).then(setData).catch((e) => toast.error(getErrorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword, filters.brandId, filters.categoryId, filters.active, filters.featured, filters.sort, filters.page, toast]);

  useEffect(load, [load]);

  const setFilter = (k, v) => setFilters({ ...filters, [k]: v, page: 0 });

  const run = async (fn, msg) => {
    try {
      await fn();
      toast.success(msg);
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const onDelete = async () => {
    setBusy(true);
    try {
      const res = await adminService.products.remove(deleting.id);
      toast.success(res.message);
      setDeleting(null);
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const saveStock = async () => {
    const qty = Number(stockEdit.value);
    if (!Number.isInteger(qty) || qty < 0) {
      toast.warning('Số lượng tồn kho phải là số nguyên không âm');
      return;
    }
    setBusy(true);
    await run(() => adminService.products.updateStock(stockEdit.product.id, qty), 'Đã cập nhật tồn kho');
    setBusy(false);
    setStockEdit(null);
  };

  return (
    <>
      <PageHeader title="Quản lý sản phẩm" subtitle="Thêm, sửa, quản lý giá, tồn kho, hình ảnh và thông số kỹ thuật"
        actions={<Link to="/admin/products/new" className="btn btn-primary"><FiPlus className="me-1" />Thêm sản phẩm</Link>} />
      <div className="card ps-card">
        <div className="card-body border-bottom">
          <div className="row g-2">
            <div className="col-lg-4">
              <div className="input-group">
                <span className="input-group-text bg-white"><FiSearch /></span>
                <input className="form-control" placeholder="Tìm theo tên, SKU, thương hiệu..." value={filters.keyword} onChange={(e) => setFilter('keyword', e.target.value)} />
              </div>
            </div>
            <div className="col-6 col-lg-2">
              <select className="form-select" value={filters.brandId} onChange={(e) => setFilter('brandId', e.target.value)}>
                <option value="">Thương hiệu</option>
                {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="col-6 col-lg-2">
              <select className="form-select" value={filters.categoryId} onChange={(e) => setFilter('categoryId', e.target.value)}>
                <option value="">Danh mục</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="col-6 col-lg-2">
              <select className="form-select" value={filters.active} onChange={(e) => setFilter('active', e.target.value)}>
                <option value="">Trạng thái</option>
                <option value="true">Đang bán</option>
                <option value="false">Ngừng kinh doanh</option>
              </select>
            </div>
            <div className="col-6 col-lg-2">
              <select className="form-select" value={filters.sort} onChange={(e) => setFilter('sort', e.target.value)}>
                <option value="">Mới nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
                <option value="stock_asc">Tồn kho ít nhất</option>
                <option value="name_asc">Tên A-Z</option>
              </select>
            </div>
          </div>
        </div>
        {!data ? <Loading /> : data.content.length === 0 ? <EmptyState title="Không tìm thấy sản phẩm" /> : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 ps-table">
              <thead>
                <tr><th>Sản phẩm</th><th>Thương hiệu / Danh mục</th><th className="text-end">Giá bán</th><th className="text-center">Tồn kho</th><th className="text-center">Nổi bật</th><th>Trạng thái</th><th className="text-end">Thao tác</th></tr>
              </thead>
              <tbody>
                {data.content.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <div className="ps-cart-thumb ps-cart-thumb-sm"><ProductImage src={p.thumbnailUrl} alt={p.name} /></div>
                        <div className="min-w-0">
                          <div className="fw-semibold text-truncate" style={{ maxWidth: 260 }}>{p.name}</div>
                          <small className="text-secondary">SKU: {p.sku}</small>
                        </div>
                      </div>
                    </td>
                    <td className="small">{p.brandName}<div className="text-secondary">{p.categoryName}</div></td>
                    <td className="text-end text-nowrap">
                      <div className="fw-semibold">{formatVnd(p.finalPrice)}</div>
                      {p.salePrice && <small className="text-secondary text-decoration-line-through">{formatVnd(p.price)}</small>}
                    </td>
                    <td className="text-center">
                      <button type="button" className={`btn btn-sm ${p.stockQuantity <= 5 ? 'btn-outline-danger' : 'btn-outline-secondary'}`} title="Cập nhật tồn kho"
                        onClick={() => setStockEdit({ product: p, value: p.stockQuantity })}>{p.stockQuantity}</button>
                    </td>
                    <td className="text-center">
                      <button type="button" className="btn btn-sm btn-link" title={p.featured ? 'Bỏ nổi bật' : 'Đánh dấu nổi bật'}
                        onClick={() => run(() => adminService.products.setFeatured(p.id, !p.featured), p.featured ? 'Đã bỏ nổi bật' : 'Đã đánh dấu nổi bật')}>
                        <FiStar className={p.featured ? 'text-warning' : 'text-secondary'} fill={p.featured ? 'currentColor' : 'none'} size={18} />
                      </button>
                    </td>
                    <td>
                      <div className="form-check form-switch mb-0">
                        <input className="form-check-input" type="checkbox" checked={p.active}
                          onChange={() => run(() => adminService.products.setActive(p.id, !p.active), p.active ? 'Đã ngừng kinh doanh' : 'Đã mở bán lại')} />
                        <ActiveBadge active={p.active} on="Đang bán" off="Ngừng bán" />
                      </div>
                    </td>
                    <td className="text-end text-nowrap">
                      {p.active && <a href={`/products/${p.slug}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-light me-1" title="Xem trên cửa hàng"><FiEye /></a>}
                      <Link to={`/admin/products/${p.id}/edit`} className="btn btn-sm btn-light me-1" title="Sửa"><FiEdit2 /></Link>
                      <button type="button" className="btn btn-sm btn-light text-danger" title="Xóa" onClick={() => setDeleting(p)}><FiTrash2 /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && (
          <div className="card-body d-flex justify-content-between align-items-center flex-wrap">
            <small className="text-secondary">Tổng: {data.totalElements} sản phẩm</small>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => setFilters({ ...filters, page: p })} />
          </div>
        )}
      </div>

      <ConfirmModal show={!!deleting} title="Xóa sản phẩm" confirmText="Xóa" loading={busy} onConfirm={onDelete} onClose={() => setDeleting(null)}
        message={`Xóa "${deleting?.name}"? Nếu sản phẩm đã có trong đơn hàng, hệ thống sẽ chuyển sang "ngừng kinh doanh" để giữ lịch sử đơn hàng.`} />

      <Modal show={!!stockEdit} title="Cập nhật tồn kho" onClose={() => setStockEdit(null)}
        footer={<><button type="button" className="btn btn-light" onClick={() => setStockEdit(null)}>Hủy</button><button type="button" className="btn btn-primary" disabled={busy} onClick={saveStock}>Lưu</button></>}>
        {stockEdit && (
          <>
            <p className="mb-2">{stockEdit.product.name}</p>
            <input type="number" min="0" className="form-control" value={stockEdit.value} onChange={(e) => setStockEdit({ ...stockEdit, value: e.target.value })} />
          </>
        )}
      </Modal>
    </>
  );
}
