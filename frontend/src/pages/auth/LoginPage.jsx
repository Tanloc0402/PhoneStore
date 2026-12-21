import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { getErrorMessage } from '../../utils/format';

export default function LoginPage() {
  useDocumentTitle('Đăng nhập');
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) v.email = 'Email không hợp lệ';
    if (!form.password) v.password = 'Vui lòng nhập mật khẩu';
    setErrors(v);
    if (Object.keys(v).length) return;
    setLoading(true);
    setServerError('');
    try {
      const user = await login(form.email.trim(), form.password);
      toast.success(`Xin chào, ${user.fullName}!`);
      const from = location.state?.from;
      if (user.role === 'ADMIN') navigate(from?.startsWith('/admin') ? from : '/admin', { replace: true });
      else navigate(from && !from.startsWith('/admin') ? from : '/', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Đăng nhập thất bại'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ps-auth-page">
      <div className="card ps-auth-card">
        <div className="card-body p-4 p-md-5">
          <Link to="/" className="ps-logo justify-content-center mb-3 text-decoration-none"><span className="ps-logo-icon">P</span><span>PHONE<b>Store</b></span></Link>
          <h4 className="fw-bold text-center mb-1">Đăng nhập</h4>
          <p className="text-secondary text-center small mb-4">Chào mừng bạn quay lại PHONEStore</p>
          {serverError && <div className="alert alert-danger py-2 small">{serverError}</div>}
          <form onSubmit={onSubmit} noValidate>
            <div className="mb-3">
              <label className="form-label fw-medium">Email</label>
              <div className="input-group">
                <span className="input-group-text"><FiMail /></span>
                <input type="email" className={`form-control ${errors.email ? 'is-invalid' : ''}`} placeholder="email@example.com"
                  value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
              </div>
              {errors.email && <div className="invalid-feedback d-block">{errors.email}</div>}
            </div>
            <div className="mb-4">
              <label className="form-label fw-medium">Mật khẩu</label>
              <div className="input-group">
                <span className="input-group-text"><FiLock /></span>
                <input type={showPw ? 'text' : 'password'} className={`form-control ${errors.password ? 'is-invalid' : ''}`} placeholder="Nhập mật khẩu"
                  value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" />
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowPw(!showPw)} aria-label="Hiện/ẩn mật khẩu">
                  {showPw ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
              {errors.password && <div className="invalid-feedback d-block">{errors.password}</div>}
            </div>
            <button className="btn btn-primary w-100 py-2 fw-semibold" type="submit" disabled={loading}>
              {loading && <span className="spinner-border spinner-border-sm me-2" />}Đăng nhập
            </button>
          </form>
          <p className="text-center small mt-4 mb-0">Chưa có tài khoản? <Link to="/register" state={location.state}>Đăng ký ngay</Link></p>
        </div>
      </div>
    </div>
  );
}
