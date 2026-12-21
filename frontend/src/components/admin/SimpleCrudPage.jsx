import { Fragment, useCallback, useEffect, useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiSearch, FiEye } from 'react-icons/fi';
import PageHeader from './PageHeader';
import ActiveBadge from './ActiveBadge';
import Pagination from '../common/Pagination';
import Loading from '../common/Loading';
import EmptyState from '../common/EmptyState';
import Modal from '../common/Modal';
import ConfirmModal from '../common/ConfirmModal';
import FormField from '../common/FormField';
import useToast from '../../hooks/useToast';
import useDebounce from '../../hooks/useDebounce';
import { formatDateTime, getErrorMessage, getFieldErrors } from '../../utils/format';

/**
 * Trang CRUD dung chung cho Thuong hieu va Danh muc:
 * danh sach + tim kiem + loc trang thai + phan trang + them/sua/xem/xoa/bat-tat.
 * fields: [{ name, label, type: 'text'|'textarea'|'url', required, placeholder }]
 */
export default function SimpleCrudPage({ title, subtitle, entityName, service, fields, renderExtraCols, extraHeaders = [] }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [filters, setFilters] = useState({ keyword: '', active: '', page: 0 });
  const keyword = useDebounce(filters.keyword);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    service.search({ keyword, active: filters.active, page: filters.page, size: 10 })
      .then(setData)
      .catch((e) => toast.error(getErrorMessage(e)));
  }, [service, keyword, filters.active, filters.page, toast]);

  useEffect(load, [load]);

  const openForm = (item) => {
    const initial = { active: true };
    fields.forEach((f) => { initial[f.name] = item?.[f.name] ?? ''; });
    if (item) initial.active = item.active;
    setForm(initial);
    setErrors({});
    setEditing(item || {});
  };

  const onSave = async (e) => {
    e.preventDefault();
    const v = {};
    fields.forEach((f) => { if (f.required && !String(form[f.name] || '').trim()) v[f.name] = `Vui lòng nhập ${f.label.toLowerCase()}`; });
    setErrors(v);
    if (Object.keys(v).length) return;
    setSaving(true);
    try {
      if (editing.id) await service.update(editing.id, form);
      else await service.create(form);
      toast.success(editing.id ? `Đã cập nhật ${entityName}` : `Đã thêm ${entityName}`);
      setEditing(null);
      load();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (item) => {
    try {
      await service.setActive(item.id, !item.active);
      toast.success(item.active ? 'Đã ngừng hoạt động' : 'Đã kích hoạt');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onDelete = async () => {
    setSaving(true);
    try {
      await service.remove(deleting.id);
      toast.success(`Đã xóa ${entityName}`);
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={<button type="button" className="btn btn-primary" onClick={() => openForm(null)}><FiPlus className="me-1" />Thêm {entityName}</button>}
      />
      <div className="card ps-card">
        <div className="card-body border-bottom">
          <div className="row g-2">
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white"><FiSearch /></span>
                <input className="form-control" placeholder={`Tìm theo tên ${entityName}...`} value={filters.keyword}
                  onChange={(e) => setFilters({ ...filters, keyword: e.target.value, page: 0 })} />
              </div>
            </div>
            <div className="col-md-3">
              <select className="form-select" value={filters.active} onChange={(e) => setFilters({ ...filters, active: e.target.value, page: 0 })}>
                <option value="">Tất cả trạng thái</option>
                <option value="true">Đang hoạt động</option>
                <option value="false">Ngừng hoạt động</option>
              </select>
            </div>
          </div>
        </div>
        {!data ? <Loading /> : data.content.length === 0 ? <EmptyState title={`Không tìm thấy ${entityName} nào`} /> : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 ps-table">
              <thead>
                <tr>
                  <th>ID</th><th>Tên</th><th>Slug</th>{extraHeaders.map((h) => <th key={h}>{h}</th>)}
                  <th className="text-center">Số sản phẩm</th><th>Trạng thái</th><th className="text-end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((item) => (
                  <tr key={item.id}>
                    <td>#{item.id}</td>
                    <td className="fw-semibold">{item.name}</td>
                    <td><code>{item.slug}</code></td>
                    {renderExtraCols?.(item)}
                    <td className="text-center">{item.productCount ?? 0}</td>
                    <td>
                      <div className="form-check form-switch mb-0" title="Bật/tắt trạng thái">
                        <input className="form-check-input" type="checkbox" checked={item.active} onChange={() => toggle(item)} />
                        <ActiveBadge active={item.active} />
                      </div>
                    </td>
                    <td className="text-end text-nowrap">
                      <button type="button" className="btn btn-sm btn-light me-1" title="Xem chi tiết" onClick={() => setViewing(item)}><FiEye /></button>
                      <button type="button" className="btn btn-sm btn-light me-1" title="Sửa" onClick={() => openForm(item)}><FiEdit2 /></button>
                      <button type="button" className="btn btn-sm btn-light text-danger" title="Xóa" onClick={() => setDeleting(item)}><FiTrash2 /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && (
          <div className="card-body d-flex justify-content-between align-items-center flex-wrap">
            <small className="text-secondary">Tổng: {data.totalElements} {entityName}</small>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => setFilters({ ...filters, page: p })} />
          </div>
        )}
      </div>

      <Modal
        show={!!editing}
        title={editing?.id ? `Sửa ${entityName}` : `Thêm ${entityName}`}
        onClose={() => setEditing(null)}
        footer={(
          <>
            <button type="button" className="btn btn-light" onClick={() => setEditing(null)}>Hủy</button>
            <button type="submit" form="crud-form" className="btn btn-primary" disabled={saving}>
              {saving && <span className="spinner-border spinner-border-sm me-2" />}Lưu
            </button>
          </>
        )}
      >
        <form id="crud-form" onSubmit={onSave} noValidate>
          {fields.map((f) => (
            <FormField key={f.name} label={f.label} required={f.required} error={errors[f.name]} hint={f.hint}>
              {f.type === 'textarea' ? (
                <textarea className={`form-control ${errors[f.name] ? 'is-invalid' : ''}`} rows={3} value={form[f.name] || ''}
                  placeholder={f.placeholder} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />
              ) : (
                <input className={`form-control ${errors[f.name] ? 'is-invalid' : ''}`} value={form[f.name] || ''}
                  placeholder={f.placeholder} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />
              )}
            </FormField>
          ))}
          <div className="form-check form-switch">
            <input className="form-check-input" type="checkbox" id="crud-active" checked={!!form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            <label className="form-check-label" htmlFor="crud-active">Đang hoạt động</label>
          </div>
        </form>
      </Modal>

      <Modal show={!!viewing} title={`Chi tiết ${entityName}`} onClose={() => setViewing(null)}>
        {viewing && (
          <dl className="row mb-0">
            <dt className="col-4">ID</dt><dd className="col-8">#{viewing.id}</dd>
            {fields.map((f) => (
              <Fragment key={f.name}>
                <dt className="col-4">{f.label}</dt>
                <dd className="col-8 text-break">{viewing[f.name] || <span className="text-secondary">—</span>}</dd>
              </Fragment>
            ))}
            <dt className="col-4">Số sản phẩm</dt><dd className="col-8">{viewing.productCount ?? 0}</dd>
            <dt className="col-4">Trạng thái</dt><dd className="col-8"><ActiveBadge active={viewing.active} /></dd>
            <dt className="col-4">Ngày tạo</dt><dd className="col-8">{formatDateTime(viewing.createdAt)}</dd>
            <dt className="col-4">Cập nhật</dt><dd className="col-8">{formatDateTime(viewing.updatedAt)}</dd>
          </dl>
        )}
      </Modal>

      <ConfirmModal
        show={!!deleting}
        title={`Xóa ${entityName}`}
        message={`Bạn chắc chắn muốn xóa "${deleting?.name}"? Nếu đang có sản phẩm, hệ thống sẽ yêu cầu chuyển sang ngừng hoạt động thay vì xóa.`}
        confirmText="Xóa"
        loading={saving}
        onConfirm={onDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
