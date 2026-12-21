import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiPlus, FiTrash2, FiUpload, FiArrowUp, FiArrowDown } from 'react-icons/fi';
import PageHeader from '../../components/admin/PageHeader';
import FormField from '../../components/common/FormField';
import Loading from '../../components/common/Loading';
import ProductImage from '../../components/common/ProductImage';
import adminService from '../../services/adminService';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { formatVnd, getErrorMessage, getFieldErrors } from '../../utils/format';

const EMPTY = {
  brandId: '', categoryId: '', name: '', slug: '', sku: '', shortDescription: '', description: '',
  price: '', salePrice: '', stockQuantity: 0, thumbnailUrl: '', featured: false, active: true,
  imageUrls: [], specifications: [{ name: 'Màn hình', value: '' }, { name: 'Chip', value: '' }, { name: 'RAM', value: '' }, { name: 'Bộ nhớ trong', value: '' }, { name: 'Pin', value: '' }],
};

function validate(f) {
  const e = {};
  if (!f.name.trim()) e.name = 'Vui lòng nhập tên sản phẩm';
  if (!f.sku.trim()) e.sku = 'Vui lòng nhập mã SKU';
  else if (!/^[A-Za-z0-9-_]+$/.test(f.sku.trim())) e.sku = 'SKU chỉ gồm chữ, số, dấu - và _';
  if (f.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug)) e.slug = 'Slug chỉ gồm chữ thường, số và dấu gạch ngang';
  if (!f.brandId) e.brandId = 'Vui lòng chọn thương hiệu';
  if (!f.categoryId) e.categoryId = 'Vui lòng chọn danh mục';
  if (!(Number(f.price) >= 1000)) e.price = 'Giá bán tối thiểu 1.000đ';
  if (f.salePrice !== '' && f.salePrice !== null) {
    if (!(Number(f.salePrice) >= 1000)) e.salePrice = 'Giá khuyến mãi tối thiểu 1.000đ';
    else if (Number(f.salePrice) > Number(f.price)) e.salePrice = 'Giá khuyến mãi không được lớn hơn giá gốc';
  }
  if (!Number.isInteger(Number(f.stockQuantity)) || Number(f.stockQuantity) < 0) e.stockQuantity = 'Tồn kho phải là số nguyên không âm';
  if (f.specifications.some((s) => !s.name.trim() || !s.value.trim())) e.specifications = 'Vui lòng nhập đầy đủ tên và giá trị thông số (hoặc xóa dòng trống)';
  return e;
}

/** Them moi / chinh sua san pham (gia, ton kho, hinh anh, thong so ky thuat). */
export default function ProductFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  useDocumentTitle(isEdit ? 'Sửa sản phẩm' : 'Thêm sản phẩm');
  const navigate = useNavigate();
  const toast = useToast();
  const fileRef = useRef(null);
  const [form, setForm] = useState(isEdit ? null : EMPTY);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newUrl, setNewUrl] = useState('');

  useEffect(() => {
    // Admin thay ca thuong hieu / danh muc dang tat de gan cho san pham
    adminService.brands.search({ size: 100 }).then((r) => setBrands(r.content)).catch(() => {});
    adminService.categories.search({ size: 100 }).then((r) => setCategories(r.content)).catch(() => {});
    if (isEdit) {
      adminService.products.get(id).then((p) => setForm({
        brandId: p.brand.id, categoryId: p.category.id, name: p.name, slug: p.slug, sku: p.sku,
        shortDescription: p.shortDescription || '', description: p.description || '',
        price: p.price, salePrice: p.salePrice ?? '', stockQuantity: p.stockQuantity, thumbnailUrl: p.thumbnailUrl || '',
        featured: p.featured, active: p.active,
        imageUrls: p.images.map((i) => i.imageUrl),
        specifications: p.specifications.map((s) => ({ name: s.name, value: s.value })),
      })).catch((e) => { toast.error(getErrorMessage(e)); navigate('/admin/products'); });
    }
  }, [id, isEdit, navigate, toast]);

  if (!form) return <Loading />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const addImageUrl = (url) => {
    const u = url.trim();
    if (!u) return;
    if (form.imageUrls.includes(u)) { toast.warning('Ảnh đã có trong danh sách'); return; }
    if (form.imageUrls.length >= 10) { toast.warning('Tối đa 10 hình ảnh'); return; }
    setForm((f) => ({ ...f, imageUrls: [...f.imageUrls, u], thumbnailUrl: f.thumbnailUrl || u }));
  };

  const onUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const res = await adminService.products.uploadImage(file);
      addImageUrl(res.url);
      toast.success('Đã tải ảnh lên');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const moveImage = (idx, dir) => {
    const list = [...form.imageUrls];
    const j = idx + dir;
    if (j < 0 || j >= list.length) return;
    [list[idx], list[j]] = [list[j], list[idx]];
    setForm({ ...form, imageUrls: list });
  };

  const removeImage = (url) => setForm({ ...form, imageUrls: form.imageUrls.filter((u) => u !== url), thumbnailUrl: form.thumbnailUrl === url ? '' : form.thumbnailUrl });

  const setSpec = (idx, key, value) => {
    const specs = form.specifications.map((s, i) => (i === idx ? { ...s, [key]: value } : s));
    setForm({ ...form, specifications: specs });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) { toast.warning('Vui lòng kiểm tra lại các trường được đánh dấu'); return; }
    setSaving(true);
    const payload = {
      ...form,
      brandId: Number(form.brandId),
      categoryId: Number(form.categoryId),
      price: Number(form.price),
      salePrice: form.salePrice === '' ? null : Number(form.salePrice),
      stockQuantity: Number(form.stockQuantity),
      slug: form.slug.trim() || null,
      thumbnailUrl: form.thumbnailUrl || null,
    };
    try {
      if (isEdit) await adminService.products.update(id, payload);
      else await adminService.products.create(payload);
      toast.success(isEdit ? 'Đã cập nhật sản phẩm' : 'Đã thêm sản phẩm mới');
      navigate('/admin/products');
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const inputCls = (k) => `form-control ${errors[k] ? 'is-invalid' : ''}`;
  const discount = form.salePrice && Number(form.price) > 0 ? Math.round((1 - Number(form.salePrice) / Number(form.price)) * 100) : 0;

  return (
    <form onSubmit={onSubmit} noValidate>
      <PageHeader
        title={isEdit ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}
        subtitle={isEdit ? form.name : 'Nhập thông tin sản phẩm'}
        actions={(
          <>
            <Link to="/admin/products" className="btn btn-light"><FiArrowLeft className="me-1" />Quay lại</Link>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving && <span className="spinner-border spinner-border-sm me-2" />}Lưu sản phẩm</button>
          </>
        )}
      />
      <div className="row g-3">
        <div className="col-xl-8">
          <div className="card ps-card mb-3">
            <div className="card-header bg-white fw-semibold">Thông tin cơ bản</div>
            <div className="card-body row">
              <FormField className="col-12 mb-3" label="Tên sản phẩm" required error={errors.name}><input className={inputCls('name')} value={form.name} onChange={set('name')} placeholder="VD: iPhone 15 Pro Max 256GB" /></FormField>
              <FormField className="col-md-6 mb-3" label="Mã SKU" required error={errors.sku}><input className={inputCls('sku')} value={form.sku} onChange={set('sku')} placeholder="APL-IP15PM-256" /></FormField>
              <FormField className="col-md-6 mb-3" label="Slug (đường dẫn)" error={errors.slug} hint="Để trống để tự sinh từ tên"><input className={inputCls('slug')} value={form.slug} onChange={set('slug')} /></FormField>
              <FormField className="col-md-6 mb-3" label="Thương hiệu" required error={errors.brandId}>
                <select className={`form-select ${errors.brandId ? 'is-invalid' : ''}`} value={form.brandId} onChange={set('brandId')}>
                  <option value="">-- Chọn thương hiệu --</option>
                  {brands.map((b) => <option key={b.id} value={b.id}>{b.name}{!b.active ? ' (ngừng hoạt động)' : ''}</option>)}
                </select>
              </FormField>
              <FormField className="col-md-6 mb-3" label="Danh mục" required error={errors.categoryId}>
                <select className={`form-select ${errors.categoryId ? 'is-invalid' : ''}`} value={form.categoryId} onChange={set('categoryId')}>
                  <option value="">-- Chọn danh mục --</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{!c.active ? ' (ngừng hoạt động)' : ''}</option>)}
                </select>
              </FormField>
              <FormField className="col-12 mb-3" label="Mô tả ngắn" error={errors.shortDescription}><input className={inputCls('shortDescription')} maxLength={500} value={form.shortDescription} onChange={set('shortDescription')} /></FormField>
              <FormField className="col-12 mb-0" label="Mô tả chi tiết" error={errors.description}><textarea className={inputCls('description')} rows={6} value={form.description} onChange={set('description')} /></FormField>
            </div>
          </div>

          <div className="card ps-card mb-3">
            <div className="card-header bg-white fw-semibold d-flex justify-content-between align-items-center">
              Thông số kỹ thuật
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setForm({ ...form, specifications: [...form.specifications, { name: '', value: '' }] })}><FiPlus className="me-1" />Thêm dòng</button>
            </div>
            <div className="card-body">
              {errors.specifications && <div className="alert alert-danger py-2 small">{errors.specifications}</div>}
              {form.specifications.length === 0 && <p className="text-secondary small mb-0">Chưa có thông số.</p>}
              {form.specifications.map((s, idx) => (
                <div className="row g-2 mb-2" key={idx}>
                  <div className="col-4"><input className="form-control form-control-sm" placeholder="Tên thông số" value={s.name} onChange={(e) => setSpec(idx, 'name', e.target.value)} /></div>
                  <div className="col"><input className="form-control form-control-sm" placeholder="Giá trị" value={s.value} onChange={(e) => setSpec(idx, 'value', e.target.value)} /></div>
                  <div className="col-auto"><button type="button" className="btn btn-sm btn-light text-danger" onClick={() => setForm({ ...form, specifications: form.specifications.filter((_, i) => i !== idx) })}><FiTrash2 /></button></div>
                </div>
              ))}
            </div>
          </div>

          <div className="card ps-card">
            <div className="card-header bg-white fw-semibold">Hình ảnh sản phẩm ({form.imageUrls.length}/10)</div>
            <div className="card-body">
              <div className="d-flex gap-2 mb-3 flex-wrap">
                <div className="input-group flex-grow-1" style={{ minWidth: 260 }}>
                  <input className="form-control" placeholder="Dán URL hình ảnh..." value={newUrl} onChange={(e) => setNewUrl(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addImageUrl(newUrl); setNewUrl(''); } }} />
                  <button type="button" className="btn btn-outline-primary" onClick={() => { addImageUrl(newUrl); setNewUrl(''); }}>Thêm URL</button>
                </div>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="d-none" onChange={onUpload} />
                <button type="button" className="btn btn-primary" disabled={uploading} onClick={() => fileRef.current?.click()}>
                  {uploading ? <span className="spinner-border spinner-border-sm me-2" /> : <FiUpload className="me-1" />}Tải ảnh lên
                </button>
              </div>
              {form.imageUrls.length === 0 ? <p className="text-secondary small mb-0">Chưa có hình ảnh. Ảnh đầu tiên sẽ được dùng làm ảnh đại diện nếu không chọn.</p> : (
                <div className="row g-2">
                  {form.imageUrls.map((url, idx) => (
                    <div className="col-6 col-md-4 col-lg-3" key={url}>
                      <div className={`ps-image-item ${form.thumbnailUrl === url ? 'active' : ''}`}>
                        <ProductImage src={url} alt="" />
                        <div className="ps-image-actions">
                          <button type="button" className="btn btn-sm btn-light" title="Dời lên" onClick={() => moveImage(idx, -1)}><FiArrowUp /></button>
                          <button type="button" className="btn btn-sm btn-light" title="Dời xuống" onClick={() => moveImage(idx, 1)}><FiArrowDown /></button>
                          <button type="button" className="btn btn-sm btn-light text-danger" title="Xóa" onClick={() => removeImage(url)}><FiTrash2 /></button>
                        </div>
                        <button type="button" className="btn btn-sm w-100 mt-1 btn-outline-primary" onClick={() => setForm({ ...form, thumbnailUrl: url })}>
                          {form.thumbnailUrl === url ? 'Ảnh đại diện' : 'Đặt làm ảnh đại diện'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-xl-4">
          <div className="card ps-card mb-3">
            <div className="card-header bg-white fw-semibold">Giá & tồn kho</div>
            <div className="card-body">
              <FormField label="Giá gốc (VNĐ)" required error={errors.price}><input type="number" min="0" className={inputCls('price')} value={form.price} onChange={set('price')} /></FormField>
              <FormField label="Giá khuyến mãi (VNĐ)" error={errors.salePrice} hint="Để trống nếu không khuyến mãi"><input type="number" min="0" className={inputCls('salePrice')} value={form.salePrice} onChange={set('salePrice')} /></FormField>
              {discount > 0 && <div className="alert alert-success py-2 small">Giảm {discount}% – Giá bán: <b>{formatVnd(form.salePrice)}</b></div>}
              <FormField label="Số lượng tồn kho" required error={errors.stockQuantity}><input type="number" min="0" className={inputCls('stockQuantity')} value={form.stockQuantity} onChange={set('stockQuantity')} /></FormField>
            </div>
          </div>
          <div className="card ps-card">
            <div className="card-header bg-white fw-semibold">Hiển thị</div>
            <div className="card-body">
              <div className="form-check form-switch mb-2">
                <input className="form-check-input" type="checkbox" id="p-active" checked={form.active} onChange={set('active')} />
                <label className="form-check-label" htmlFor="p-active">Đang kinh doanh (hiển thị trên cửa hàng)</label>
              </div>
              <div className="form-check form-switch">
                <input className="form-check-input" type="checkbox" id="p-featured" checked={form.featured} onChange={set('featured')} />
                <label className="form-check-label" htmlFor="p-featured">Sản phẩm nổi bật</label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
