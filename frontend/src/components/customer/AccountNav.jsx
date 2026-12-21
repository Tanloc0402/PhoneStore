import { NavLink } from 'react-router-dom';
import { FiUser, FiPackage, FiMapPin } from 'react-icons/fi';
import useAuth from '../../hooks/useAuth';

/** Menu ben trai cua cac trang tai khoan khach hang. */
export default function AccountNav() {
  const { user } = useAuth();
  return (
    <div className="card ps-card">
      <div className="card-body d-flex align-items-center gap-2 border-bottom">
        <span className="ps-avatar ps-avatar-lg">{user?.fullName?.charAt(0)}</span>
        <div className="min-w-0">
          <div className="fw-semibold text-truncate">{user?.fullName}</div>
          <small className="text-secondary text-truncate d-block">{user?.email}</small>
        </div>
      </div>
      <div className="list-group list-group-flush ps-account-nav">
        <NavLink to="/account/profile" className="list-group-item list-group-item-action"><FiUser className="me-2" />Thông tin cá nhân</NavLink>
        <NavLink to="/account/orders" className="list-group-item list-group-item-action"><FiPackage className="me-2" />Đơn hàng của tôi</NavLink>
        <NavLink to="/account/addresses" className="list-group-item list-group-item-action"><FiMapPin className="me-2" />Sổ địa chỉ</NavLink>
      </div>
    </div>
  );
}
