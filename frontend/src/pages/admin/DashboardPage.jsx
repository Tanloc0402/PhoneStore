import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, Doughnut } from 'react-chartjs-2';
import { FiBox, FiUsers, FiShoppingBag, FiDollarSign, FiClock, FiTruck, FiCheckCircle, FiAlertTriangle } from 'react-icons/fi';
import StatCard from '../../components/admin/StatCard';
import PageHeader from '../../components/admin/PageHeader';
import Loading from '../../components/common/Loading';
import StatusBadge from '../../components/common/StatusBadge';
import ProductImage from '../../components/common/ProductImage';
import adminService from '../../services/adminService';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { STATUS_COLORS, shortMoney } from '../../utils/chartSetup';
import { ORDER_STATUS, formatDateTime, formatNumber, formatVnd, getErrorMessage } from '../../utils/format';

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const toast = useToast();
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState(null);

  useEffect(() => {
    adminService.dashboard(year).then(setData).catch((e) => toast.error(getErrorMessage(e)));
  }, [year, toast]);

  if (!data) return <Loading />;

  const revenueChart = {
    labels: data.monthlyRevenue.map((m) => `T${m.month}`),
    datasets: [{
      label: 'Doanh thu',
      data: data.monthlyRevenue.map((m) => Number(m.revenue)),
      backgroundColor: '#1a56db',
      borderRadius: 6,
      maxBarThickness: 32,
    }],
  };
  const statusKeys = Object.keys(data.orderStatusCounts);
  const statusChart = {
    labels: statusKeys.map((k) => ORDER_STATUS[k]?.label || k),
    datasets: [{
      data: statusKeys.map((k) => data.orderStatusCounts[k]),
      backgroundColor: statusKeys.map((k) => STATUS_COLORS[k]),
      borderWidth: 2,
    }],
  };

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Tổng quan hoạt động kinh doanh (doanh thu chỉ tính đơn đã hoàn thành và đã thanh toán)"
        actions={(
          <select className="form-select" value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Chọn năm">
            {data.availableYears.map((y) => <option key={y} value={y}>Năm {y}</option>)}
          </select>
        )}
      />

      <div className="row g-3 mb-3">
        <div className="col-sm-6 col-xl-3"><StatCard icon={<FiDollarSign />} label="Tổng doanh thu" value={formatVnd(data.totalRevenue)} color="success" /></div>
        <div className="col-sm-6 col-xl-3"><StatCard icon={<FiShoppingBag />} label="Tổng đơn hàng" value={formatNumber(data.totalOrders)} color="primary" /></div>
        <div className="col-sm-6 col-xl-3"><StatCard icon={<FiUsers />} label="Khách hàng" value={formatNumber(data.totalCustomers)} color="info" /></div>
        <div className="col-sm-6 col-xl-3"><StatCard icon={<FiBox />} label="Sản phẩm" value={formatNumber(data.totalProducts)} sub={`${data.activeProducts} đang kinh doanh`} color="secondary" /></div>
        <div className="col-sm-4"><StatCard icon={<FiClock />} label="Chờ xác nhận" value={data.pendingOrders} color="warning" /></div>
        <div className="col-sm-4"><StatCard icon={<FiTruck />} label="Đang giao" value={data.shippingOrders} color="primary" /></div>
        <div className="col-sm-4"><StatCard icon={<FiCheckCircle />} label="Hoàn thành" value={data.completedOrders} color="success" /></div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-xl-8">
          <div className="card ps-card h-100">
            <div className="card-header bg-white fw-semibold">Doanh thu theo tháng – năm {data.year}</div>
            <div className="card-body" style={{ height: 320 }}>
              <Bar data={revenueChart} options={{
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => formatVnd(c.raw) } } },
                scales: { y: { ticks: { callback: shortMoney }, beginAtZero: true } },
              }} />
            </div>
          </div>
        </div>
        <div className="col-xl-4">
          <div className="card ps-card h-100">
            <div className="card-header bg-white fw-semibold">Đơn hàng theo trạng thái</div>
            <div className="card-body d-flex align-items-center justify-content-center" style={{ height: 320 }}>
              {data.totalOrders === 0 ? <span className="text-secondary">Chưa có đơn hàng</span> : (
                <Doughnut data={statusChart} options={{ maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, cutout: '62%' }} />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-xl-7">
          <div className="card ps-card h-100">
            <div className="card-header bg-white d-flex justify-content-between">
              <span className="fw-semibold">Đơn hàng mới</span>
              <Link to="/admin/orders" className="small">Xem tất cả</Link>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small ps-table">
                <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th className="text-end">Tổng tiền</th><th>Trạng thái</th></tr></thead>
                <tbody>
                  {data.recentOrders.length === 0 && <tr><td colSpan={4} className="text-center text-secondary py-4">Chưa có đơn hàng</td></tr>}
                  {data.recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td><Link to={`/admin/orders/${o.id}`} className="fw-semibold">{o.orderCode}</Link><div className="text-secondary">{formatDateTime(o.placedAt)}</div></td>
                      <td>{o.customerName}</td>
                      <td className="text-end fw-semibold">{formatVnd(o.totalAmount)}</td>
                      <td><StatusBadge value={o.orderStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="col-xl-5">
          <div className="card ps-card mb-3">
            <div className="card-header bg-white fw-semibold">Sản phẩm bán chạy</div>
            <ul className="list-group list-group-flush small">
              {data.bestSellers.length === 0 && <li className="list-group-item text-secondary text-center py-3">Chưa có dữ liệu bán hàng</li>}
              {data.bestSellers.map((b, i) => (
                <li className="list-group-item d-flex align-items-center gap-2" key={b.productId ?? i}>
                  <span className="ps-rank">{i + 1}</span>
                  <div className="ps-cart-thumb ps-cart-thumb-sm"><ProductImage src={b.thumbnailUrl} alt={b.productName} /></div>
                  <div className="flex-grow-1 min-w-0"><div className="text-truncate fw-semibold">{b.productName}</div><span className="text-secondary">Đã bán {b.quantitySold}</span></div>
                  <span className="fw-semibold text-nowrap">{formatVnd(b.revenue)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card ps-card">
            <div className="card-header bg-white fw-semibold text-danger"><FiAlertTriangle className="me-1" />Sản phẩm sắp hết hàng</div>
            <ul className="list-group list-group-flush small">
              {data.lowStockProducts.length === 0 && <li className="list-group-item text-secondary text-center py-3">Không có sản phẩm tồn kho thấp</li>}
              {data.lowStockProducts.map((p) => (
                <li className="list-group-item d-flex justify-content-between align-items-center" key={p.id}>
                  <Link to={`/admin/products/${p.id}/edit`} className="text-truncate me-2">{p.name}</Link>
                  <span className={`badge ${p.stockQuantity === 0 ? 'text-bg-danger' : 'text-bg-warning'}`}>Còn {p.stockQuantity}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
