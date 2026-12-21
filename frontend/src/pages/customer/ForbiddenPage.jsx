import { Link } from 'react-router-dom';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function ForbiddenPage() {
  useDocumentTitle('Không có quyền truy cập');
  return (
    <div className="container py-5 text-center">
      <div className="ps-404">403</div>
      <h4 className="fw-bold">Bạn không có quyền truy cập trang này</h4>
      <p className="text-secondary">Khu vực quản trị chỉ dành cho tài khoản quản trị viên.</p>
      <Link to="/" className="btn btn-primary">Về trang chủ</Link>
    </div>
  );
}
