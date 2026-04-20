'use client';

interface Props {
  user: any;
  onClose: () => void;
  onConfirm: (id: number) => void;
}

export default function LockUserModal({ user, onClose, onConfirm }: Props) {
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h3 className="modal-title">
          {user.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
        </h3>
        <div className="modal-body">
          <p>
            Bạn có chắc muốn {user.isActive ? 'khóa' : 'mở khóa'} tài khoản của <strong>{user.firstName} {user.lastName}</strong> không?
          </p>
        </div>
        <div className="modal-actions">
          <button onClick={onClose} className="modal-btn modal-btn-cancel">Hủy</button>
          <button
            onClick={() => { onConfirm(user.id); onClose(); }}
            className={`modal-btn ${user.isActive ? 'modal-btn-danger' : 'modal-btn-primary'}`}
          >
            {user.isActive ? 'Xác nhận khóa' : 'Xác nhận mở khóa'}
          </button>
        </div>
      </div>
    </div>
  );
}