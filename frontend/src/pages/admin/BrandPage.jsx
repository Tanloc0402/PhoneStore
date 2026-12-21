import SimpleCrudPage from '../../components/admin/SimpleCrudPage';
import adminService from '../../services/adminService';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const FIELDS = [
  { name: 'name', label: 'Tên thương hiệu', required: true, placeholder: 'VD: Apple' },
  { name: 'slug', label: 'Slug', hint: 'Để trống để tự sinh từ tên', placeholder: 'apple' },
  { name: 'logoUrl', label: 'URL logo', placeholder: 'https://...' },
  { name: 'description', label: 'Mô tả', type: 'textarea' },
];

export default function BrandPage() {
  useDocumentTitle('Thương hiệu');
  return (
    <SimpleCrudPage
      title="Quản lý thương hiệu"
      subtitle="Thương hiệu điện thoại kinh doanh tại cửa hàng"
      entityName="thương hiệu"
      service={adminService.brands}
      fields={FIELDS}
      extraHeaders={['Logo']}
      renderExtraCols={(b) => (
        <td>{b.logoUrl ? <img src={b.logoUrl} alt={b.name} style={{ height: 24 }} onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : '—'}</td>
      )}
    />
  );
}
