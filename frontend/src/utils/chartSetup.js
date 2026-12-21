import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler);
ChartJS.defaults.font.family = "'Inter', 'Segoe UI', system-ui, sans-serif";
ChartJS.defaults.color = '#5b6474';

export const STATUS_COLORS = {
  PENDING: '#f59e0b',
  CONFIRMED: '#0ea5e9',
  SHIPPING: '#2563eb',
  COMPLETED: '#16a34a',
  CANCELLED: '#dc2626',
};

export const BRAND_COLORS = ['#1a56db', '#0ea5e9', '#16a34a', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b'];

/** Rut gon so tien tren truc bieu do: 12.500.000 -> 12,5tr */
export function shortMoney(v) {
  const n = Number(v);
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace('.', ',')} tỷ`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace('.', ',')}tr`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}k`;
  return String(n);
}
