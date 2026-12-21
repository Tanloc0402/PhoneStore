import { useCallback, useEffect, useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiMapPin } from 'react-icons/fi';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import AddressFormModal from '../../components/customer/AddressFormModal';
import addressService from '../../services/addressService';
import useToast from '../../hooks/useToast';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { getErrorMessage } from '../../utils/format';

export default function AddressPage() {
  useDocumentTitle('Sổ địa chỉ');
  const toast = useToast();
  const [list, setList] = useState(null);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(() => {
    addressService.list().then(setList).catch((e) => toast.error(getErrorMessage(e)));
  }, [toast]);

  useEffect(load, [load]);

  const setDefault = async (a) => {
    try {
      await addressService.setDefault(a.id);
      toast.success('Đã đặt làm địa chỉ mặc định');
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const onDelete = async () => {
    try {
      await addressService.remove(deleting.id);
      toast.success('Đã xóa địa chỉ');
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
    setDeleting(null);
  };

  return (
    <div className="card ps-card">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">Sổ địa chỉ</h5>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => { setEditing(null); setShowForm(true); }}><FiPlus className="me-1" />Thêm địa chỉ</button>
        </div>
        {!list ? <Loading /> : list.length === 0 ? (
          <EmptyState icon={<FiMapPin />} title="Bạn chưa lưu địa chỉ nào" description="Thêm địa chỉ để đặt hàng nhanh hơn." />
        ) : (
          <div className="d-grid gap-2">
            {list.map((a) => (
              <div className={`ps-address-card ${a.isDefault ? 'default' : ''}`} key={a.id}>
                <div className="flex-grow-1">
                  <div><b>{a.recipientName}</b> · {a.phone} {a.isDefault && <span className="badge text-bg-primary ms-1">Mặc định</span>}</div>
                  <small className="text-secondary">{a.fullAddress}</small>
                </div>
                <div className="d-flex gap-1 flex-wrap justify-content-end">
                  {!a.isDefault && <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setDefault(a)}>Đặt mặc định</button>}
                  <button type="button" className="btn btn-sm btn-light" onClick={() => { setEditing(a); setShowForm(true); }} title="Sửa"><FiEdit2 /></button>
                  <button type="button" className="btn btn-sm btn-light text-danger" onClick={() => setDeleting(a)} title="Xóa"><FiTrash2 /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <AddressFormModal show={showForm} address={editing} onClose={() => setShowForm(false)} onSaved={load} />
      <ConfirmModal show={!!deleting} title="Xóa địa chỉ" message="Bạn có chắc muốn xóa địa chỉ này? Các đơn hàng cũ vẫn giữ nguyên thông tin giao hàng."
        confirmText="Xóa" onConfirm={onDelete} onClose={() => setDeleting(null)} />
    </div>
  );
}
