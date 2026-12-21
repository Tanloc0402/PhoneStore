import { ORDER_STATUS, formatDateTime } from '../../utils/format';

const STEPS = ['PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED'];

/** Thanh tien trinh trang thai don hang + lich su thay doi. */
export default function OrderTimeline({ order }) {
  const cancelled = order.orderStatus === 'CANCELLED';
  const currentIndex = STEPS.indexOf(order.orderStatus);
  return (
    <div>
      {cancelled ? (
        <div className="alert alert-danger py-2 mb-3">Đơn hàng đã bị hủy {order.cancelledAt && `lúc ${formatDateTime(order.cancelledAt)}`}</div>
      ) : (
        <div className="ps-steps mb-3">
          {STEPS.map((s, i) => (
            <div key={s} className={`ps-step ${i <= currentIndex ? 'done' : ''} ${i === currentIndex ? 'current' : ''}`}>
              <span className="ps-step-dot">{i + 1}</span>
              <small>{ORDER_STATUS[s].label}</small>
            </div>
          ))}
        </div>
      )}
      {order.histories?.length > 0 && (
        <ul className="ps-history list-unstyled small mb-0">
          {[...order.histories].reverse().map((h, idx) => (
            <li key={idx}>
              <b>{ORDER_STATUS[h.toStatus]?.label || h.toStatus}</b>
              <span className="text-secondary"> · {formatDateTime(h.changedAt)}{h.changedBy ? ` · ${h.changedBy}` : ''}</span>
              {h.note && <div className="text-secondary">{h.note}</div>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
