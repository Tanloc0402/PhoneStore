export default function Loading({ fullPage = false, text = 'Đang tải...' }) {
  return (
    <div className={`d-flex flex-column align-items-center justify-content-center text-secondary ${fullPage ? 'ps-loading-full' : 'py-5'}`}>
      <div className="spinner-border text-primary mb-2" role="status" />
      <small>{text}</small>
    </div>
  );
}
