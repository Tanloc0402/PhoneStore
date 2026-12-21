import { useCallback, useEffect, useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiSearch, FiEye } from 'react-icons/fi';
import PageHeader from '../../components/admin/PageHeader';
import Pagination from '../../components/common/Pagination';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import ConfirmModal from '../../components/common/ConfirmModal';
import FormField from '../../components/common/FormField';
import StatusBadge from '../../components/common/StatusBadge';
import adminService from '../../services/adminService';
import useToast from '../../hooks/useToast';
import useDebounce from '../../hooks/useDebounce';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { formatDateTime, formatVnd, getErrorMessage, getFieldErrors, toDateTimeLocal } from '../../utils/format';

const EMPTY = {
  code: '', description: '', discountType: 'PERCENT', discountValue: '', maxDiscountAmount: '', minOrderValue: 0,
  usageLimit: '', startDate: '', endDate: '', active: true,
};

function describe(c) {
  return c.discountType === 'PERCENT'
    ? `Giảm ${Number(c.discountValue)}%${c.maxDiscountAmount ? ` (tối đa ${formatVnd(c.maxDiscountAmount)})` : ''}`
    : `Giảm ${formatVnd(c.discountValue)}`;
}

function validate(form) {
  const v = {};
  if (!/^[A-Za-z0-9_-]{3,50}$/.test(form.code.trim())) v.code = 'Mã 3-50 ký tự, chỉ gồm chữ, số, - và _';
  if (!(Number(form.discountValue) > 0)) v.discountValue = 'Giá trị giảm phải lớn hơn 0';
  else if (form.discountType === 'PERCENT' && Number(form.discountValue) > 100) v.discountValue = 'Phần trăm không vượt quá 100';
  if (form.minOrderValue === '' || Number(form.minOrderValue) < 0) v.minOrderValue = 'Giá trị đơn tối thiểu không hợp lệ';
  if (form.usageLimit !== '' && !(Number(form.usageLimit) >= 1)) v.usageLimit = 'Giới hạn tối thiểu là 1';
  if (!form.startDate) v.startDate = 'Chọn ngày bắt đầu';
  if (!form.endDate) v.endDate = 'Chọn ngày kết thúc';
  else if (form.startDate && form.endDate <= form.startDate) v.endDate = 'Ngày kết thúc phải sau ngày bắt đầu';
  return v;
}

/** CRUD ma giam gia. */
export default function CouponPage() {
  useDocumentTitle('Mã giảm giá');
  const toast = useToast();
  const [filters, setFilters] = useState({ keyword: '', active: '', page: 0 });
  const keyword = useDebounce(filters.keyword);
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    adminService.coupons.search({ keyword, active: filters.active, page: filters.page, size: 10 })
      .then(setData).catch((e) => toast.error(getErrorMessage(e)));
  }, [keyword, filters.active, filters.page, toast]);
  useEffect(load, [load]);

  const openForm = (c) => {
    setForm(c ? {
      ...EMPTY, ...c,
      maxDiscountAmount: c.maxDiscountAmount ?? '', usageLimit: c.usageLimit ?? '', description: c.description || '',
      startDate: toDateTimeLocal(c.startDate), endDate: toDateTimeLocal(c.endDate),
    } : EMPTY);
    setErrors({});
    setEditing(c || {});
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const onSave = async (e) => {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setSaving(true);
    const payload = {
      code: form.code.trim(),
      description: form.description,
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      maxDiscountAmount: form.discountType === 'PERCENT' && form.maxDiscountAmount !== '' ? Number(form.maxDiscountAmount) : null,
      minOrderValue: Number(form.minOrderValue),
      usageLimit: form.usageLimit === '' ? null : Number(form.usageLimit),
      startDate: `${form.startDate}:00`,
      endDate: `${form.endDate}:00`,
      active: form.active,
    };
    try {
      if (editing.id) await adminService.coupons.update(editing.id, payload);
      else await adminService.coupons.create(payload);
      toast.success(editing.id ? 'Đã cập nhật mã giảm giá' : 'Đã tạo mã giảm giá');
      setEditing(null);
      load();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (c) => {
    try {
      await adminService.coupons.setActive(c.id, !c.active);
      toast.success(c.active ? 'Đã tắt mã giảm giá' : 'Đã bật mã giảm giá');
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const onDelete = async () => {
    try {
      await adminService.coupons.remove(deleting.id);
      toast.success('Đã xóa mã giảm giá');
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
    setDeleting(null);
  };

  const field = (k) => `form-control ${errors[k] ? 'is-invalid' : ''}`;

  return (
    <>
      <PageHeader
        title="Mã giảm giá"
        subtitle="Giảm theo phần trăm hoặc số tiền cố định – số tiền giảm được tính hoàn toàn ở Backend"
        actions={<button type="button" className="btn btn-primary" onClick={() => openForm(null)}><FiPlus className="me-1" />Tạo mã giảm giá</button>}
      />
      <div className="card ps-card">
        <div className="card-body border-bottom">
          <div className="row g-2">
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white"><FiSearch /></span>
                <input className="form-control" placeholder="Tìm theo mã hoặc mô tả..." value={filters.keyword} onChange={(e) => setFilters({ ...filters, keyword: e.target.value, page: 0 })} />
              </div>
            </div>
            <div className="col-md-3">
              <select className="form-select" value={filters.active} onChange={(e) => setFilters({ ...filters, active: e.target.value, page: 0 })}>
                <option value="">Tất cả</option>
                <option value="true">Đang bật</option>
                <option value="false">Đang tắt</option>
              </select>
            </div>
          </div>
        </div>
        {!data ? <Loading /> : data.content.length === 0 ? <EmptyState title="Chưa có mã giảm giá" /> : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 ps-table">
              <thead>
                <tr><th>Mã</th><th>Ưu đãi</th><th className="text-end">Đơn tối thiểu</th><th className="text-center">Đã dùng</th><th>Thời gian</th><th>Tình trạng</th><th>Bật/tắt</th><th className="text-end">Thao tác</th></tr>
              </thead>
              <tbody>
                {data.content.map((c) => (
                  <tr key={c.id}>
                    <td><code className="fw-bold fs-6">{c.code}</code><div className="small text-secondary text-truncate" style={{ maxWidth: 220 }}>{c.description}</div></td>
                    <td className="small">{describe(c)}</td>
                    <td className="text-end small">{formatVnd(c.minOrderValue)}</td>
                    <td className="text-center small">{c.usedCount} / {c.usageLimit ?? '∞'}</td>
                    <td className="small text-nowrap">{formatDateTime(c.startDate)}<br />{formatDateTime(c.endDate)}</td>
                    <td><StatusBadge type="coupon" value={c.state} /></td>
                    <td>
                      <div className="form-check form-switch mb-0">
                        <input className="form-check-input" type="checkbox" checked={c.active} onChange={() => toggle(c)} aria-label="Bật/tắt" />
                      </div>
                    </td>
                    <td className="text-end text-nowrap">
                      <button type="button" className="btn btn-sm btn-light me-1" title="Xem" onClick={() => setViewing(c)}><FiEye /></button>
                      <button type="button" className="btn btn-sm btn-light me-1" title="Sửa" onClick={() => openForm(c)}><FiEdit2 /></button>
                      <button type="button" className="btn btn-sm btn-light text-danger" title="Xóa" onClick={() => setDeleting(c)}><FiTrash2 /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && (
          <div className="card-body d-flex justify-content-between align-items-center flex-wrap">
            <small className="text-secondary">Tổng: {data.totalElements} mã</small>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => setFilters({ ...filters, page: p })} />
          </div>
        )}
      </div>

      <Modal
        show={!!editing}
        size="lg"
        title={editing?.id ? 'Sửa mã giảm giá' : 'Tạo mã giảm giá'}
        onClose={() => setEditing(null)}
        footer={(
          <>
            <button type="button" className="btn btn-light" onClick={() => setEditing(null)}>Hủy</button>
            <button type="submit" form="coupon-form" className="btn btn-primary" disabled={saving}>
              {saving && <span className="spinner-border spinner-border-sm me-2" />}Lưu
            </button>
          </>
        )}
      >
        <form id="coupon-form" onSubmit={onSave} noValidate className="row">
          <FormField className="col-md-6 mb-3" label="Mã giảm giá" required error={errors.code}>
            <input className={`${field('code')} text-uppercase`} value={form.code} onChange={set('code')} placeholder="VD: SALE10" />
          </FormField>
          <FormField className="col-md-6 mb-3" label="Loại giảm giá" required>
            <select className="form-select" value={form.discountType} onChange={set('discountType')}>
              <option value="PERCENT">Giảm theo phần trăm (%)</option>
              <option value="FIXED">Giảm số tiền cố định (₫)</option>
            </select>
          </FormField>
          <FormField className="col-12 mb-3" label="Mô tả" error={errors.description}>
            <input className={field('description')} maxLength={255} value={form.description} onChange={set('description')} />
          </FormField>
          <FormField className="col-md-4 mb-3" label={form.discountType === 'PERCENT' ? 'Phần trăm giảm' : 'Số tiền giảm (₫)'} required error={errors.discountValue}>
            <input type="number" min="0" className={field('discountValue')} value={form.discountValue} onChange={set('discountValue')} />
          </FormField>
          {form.discountType === 'PERCENT' && (
            <FormField className="col-md-4 mb-3" label="Giảm tối đa (₫)" hint="Để trống = không giới hạn" error={errors.maxDiscountAmount}>
              <input type="number" min="0" className={field('maxDiscountAmount')} value={form.maxDiscountAmount} onChange={set('maxDiscountAmount')} />
            </FormField>
          )}
          <FormField className="col-md-4 mb-3" label="Đơn tối thiểu (₫)" required error={errors.minOrderValue}>
            <input type="number" min="0" className={field('minOrderValue')} value={form.minOrderValue} onChange={set('minOrderValue')} />
          </FormField>
          <FormField className="col-md-4 mb-3" label="Giới hạn lượt dùng" hint="Để trống = không giới hạn" error={errors.usageLimit}>
            <input type="number" min="1" className={field('usageLimit')} value={form.usageLimit} onChange={set('usageLimit')} />
          </FormField>
          <FormField className="col-md-4 mb-3" label="Bắt đầu" required error={errors.startDate}>
            <input type="datetime-local" className={field('startDate')} value={form.startDate} onChange={set('startDate')} />
          </FormField>
          <FormField className="col-md-4 mb-3" label="Kết thúc" required error={errors.endDate}>
            <input type="datetime-local" className={field('endDate')} value={form.endDate} onChange={set('endDate')} />
          </FormField>
          <div className="col-12">
            <div className="form-check form-switch">
              <input className="form-check-input" type="checkbox" id="c-active" checked={form.active} onChange={set('active')} />
              <label className="form-check-label" htmlFor="c-active">Kích hoạt</label>
            </div>
          </div>
        </form>
      </Modal>

      <Modal show={!!viewing} title={`Mã ${viewing?.code || ''}`} onClose={() => setViewing(null)}>
        {viewing && (
          <dl className="row mb-0 small">
            <dt className="col-5">Ưu đãi</dt><dd className="col-7">{describe(viewing)}</dd>
            <dt className="col-5">Mô tả</dt><dd className="col-7">{viewing.description || '—'}</dd>
            <dt className="col-5">Đơn tối thiểu</dt><dd className="col-7">{formatVnd(viewing.minOrderValue)}</dd>
            <dt className="col-5">Lượt dùng</dt><dd className="col-7">{viewing.usedCount} / {viewing.usageLimit ?? 'không giới hạn'}</dd>
            <dt className="col-5">Thời gian</dt><dd className="col-7">{formatDateTime(viewing.startDate)} → {formatDateTime(viewing.endDate)}</dd>
            <dt className="col-5">Tình trạng</dt><dd className="col-7"><StatusBadge type="coupon" value={viewing.state} /></dd>
            <dt className="col-5">Ngày tạo</dt><dd className="col-7">{formatDateTime(viewing.createdAt)}</dd>
          </dl>
        )}
      </Modal>

      <ConfirmModal
        show={!!deleting}
        title="Xóa mã giảm giá"
        confirmText="Xóa"
        onConfirm={onDelete}
        onClose={() => setDeleting(null)}
        message={`Xóa mã "${deleting?.code}"? Mã đã được dùng trong đơn hàng không thể xóa (hãy tắt mã thay vì xóa).`}
      />
    </>
  );
}
