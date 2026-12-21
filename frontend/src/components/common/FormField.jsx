/** O nhap lieu co nhan va thong bao loi (dung cho cac form). */
export default function FormField({ label, error, required, hint, children, className = 'mb-3' }) {
  return (
    <div className={className}>
      {label && <label className="form-label fw-medium">{label}{required && <span className="text-danger"> *</span>}</label>}
      {children}
      {hint && !error && <div className="form-text">{hint}</div>}
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </div>
  );
}
