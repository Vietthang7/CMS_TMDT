'use client';
import { useState } from 'react';

interface Props {
  onClose: () => void;
  onSave: (staff: any) => void;
}

export default function AddStaffModal({ onClose, onSave }: Props) {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', role: 'warehouse_worker' });
 
  const handleSubmit = (e: any) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="modal-overlay">
      <form onSubmit={handleSubmit} className="modal-content">
        <h3 className="modal-title">Thêm nhân viên mới</h3>
        
        <div className="modal-form">
          <div style={{ display: 'flex', gap: '12px' }}>
            <input
              placeholder="Họ và Tên đệm"
              value={form.firstName}
              onChange={e => setForm({ ...form, firstName: e.target.value })}
              className="modal-input"
              style={{ flex: 1 }}
              required
            />
            <input
              placeholder="Tên"
              value={form.lastName}
              onChange={e => setForm({ ...form, lastName: e.target.value })}
              className="modal-input"
              style={{ flex: 1 }}
              required
            />
          </div>
          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
            className="modal-input"
            required
          />
          <input
            type="password"
            placeholder="Mật khẩu"
            value={form.password}
            onChange={(e) => setForm({...form, password: e.target.value})}
            className="modal-input"
            required
          />
          
          <select
            value={form.role}
            onChange={e => setForm({ ...form, role: e.target.value })}
            className="modal-input"
          >
            <option value="warehouse_worker">Nhân viên kho</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <div className="modal-actions">
          <button type="button" onClick={onClose} className="modal-btn modal-btn-cancel">Hủy</button>
          <button type="submit" className="modal-btn modal-btn-primary">Thêm ngay</button>
        </div>
      </form>
    </div>
  );
}