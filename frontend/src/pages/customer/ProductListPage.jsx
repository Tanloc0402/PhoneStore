import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiFilter, FiX } from 'react-icons/fi';
import ProductCard from '../../components/customer/ProductCard';
import Pagination from '../../components/common/Pagination';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import productService from '../../services/productService';
import brandService from '../../services/brandService';
import categoryService from '../../services/categoryService';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { PRICE_RANGES, PRODUCT_SORTS } from '../../utils/constants';
import { formatVnd, getErrorMessage } from '../../utils/format';

/** Danh sach / tim kiem / loc san pham. Moi bo loc duoc luu tren URL de chia se va F5 khong mat. */
export default function ProductListPage() {
  useDocumentTitle('Điện thoại');
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [priceInput, setPriceInput] = useState({ min: params.get('minPrice') || '', max: params.get('maxPrice') || '' });

  const filters = {
    keyword: params.get('keyword') || '',
    brandId: params.get('brandId') || '',
    categoryId: params.get('categoryId') || '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    featured: params.get('featured') || '',
    onSale: params.get('onSale') || '',
    inStock: params.get('inStock') || '',
    sort: params.get('sort') || '',
    page: Number(params.get('page') || 0),
  };

  useEffect(() => {
    brandService.getActive().then(setBrands).catch(() => {});
    categoryService.getActive().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setPriceInput({ min: params.get('minPrice') || '', max: params.get('maxPrice') || '' });
    setData(null);
    setError('');
    productService.search({ ...filters, size: 12 })
      .then(setData)
      .catch((e) => setError(getErrorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined || v === false) next.delete(k);
      else next.set(k, v);
    });
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const applyPrice = (e) => {
    e.preventDefault();
    update({ minPrice: priceInput.min, maxPrice: priceInput.max });
  };

  const brandName = brands.find((b) => String(b.id) === filters.brandId)?.name;
  const categoryName = categories.find((c) => String(c.id) === filters.categoryId)?.name;
  const chips = [
    filters.keyword && ['keyword', `Từ khóa: "${filters.keyword}"`],
    brandName && ['brandId', `Thương hiệu: ${brandName}`],
    categoryName && ['categoryId', `Danh mục: ${categoryName}`],
    (filters.minPrice || filters.maxPrice) && ['price', `Giá: ${filters.minPrice ? formatVnd(filters.minPrice) : '0₫'} - ${filters.maxPrice ? formatVnd(filters.maxPrice) : '∞'}`],
    filters.featured && ['featured', 'Nổi bật'],
    filters.onSale && ['onSale', 'Đang khuyến mãi'],
    filters.inStock && ['inStock', 'Còn hàng'],
  ].filter(Boolean);

  const removeChip = (key) => (key === 'price' ? update({ minPrice: '', maxPrice: '' }) : update({ [key]: '' }));

  return (
    <div className="container py-4">
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb small">
          <li className="breadcrumb-item"><Link to="/">Trang chủ</Link></li>
          <li className="breadcrumb-item active">Điện thoại</li>
        </ol>
      </nav>
      <div className="row g-4">
        <aside className="col-lg-3">
          <div className="card ps-card ps-filter">
            <div className="card-body">
              <h6 className="fw-bold mb-3"><FiFilter className="me-1" />Bộ lọc</h6>

              <div className="ps-filter-group">
                <div className="ps-filter-title">Danh mục</div>
                <div className="form-check">
                  <input className="form-check-input" type="radio" id="cat-all" checked={!filters.categoryId} onChange={() => update({ categoryId: '' })} />
                  <label className="form-check-label" htmlFor="cat-all">Tất cả</label>
                </div>
                {categories.map((c) => (
                  <div className="form-check" key={c.id}>
                    <input className="form-check-input" type="radio" id={`cat-${c.id}`} checked={filters.categoryId === String(c.id)} onChange={() => update({ categoryId: c.id })} />
                    <label className="form-check-label" htmlFor={`cat-${c.id}`}>{c.name}</label>
                  </div>
                ))}
              </div>

              <div className="ps-filter-group">
                <div className="ps-filter-title">Thương hiệu</div>
                <div className="d-flex flex-wrap gap-2">
                  {brands.map((b) => (
                    <button type="button" key={b.id}
                      className={`btn btn-sm ${filters.brandId === String(b.id) ? 'btn-primary' : 'btn-outline-secondary'}`}
                      onClick={() => update({ brandId: filters.brandId === String(b.id) ? '' : b.id })}>
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ps-filter-group">
                <div className="ps-filter-title">Khoảng giá</div>
                {PRICE_RANGES.map((r) => {
                  const active = String(r.min) === filters.minPrice && String(r.max) === filters.maxPrice;
                  return (
                    <div className="form-check" key={r.label}>
                      <input className="form-check-input" type="radio" id={`price-${r.label}`} checked={active}
                        onChange={() => update({ minPrice: r.min, maxPrice: r.max })} />
                      <label className="form-check-label" htmlFor={`price-${r.label}`}>{r.label}</label>
                    </div>
                  );
                })}
                <form className="d-flex gap-1 mt-2" onSubmit={applyPrice}>
                  <input type="number" min="0" className="form-control form-control-sm" placeholder="Từ" value={priceInput.min}
                    onChange={(e) => setPriceInput({ ...priceInput, min: e.target.value })} />
                  <input type="number" min="0" className="form-control form-control-sm" placeholder="Đến" value={priceInput.max}
                    onChange={(e) => setPriceInput({ ...priceInput, max: e.target.value })} />
                  <button className="btn btn-sm btn-primary" type="submit">Lọc</button>
                </form>
              </div>

              <div className="ps-filter-group border-0 mb-0 pb-0">
                <div className="ps-filter-title">Khác</div>
                {[['onSale', 'Đang khuyến mãi'], ['featured', 'Sản phẩm nổi bật'], ['inStock', 'Chỉ hiện còn hàng']].map(([k, label]) => (
                  <div className="form-check" key={k}>
                    <input className="form-check-input" type="checkbox" id={`f-${k}`} checked={filters[k] === 'true'}
                      onChange={(e) => update({ [k]: e.target.checked ? 'true' : '' })} />
                    <label className="form-check-label" htmlFor={`f-${k}`}>{label}</label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>

        <section className="col-lg-9">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h5 className="fw-bold mb-0">{filters.keyword ? `Kết quả tìm kiếm "${filters.keyword}"` : categoryName || brandName || 'Tất cả điện thoại'}</h5>
              {data && <small className="text-secondary">{data.totalElements} sản phẩm</small>}
            </div>
            <div className="d-flex align-items-center gap-2">
              <small className="text-secondary text-nowrap">Sắp xếp:</small>
              <select className="form-select form-select-sm" value={filters.sort} onChange={(e) => update({ sort: e.target.value })}>
                {PRODUCT_SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="d-flex flex-wrap gap-2 mb-3">
              {chips.map(([key, label]) => (
                <span className="badge rounded-pill text-bg-light border ps-chip" key={key}>
                  {label}
                  <button type="button" className="btn btn-sm p-0 ms-1 border-0" onClick={() => removeChip(key)} aria-label="Bỏ lọc"><FiX /></button>
                </span>
              ))}
              <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setParams({})}>Xóa tất cả</button>
            </div>
          )}

          {error ? <div className="alert alert-danger">{error}</div> : !data ? <Loading /> : data.content.length === 0 ? (
            <EmptyState title="Không tìm thấy sản phẩm phù hợp" description="Hãy thử từ khóa khác hoặc bỏ bớt bộ lọc."
              action={<button type="button" className="btn btn-primary" onClick={() => setParams({})}>Xem tất cả sản phẩm</button>} />
          ) : (
            <>
              <div className="row g-3">
                {data.content.map((p) => <div className="col-6 col-md-4" key={p.id}><ProductCard product={p} /></div>)}
              </div>
              <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => { update({ page: p || '' }); window.scrollTo(0, 0); }} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
