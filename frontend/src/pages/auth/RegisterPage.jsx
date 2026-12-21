import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import FormField from '../../components/common/FormField';
import { getErrorMessage, getFieldErrors } from '../../utils/format';
import { PASSWORD_HINT } from '../../utils/constants';

function validate(f) {
  const e = {};
  if (!f.fullName.trim()) e.fullName = 'Vui lòng nhập họ tên';
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Email không hợp lệ';
  if (!/^0\d{9,10}$/.test(f.phone.trim())) e.phone = 'Số điện thoại phải bắt đầu bằng 0 và có 10-11 chữ số';
  if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = PASSWORD_HINT;
  if (f.confirmPassword !== f.password) e.confirmPassword = 'Mật khẩu xác nhận không khớp';
  return e;
}

/** Dang ky cong khai: luon tao tai khoan CUSTOMER (Backend khong nhan role tu client). */
export default function RegisterPage() {
  useDocumentTitle('Đăng ký');
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setLoading(true);
    setServerError('');
    try {
      const { confirmPassword, ...payload } = form;
      await register({ ...payload, fullName: payload.fullName.trim(), email: payload.email.trim(), phone: payload.phone.trim() });
      toast.success('Đăng ký thành công! Chào mừng bạn đến với PHONEStore');
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setServerError(getErrorMessage(err, 'Đăng ký thất bại'));
    } finally {
      setLoading(false);
    }
  };

  const input = (k, type, placeholder, autoComplete) => (
    <input type={type} className={`form-control ${errors[k] ? 'is-invalid' : ''}`} placeholder={placeholder}
      value={form[k]} onChange={set(k)} autoComplete={autoComplete} />
  );

  return (
    <div className="ps-auth-page">
      <div className="card ps-auth-card" style={{ maxWidth: 520 }}>
        <div className="card-body p-4 p-md-5">
          <Link to="/" className="ps-logo justify-content-center mb-3 text-decoration-none"><span className="ps-logo-icon">P</span><span>PHONE<b>Store</b></span></Link>
          <h4 className="fw-bold text-center mb-1">Tạo tài khoản</h4>
          <p className="text-secondary text-center small mb-4">Đăng ký để mua sắm và theo dõi đơn hàng dễ dàng</p>
          {serverError && <div className="alert alert-danger py-2 small">{serverError}</div>}
          <form onSubmit={onSubmit} noValidate>
            <FormField label="Họ và tên" required error={errors.fullName}>{input('fullName', 'text', 'Nguyễn Văn A', 'name')}</FormField>
            <div className="row">
              <FormField className="col-md-6 mb-3" label="Email" required error={errors.email}>{input('email', 'email', 'email@example.com', 'email')}</FormField>
              <FormField className="col-md-6 mb-3" label="Số điện thoại" required error={errors.phone}>{input('phone', 'tel', '0901234567', 'tel')}</FormField>
            </div>
            <FormField label="Mật khẩu" required error={errors.password} hint={PASSWORD_HINT}>{input('password', 'password', 'Nhập mật khẩu', 'new-password')}</FormField>
            <FormField label="Xác nhận mật khẩu" required error={errors.confirmPassword}>{input('confirmPassword', 'password', 'Nhập lại mật khẩu', 'new-password')}</FormField>
            <button className="btn btn-primary w-100 py-2 fw-semibold" type="submit" disabled={loading}>
              {loading && <span className="spinner-border spinner-border-sm me-2" />}Đăng ký
            </button>
          </form>
          <p className="text-center small mt-4 mb-0">Đã có tài khoản? <Link to="/login" state={location.state}>Đăng nhập</Link></p>
        </div>
      </div>
    </div>
  );
}
