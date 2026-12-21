import Modal from './Modal';

export default function ConfirmModal({ show, title = 'Xác nhận', message, confirmText = 'Đồng ý', variant = 'danger', loading = false, onConfirm, onClose, children }) {
  return (
    <Modal
      show={show}
      title={title}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-light" onClick={onClose} disabled={loading}>Hủy bỏ</button>
          <button type="button" className={`btn btn-${variant}`} onClick={onConfirm} disabled={loading}>
            {loading && <span className="spinner-border spinner-border-sm me-2" />}
            {confirmText}
          </button>
        </>
      )}
    >
      {message && <p className="mb-0">{message}</p>}
      {children}
    </Modal>
  );
}
