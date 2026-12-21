import { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import FormField from '../common/FormField';
import addressService from '../../services/addressService';
import useToast from '../../hooks/useToast';
import { getErrorMessage, getFieldErrors } from '../../utils/format';

const EMPTY = { recipientName: '', phone: '', province: '', district: '', ward: '', streetAddress: '', isDefault: false };

function validate(f) {
  const e = {};
  if (!f.recipientName.trim()) e.recipientName = 'Vui lòng nhập tên người nhận';
  if (!/^0\d{9,10}$/.test(f.phone.trim())) e.phone = 'Số điện thoại phải bắt đầu bằng 0 và có 10-11 chữ số';
  if (!f.province.trim()) e.province = 'Vui lòng nhập Tỉnh/Thành phố';
  if (!f.district.trim()) e.district = 'Vui lòng nhập Quận/Huyện';
  if (!f.ward.trim()) e.ward = 'Vui lòng nhập Phường/Xã';
  if (!f.streetAddress.trim()) e.streetAddress = 'Vui lòng nhập địa chỉ cụ thể';
  return e;
}

/** Form them / sua dia chi giao hang (dung o trang So dia chi va trang Thanh toan). */
export default function AddressFormModal({ show, address, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (show) {
      setForm(address ? { ...EMPTY, ...address, isDefault: address.isDefault } : EMPTY);
      setErrors({});
    }
  }, [show, address]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setSaving(true);
    try {
      const payload = { ...form };
      const saved = address?.id ? await addressService.update(address.id, payload) : await addressService.create(payload);
      toast.success(address?.id ? 'Đã cập nhật địa chỉ' : 'Đã thêm địa chỉ mới');
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const input = (k, placeholder) => (
    <input className={`form-control ${errors[k] ? 'is-invalid' : ''}`} value={form[k]} onChange={set(k)} placeholder={placeholder} />
  );

  return (
    <Modal
      show={show}
      title={address?.id ? 'Cập nhật địa chỉ' : 'Thêm địa chỉ giao hàng'}
      onClose={onClose}
      size="lg"
      footer={(
        <>
          <button type="button" className="btn btn-light" onClick={onClose}>Hủy</button>
          <button type="submit" form="address-form" className="btn btn-primary" disabled={saving}>
            {saving && <span className="spinner-border spinner-border-sm me-2" />}Lưu địa chỉ
          </button>
        </>
      )}
    >
      <form id="address-form" onSubmit={onSubmit} noValidate>
        <div className="row">
          <FormField className="col-md-6 mb-3" label="Tên người nhận" required error={errors.recipientName}>{input('recipientName', 'Nguyễn Văn A')}</FormField>
          <FormField className="col-md-6 mb-3" label="Số điện thoại" required error={errors.phone}>{input('phone', '0901234567')}</FormField>
          <FormField className="col-md-4 mb-3" label="Tỉnh / Thành phố" required error={errors.province}>{input('province', 'TP. Hồ Chí Minh')}</FormField>
          <FormField className="col-md-4 mb-3" label="Quận / Huyện" required error={errors.district}>{input('district', 'Quận 1')}</FormField>
          <FormField className="col-md-4 mb-3" label="Phường / Xã" required error={errors.ward}>{input('ward', 'Phường Bến Nghé')}</FormField>
          <FormField className="col-12 mb-3" label="Địa chỉ cụ thể" required error={errors.streetAddress}>{input('streetAddress', 'Số nhà, tên đường')}</FormField>
        </div>
        <div className="form-check">
          <input className="form-check-input" type="checkbox" id="addr-default" checked={!!form.isDefault} onChange={set('isDefault')} />
          <label className="form-check-label" htmlFor="addr-default">Đặt làm địa chỉ mặc định</label>
        </div>
      </form>
    </Modal>
  );
}
