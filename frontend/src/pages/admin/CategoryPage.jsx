import SimpleCrudPage from '../../components/admin/SimpleCrudPage';
import adminService from '../../services/adminService';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const FIELDS = [
  { name: 'name', label: 'Tên danh mục', required: true, placeholder: 'VD: Điện thoại cao cấp' },
  { name: 'slug', label: 'Slug', hint: 'Để trống để tự sinh từ tên', placeholder: 'dien-thoai-cao-cap' },
  { name: 'description', label: 'Mô tả', type: 'textarea' },
];

export default function CategoryPage() {
  useDocumentTitle('Danh mục');
  return (
    <SimpleCrudPage
      title="Quản lý danh mục"
      subtitle="Phân loại sản phẩm theo phân khúc"
      entityName="danh mục"
      service={adminService.categories}
      fields={FIELDS}
    />
  );
}
