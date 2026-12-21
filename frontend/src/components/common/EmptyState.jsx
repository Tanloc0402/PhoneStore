import { FiInbox } from 'react-icons/fi';

export default function EmptyState({ icon, title = 'Không có dữ liệu', description, action }) {
  return (
    <div className="text-center py-5 text-secondary">
      <div className="display-5 mb-2 text-primary opacity-50">{icon || <FiInbox />}</div>
      <h6 className="fw-semibold text-dark">{title}</h6>
      {description && <p className="mb-3 small">{description}</p>}
      {action}
    </div>
  );
}
