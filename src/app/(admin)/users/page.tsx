'use client';

import { useState, useEffect } from 'react';
import axiosClient from '@/lib/axiosClient';
import LockUserModal from '@/components/admin/modals/LockUserModal';
import AddStaffModal from '@/components/admin/modals/AddStaffModal';
import "./users.css";

export default function UsersPage() {

  const [users, setUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);

  const [showLockModal, setShowLockModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response: any = await axiosClient.get(`/users?page=${currentPage}&limit=${pageSize}`);
      setUsers(response.data || []);
      if (response.meta) {
        setTotalPages(response.meta.totalPages);
        setTotalItems(response.meta.totalItems);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [currentPage, pageSize]);

  const toggleLock = async (id: string) => {
    try {
      await axiosClient.delete(`/users/${id}`); // Assumes soft delete or account lock
      fetchUsers();
      setShowLockModal(false);
      setSelectedUser(null);
    } catch (error) {
      console.error('Error locking user:', error);
      alert('Không thể khóa người dùng này.');
    }
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSize = Number(e.target.value);
    setPageSize(newSize);
    setCurrentPage(1);
  };

  // Render pagination numbers
  const renderPageNumbers = () => {

    const pages: JSX.Element[] = [];
    const maxVisible = 7;

    if (totalPages <= maxVisible) {

      for (let p = 1; p <= totalPages; p++) {
        pages.push(
          <button
            key={p}
            onClick={() => setCurrentPage(p)}
            className={currentPage === p ? 'active' : ''}
          >
            {p}
          </button>
        );
      }

    } else {

      let start = Math.max(1, currentPage - 3);
      let end = Math.min(totalPages, start + maxVisible - 1);

      if (start > 1) {
        pages.push(
          <button
            key={1}
            onClick={() => setCurrentPage(1)}
            className={currentPage === 1 ? 'active' : ''}
          >
            1
          </button>
        );

        pages.push(<span key="start">...</span>);
      }

      for (let p = start; p <= end; p++) {
        pages.push(
          <button
            key={p}
            onClick={() => setCurrentPage(p)}
            className={currentPage === p ? 'active' : ''}
          >
            {p}
          </button>
        );
      }

      if (end < totalPages) {
        pages.push(<span key="end">...</span>);

        pages.push(
          <button
            key={totalPages}
            onClick={() => setCurrentPage(totalPages)}
            className={currentPage === totalPages ? 'active' : ''}
          >
            {totalPages}
          </button>
        );
      }
    }

    return pages;
  };

  return (
    <div className="users-page">
      <div className="page-header">
        <h1 className="page-title">Quản lý Người dùng</h1>
        <div className="header-actions">
          <button
            onClick={() => setShowAddModal(true)}
            className="add-btn"
          >
            + Thêm nhân viên
          </button>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="users-table">
          <thead>
            <tr>
              <th>Họ tên</th>
              <th>Email</th>
              <th>Mật khẩu</th>
              <th>Vai trò</th>
              <th className="text-center">Trạng thái</th>
              <th className="text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="empty-state">Đang tải...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={6} className="empty-state">Không có người dùng nào</td></tr>
            ) : users.map(u => (
              <tr key={u.id}>
                <td>
                  <strong>{u.firstName} {u.lastName}</strong>
                </td>
                <td>{u.email}</td>
                <td>
                  <span className="password-cell">********</span>
                </td>
                <td>{u.role}</td>
                <td className="text-center">
                  <span
                    className={`status-badge ${
                      u.isActive
                        ? 'status-active'
                        : 'status-locked'
                    }`}
                  >
                    {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                  </span>
                </td>
                <td className="text-center">
                  <button
                    onClick={() => {
                      setSelectedUser(u);
                      setShowLockModal(true);
                    }}
                    className={`status-badge ${u.isActive ? 'status-locked' : 'status-active'}`}
                    style={{ border: 'none', cursor: 'pointer' }}
                  >
                    {u.isActive ? 'Khóa' : 'Mở khóa'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="pagination">
        <div className="pagination-info">
          Trang <strong>{currentPage}</strong> / <strong>{totalPages || 1}</strong>
          &nbsp;·&nbsp;
          Tổng <strong>{totalItems}</strong> người dùng
        </div>

        <div className="pagination-controls">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            ‹
          </button>
          {renderPageNumbers()}
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages || totalPages === 0}
          >
            ›
          </button>
        </div>

        <div className="pagination-size">
          <label>Bản ghi/trang:</label>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {showLockModal && selectedUser && (
        <LockUserModal
          user={selectedUser}
          onClose={() => {
            setShowLockModal(false);
            setSelectedUser(null);
          }}
          onConfirm={() => toggleLock(selectedUser.id)}
        />
      )}

      {showAddModal && (
        <AddStaffModal
          onClose={() => setShowAddModal(false)}
          onSave={async (newStaff) => {
            try {
              await axiosClient.post('/users', newStaff);
              setShowAddModal(false);
              fetchUsers();
            } catch (error) {
              console.error('Error adding staff:', error);
              alert('Thêm nhân viên thất bại.');
            }
          }}
        />
      )}
    </div>
  );
}
