import { Outlet } from 'react-router-dom';
import AccountNav from './AccountNav';

export default function AccountLayout() {
  return (
    <div className="container py-4">
      <div className="row g-4">
        <div className="col-lg-3"><AccountNav /></div>
        <div className="col-lg-9"><Outlet /></div>
      </div>
    </div>
  );
}
