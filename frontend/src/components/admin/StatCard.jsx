export default function StatCard({ icon, label, value, color = 'primary', sub }) {
  return (
    <div className="card ps-stat-card h-100">
      <div className="card-body d-flex align-items-center gap-3">
        <span className={`ps-stat-icon bg-${color}-subtle text-${color}`}>{icon}</span>
        <div className="min-w-0">
          <div className="text-secondary small">{label}</div>
          <div className="fs-4 fw-bold text-truncate">{value}</div>
          {sub && <small className="text-secondary">{sub}</small>}
        </div>
      </div>
    </div>
  );
}
