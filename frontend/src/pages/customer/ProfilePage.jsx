import { useState } from 'react';
import FormField from '../../components/common/FormField';
import authService from '../../services/authService';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { formatDate, getErrorMessage, getFieldErrors } from '../../utils/format';
import { PASSWORD_HINT } from '../../utils/constants';

/** Thong tin ca nhan + doi mat khau. Email va vai tro khong duoc sua. */
export default function ProfilePage() {
  useDocumentTitle('Thông tin cá nhân');
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState({ fullName: user.fullName, phone: user.phone || '', avatarUrl: user.avatarUrl || '' });
  const [pErrors, setPErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    const v = {};
    if (!profile.fullName.trim()) v.fullName = 'Vui lòng nhập họ tên';
    if (!/^0\d{9,10}$/.test(profile.phone.trim())) v.phone = 'Số điện thoại phải bắt đầu bằng 0 và có 10-11 chữ số';
    setPErrors(v);
    if (Object.keys(v).length) return;
    setSavingProfile(true);
    try {
      const updated = await authService.updateProfile({ ...profile, fullName: profile.fullName.trim(), phone: profile.phone.trim() });
      setUser(updated);
      toast.success('Đã cập nhật thông tin cá nhân');
    } catch (err) {
      setPErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    const v = {};
    if (!pw.currentPassword) v.currentPassword = 'Vui lòng nhập mật khẩu hiện tại';
    if (pw.newPassword.length < 8 || !/[A-Za-z]/.test(pw.newPassword) || !/\d/.test(pw.newPassword)) v.newPassword = PASSWORD_HINT;
    if (pw.confirm !== pw.newPassword) v.confirm = 'Mật khẩu xác nhận không khớp';
    setPwErrors(v);
    if (Object.keys(v).length) return;
    setSavingPw(true);
    try {
      await authService.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success('Đổi mật khẩu thành công');
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setPwErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <>
      <div className="card ps-card mb-3">
        <div className="card-body">
          <h5 className="fw-bold mb-3">Thông tin cá nhân</h5>
          <form onSubmit={saveProfile} noValidate>
            <div className="row">
              <FormField className="col-md-6 mb-3" label="Họ và tên" required error={pErrors.fullName}>
                <input className={`form-control ${pErrors.fullName ? 'is-invalid' : ''}`} value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
              </FormField>
              <FormField className="col-md-6 mb-3" label="Số điện thoại" required error={pErrors.phone}>
                <input className={`form-control ${pErrors.phone ? 'is-invalid' : ''}`} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </FormField>
              <FormField className="col-md-6 mb-3" label="Email" hint="Email dùng để đăng nhập, không thể thay đổi">
                <input className="form-control" value={user.email} disabled />
              </FormField>
              <FormField className="col-md-6 mb-3" label="Ngày tham gia">
                <input className="form-control" value={formatDate(user.createdAt)} disabled />
              </FormField>
              <FormField className="col-12 mb-3" label="Ảnh đại diện (URL)" error={pErrors.avatarUrl}>
                <input className="form-control" value={profile.avatarUrl} placeholder="https://..." onChange={(e) => setProfile({ ...profile, avatarUrl: e.target.value })} />
              </FormField>
            </div>
            <button className="btn btn-primary" type="submit" disabled={savingProfile}>
              {savingProfile && <span className="spinner-border spinner-border-sm me-2" />}Lưu thay đổi
            </button>
          </form>
        </div>
      </div>

      <div className="card ps-card">
        <div className="card-body">
          <h5 className="fw-bold mb-3">Đổi mật khẩu</h5>
          <form onSubmit={changePassword} noValidate style={{ maxWidth: 480 }}>
            <FormField label="Mật khẩu hiện tại" required error={pwErrors.currentPassword}>
              <input type="password" className={`form-control ${pwErrors.currentPassword ? 'is-invalid' : ''}`} value={pw.currentPassword}
                onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" />
            </FormField>
            <FormField label="Mật khẩu mới" required error={pwErrors.newPassword} hint={PASSWORD_HINT}>
              <input type="password" className={`form-control ${pwErrors.newPassword ? 'is-invalid' : ''}`} value={pw.newPassword}
                onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" />
            </FormField>
            <FormField label="Xác nhận mật khẩu mới" required error={pwErrors.confirm}>
              <input type="password" className={`form-control ${pwErrors.confirm ? 'is-invalid' : ''}`} value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" />
            </FormField>
            <button className="btn btn-outline-primary" type="submit" disabled={savingPw}>
              {savingPw && <span className="spinner-border spinner-border-sm me-2" />}Đổi mật khẩu
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
