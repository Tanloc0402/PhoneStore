export default function ActiveBadge({ active, on = 'Hoạt động', off = 'Ngừng hoạt động' }) {
  return <span className={`badge rounded-pill ${active ? 'text-bg-success' : 'text-bg-secondary'} ps-badge`}>{active ? on : off}</span>;
}
