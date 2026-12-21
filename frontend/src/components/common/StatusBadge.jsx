import { ORDER_STATUS, PAYMENT_STATUS, COUPON_STATE } from '../../utils/format';

const MAPS = { order: ORDER_STATUS, payment: PAYMENT_STATUS, coupon: COUPON_STATE };

export default function StatusBadge({ type = 'order', value }) {
  const info = MAPS[type]?.[value] || { label: value, color: 'secondary' };
  return <span className={`badge rounded-pill text-bg-${info.color} ps-badge`}>{info.label}</span>;
}
