import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StarRating from '../common/StarRating';
import Pagination from '../common/Pagination';
import Loading from '../common/Loading';
import reviewService from '../../services/reviewService';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import { formatDateTime, getErrorMessage } from '../../utils/format';

/** Danh gia san pham: thong ke sao, danh sach danh gia, form viet / sua danh gia. */
export default function ReviewSection({ productId, onChanged }) {
  const { isCustomer, isAuthenticated } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [page, setPage] = useState(0);
  const [eligibility, setEligibility] = useState(null);
  const [form, setForm] = useState({ rating: 5, comment: '' });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadReviews = useCallback(() => {
    reviewService.getProductReviews(productId, page, 5).then(setData).catch(() => setData(null));
  }, [productId, page]);

  const loadEligibility = useCallback(() => {
    if (!isCustomer) { setEligibility(null); return; }
    reviewService.eligibility(productId).then((e) => {
      setEligibility(e);
      if (e.myReview) setForm({ rating: e.myReview.rating, comment: e.myReview.comment || '' });
    }).catch(() => setEligibility(null));
  }, [productId, isCustomer]);

  useEffect(loadReviews, [loadReviews]);
  useEffect(loadEligibility, [loadEligibility]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (eligibility?.myReview) {
        await reviewService.update(eligibility.myReview.id, { rating: form.rating, comment: form.comment });
        toast.success('Đã cập nhật đánh giá');
      } else {
        await reviewService.create({ productId, rating: form.rating, comment: form.comment });
        toast.success('Cảm ơn bạn đã đánh giá sản phẩm!');
      }
      setEditing(false);
      loadReviews();
      loadEligibility();
      onChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!data) return <Loading />;
  const showForm = eligibility && (eligibility.canReview || (eligibility.myReview && editing));

  return (
    <div>
      <div className="row g-4 align-items-center mb-3">
        <div className="col-md-4 text-center">
          <div className="display-5 fw-bold text-primary">{data.averageRating.toFixed(1)}</div>
          <StarRating value={data.averageRating} size={20} />
          <div className="text-secondary small mt-1">{data.reviewCount} đánh giá</div>
        </div>
        <div className="col-md-8">
          {Object.entries(data.distribution).sort((a, b) => b[0] - a[0]).map(([star, count]) => {
            const percent = data.reviewCount ? Math.round((count / data.reviewCount) * 100) : 0;
            return (
              <div className="d-flex align-items-center gap-2 mb-1 small" key={star}>
                <span style={{ width: 40 }}>{star} ★</span>
                <div className="progress flex-grow-1" style={{ height: 8 }}>
                  <div className="progress-bar bg-warning" style={{ width: `${percent}%` }} />
                </div>
                <span className="text-secondary" style={{ width: 30 }}>{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {!isAuthenticated && (
        <div className="alert alert-light border small">
          <Link to="/login">Đăng nhập</Link> để đánh giá sản phẩm bạn đã mua.
        </div>
      )}
      {eligibility && !showForm && (
        <div className="alert alert-light border small d-flex justify-content-between align-items-center">
          <span>{eligibility.message}</span>
          {eligibility.myReview && (
            <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditing(true)}>Sửa đánh giá</button>
          )}
        </div>
      )}
      {showForm && (
        <form className="card card-body bg-light border-0 mb-3" onSubmit={onSubmit}>
          <div className="fw-semibold mb-2">{eligibility.myReview ? 'Sửa đánh giá của bạn' : 'Viết đánh giá của bạn'}</div>
          <StarRating value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
          <textarea
            className="form-control mt-2"
            rows={3}
            maxLength={1000}
            placeholder="Chia sẻ cảm nhận của bạn về sản phẩm..."
            value={form.comment}
            onChange={(e) => setForm({ ...form, comment: e.target.value })}
          />
          <div className="mt-2 d-flex gap-2">
            <button className="btn btn-primary btn-sm" type="submit" disabled={saving}>
              {saving && <span className="spinner-border spinner-border-sm me-1" />}Gửi đánh giá
            </button>
            {editing && <button className="btn btn-light btn-sm" type="button" onClick={() => setEditing(false)}>Hủy</button>}
          </div>
        </form>
      )}

      {data.reviews.content.length === 0 ? (
        <p className="text-secondary text-center py-3 mb-0">Chưa có đánh giá nào cho sản phẩm này.</p>
      ) : (
        <div className="list-group list-group-flush">
          {data.reviews.content.map((r) => (
            <div className="list-group-item px-0" key={r.id}>
              <div className="d-flex align-items-center gap-2">
                <span className="ps-avatar">{r.userName?.charAt(0)}</span>
                <div>
                  <div className="fw-semibold small">{r.userName} <span className="badge text-bg-success-subtle text-success ms-1">Đã mua hàng</span></div>
                  <StarRating value={r.rating} size={13} />
                </div>
                <small className="text-secondary ms-auto">{formatDateTime(r.createdAt)}</small>
              </div>
              {r.comment && <p className="mb-0 mt-2 small">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
      <Pagination page={data.reviews.page} totalPages={data.reviews.totalPages} onChange={setPage} />
    </div>
  );
}
