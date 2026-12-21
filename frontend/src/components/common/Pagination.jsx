/** Phan trang dung PageResponse cua Backend (page bat dau tu 0). */
export default function Pagination({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  const pages = [];
  const start = Math.max(0, page - 2);
  const end = Math.min(totalPages - 1, page + 2);
  for (let i = start; i <= end; i++) pages.push(i);

  const item = (p, label, disabled = false, active = false) => (
    <li key={`${label}-${p}`} className={`page-item ${disabled ? 'disabled' : ''} ${active ? 'active' : ''}`}>
      <button type="button" className="page-link" onClick={() => !disabled && onChange(p)}>{label}</button>
    </li>
  );

  return (
    <nav className="d-flex justify-content-center mt-4" aria-label="Phân trang">
      <ul className="pagination mb-0">
        {item(page - 1, '‹', page === 0)}
        {start > 0 && item(0, 1)}
        {start > 1 && <li className="page-item disabled"><span className="page-link">…</span></li>}
        {pages.map((p) => item(p, p + 1, false, p === page))}
        {end < totalPages - 2 && <li className="page-item disabled"><span className="page-link">…</span></li>}
        {end < totalPages - 1 && item(totalPages - 1, totalPages)}
        {item(page + 1, '›', page >= totalPages - 1)}
      </ul>
    </nav>
  );
}
