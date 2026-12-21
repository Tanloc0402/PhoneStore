import { useEffect, useState } from 'react';
import { Bar, Line, Pie } from 'react-chartjs-2';
import PageHeader from '../../components/admin/PageHeader';
import Loading from '../../components/common/Loading';
import adminService from '../../services/adminService';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { BRAND_COLORS, STATUS_COLORS, shortMoney } from '../../utils/chartSetup';
import { ORDER_STATUS, formatVnd, getErrorMessage } from '../../utils/format';

export default function StatisticsPage() {
  useDocumentTitle('Thống kê');
  const toast = useToast();
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState(null);

  useEffect(() => {
    adminService.dashboard(year).then(setData).catch((e) => toast.error(getErrorMessage(e)));
  }, [year, toast]);

  if (!data) return <Loading />;

  const yearRevenue = data.monthlyRevenue.reduce((s, m) => s + Number(m.revenue), 0);
  const yearOrders = data.monthlyRevenue.reduce((s, m) => s + m.orderCount, 0);
  const statusKeys = Object.keys(data.orderStatusCounts);

  return (
    <>
      <PageHeader
        title="Thống kê"
        subtitle="Doanh thu tính trên đơn hàng COMPLETED và đã thanh toán COD"
        actions={(
          <select className="form-select" value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Chọn năm">
            {data.availableYears.map((y) => <option key={y} value={y}>Năm {y}</option>)}
          </select>
        )}
      />
      <div className="row g-3 mb-3">
        <div className="col-md-4"><div className="card ps-card"><div className="card-body"><small className="text-secondary">Doanh thu năm {year}</small><div className="fs-4 fw-bold text-success">{formatVnd(yearRevenue)}</div></div></div></div>
        <div className="col-md-4"><div className="card ps-card"><div className="card-body"><small className="text-secondary">Đơn hoàn thành năm {year}</small><div className="fs-4 fw-bold">{yearOrders}</div></div></div></div>
        <div className="col-md-4"><div className="card ps-card"><div className="card-body"><small className="text-secondary">Giá trị trung bình / đơn</small><div className="fs-4 fw-bold">{formatVnd(yearOrders ? yearRevenue / yearOrders : 0)}</div></div></div></div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-xl-8">
          <div className="card ps-card h-100">
            <div className="card-header bg-white fw-semibold">Doanh thu và số đơn theo tháng</div>
            <div className="card-body" style={{ height: 340 }}>
              <Line
                data={{
                  labels: data.monthlyRevenue.map((m) => `Tháng ${m.month}`),
                  datasets: [
                    { label: 'Doanh thu', data: data.monthlyRevenue.map((m) => Number(m.revenue)), borderColor: '#1a56db', backgroundColor: 'rgba(26,86,219,.12)', fill: true, tension: 0.35, yAxisID: 'y' },
                    { label: 'Số đơn', data: data.monthlyRevenue.map((m) => m.orderCount), borderColor: '#16a34a', backgroundColor: '#16a34a', tension: 0.35, yAxisID: 'y1' },
                  ],
                }}
                options={{
                  maintainAspectRatio: false,
                  interaction: { mode: 'index', intersect: false },
                  plugins: { tooltip: { callbacks: { label: (c) => (c.datasetIndex === 0 ? `Doanh thu: ${formatVnd(c.raw)}` : `Số đơn: ${c.raw}`) } } },
                  scales: {
                    y: { beginAtZero: true, ticks: { callback: shortMoney } },
                    y1: { beginAtZero: true, position: 'right', grid: { drawOnChartArea: false }, ticks: { precision: 0 } },
                  },
                }}
              />
            </div>
          </div>
        </div>
        <div className="col-xl-4">
          <div className="card ps-card h-100">
            <div className="card-header bg-white fw-semibold">Doanh thu theo thương hiệu ({year})</div>
            <div className="card-body d-flex align-items-center justify-content-center" style={{ height: 340 }}>
              {data.revenueByBrand.length === 0 ? <span className="text-secondary">Chưa có doanh thu</span> : (
                <Pie
                  data={{ labels: data.revenueByBrand.map((b) => b.brandName), datasets: [{ data: data.revenueByBrand.map((b) => Number(b.revenue)), backgroundColor: BRAND_COLORS }] }}
                  options={{ maintainAspectRatio: false, plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: (c) => `${c.label}: ${formatVnd(c.raw)}` } } } }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="card ps-card h-100">
            <div className="card-header bg-white fw-semibold">Số đơn theo trạng thái (toàn thời gian)</div>
            <div className="card-body" style={{ height: 280 }}>
              <Bar
                data={{ labels: statusKeys.map((k) => ORDER_STATUS[k]?.label), datasets: [{ data: statusKeys.map((k) => data.orderStatusCounts[k]), backgroundColor: statusKeys.map((k) => STATUS_COLORS[k]), borderRadius: 6 }] }}
                options={{ maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } }}
              />
            </div>
          </div>
        </div>
        <div className="col-lg-6">
          <div className="card ps-card h-100">
            <div className="card-header bg-white fw-semibold">Bảng doanh thu theo tháng</div>
            <div className="table-responsive" style={{ maxHeight: 280 }}>
              <table className="table table-sm table-striped mb-0 small">
                <thead className="sticky-top bg-white"><tr><th>Tháng</th><th className="text-center">Số đơn</th><th className="text-end">Doanh thu</th></tr></thead>
                <tbody>
                  {data.monthlyRevenue.map((m) => (
                    <tr key={m.month}><td>Tháng {m.month}/{year}</td><td className="text-center">{m.orderCount}</td><td className="text-end">{formatVnd(m.revenue)}</td></tr>
                  ))}
                </tbody>
                <tfoot><tr className="fw-bold"><td>Tổng</td><td className="text-center">{yearOrders}</td><td className="text-end">{formatVnd(yearRevenue)}</td></tr></tfoot>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
