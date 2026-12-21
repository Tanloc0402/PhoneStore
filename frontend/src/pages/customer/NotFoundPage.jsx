import { Link } from 'react-router-dom';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function NotFoundPage({ message = 'Trang bạn tìm kiếm không tồn tại hoặc đã bị di chuyển.' }) {
  useDocumentTitle('Không tìm thấy trang');
  return (
    <div className="container py-5 text-center">
      <div className="ps-404">404</div>
      <h4 className="fw-bold">Không tìm thấy trang</h4>
      <p className="text-secondary">{message}</p>
      <Link to="/" className="btn btn-primary me-2">Về trang chủ</Link>
      <Link to="/products" className="btn btn-outline-primary">Xem sản phẩm</Link>
    </div>
  );
}
