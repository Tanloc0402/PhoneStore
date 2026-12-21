/** Cac ham dinh dang dung chung (tien VND, ngay gio, nhan trang thai). */

const vndFormatter = new Intl.NumberFormat('vi-VN');

export function formatVnd(value) {
  if (value === null || value === undefined || value === '') return '';
  return `${vndFormatter.format(Math.round(Number(value)))}₫`;
}

export function formatNumber(value) {
  return vndFormatter.format(Number(value || 0));
}

export function formatDateTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('vi-VN', { hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function formatDate(value) {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('vi-VN');
}

/** Chuyen "2026-01-01T00:00:00" -> gia tri cho input datetime-local ("2026-01-01T00:00") */
export function toDateTimeLocal(value) {
  if (!value) return '';
  return String(value).slice(0, 16);
}

export const ORDER_STATUS = {
  PENDING: { label: 'Chờ xác nhận', color: 'warning' },
  CONFIRMED: { label: 'Đã xác nhận', color: 'info' },
  SHIPPING: { label: 'Đang giao', color: 'primary' },
  COMPLETED: { label: 'Hoàn thành', color: 'success' },
  CANCELLED: { label: 'Đã hủy', color: 'danger' },
};

export const PAYMENT_STATUS = {
  UNPAID: { label: 'Chưa thanh toán', color: 'secondary' },
  PAID: { label: 'Đã thanh toán', color: 'success' },
  CANCELLED: { label: 'Đã hủy', color: 'danger' },
};

export const COUPON_STATE = {
  ACTIVE: { label: 'Đang áp dụng', color: 'success' },
  INACTIVE: { label: 'Ngừng hoạt động', color: 'secondary' },
  UPCOMING: { label: 'Sắp diễn ra', color: 'info' },
  EXPIRED: { label: 'Hết hạn', color: 'danger' },
  USED_UP: { label: 'Hết lượt', color: 'warning' },
};

/** Lay thong bao loi than thien tu response loi cua Backend. */
export function getErrorMessage(error, fallback = 'Đã xảy ra lỗi, vui lòng thử lại') {
  if (!error) return fallback;
  if (!error.response) return 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra Backend đã chạy chưa.';
  return error.response.data?.message || fallback;
}

/** Loi tung truong (validation) tu Backend: { fieldName: message } */
export function getFieldErrors(error) {
  return error?.response?.data?.fieldErrors || {};
}
