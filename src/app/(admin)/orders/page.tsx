'use client';

import { useState, useEffect } from 'react';
import axiosClient from '@/lib/axiosClient';
import CreateOrderModal from '@/components/admin/modals/CreateOrderModal';
import OrderDetailModal from '@/components/admin/modals/OrderDetailModal';
import './orders.css';

type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

interface Order {
  id: string;
  orderCode: string;
  userId: string;
  totalAmount: number;
  status: OrderStatus;
  shippingAddress: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    firstName: string;
    lastName: string;
  };
}

export default function OrdersPage() {

  /* ===== INIT STATE ===== */

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const [filter, setFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  /* ===== FETCH DATA ===== */

  const fetchOrders = async () => {
    setLoading(true);
    try {
      let url = `/orders?page=${currentPage}&limit=${pageSize}`;
      if (filter !== 'all') {
        url += `&status=${filter}`;
      }
      
      const response: any = await axiosClient.get(url);
      setOrders(response.data || []);
      if (response.meta) {
        setTotalPages(response.meta.totalPages);
        setTotalItems(response.meta.totalItems);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [currentPage, pageSize, filter]);

  /* ===== FILTER ===== */

  const handleFilterChange = (s: string) => {
    setFilter(s);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setCurrentPage(1);
  };

  /* ===== ACTIONS ===== */

  const updateOrderStatus = async (id: string, status: OrderStatus) => {
    try {
      await axiosClient.patch(`/orders/${id}/status`, { status });
      // Update local state instead of refetching everything
      setOrders(prev =>
        prev.map(o =>
          o.id === id
            ? { ...o, status }
            : o
        )
      );
    } catch (error) {
      console.error(`Error updating order status to ${status}:`, error);
      alert('Không thể cập nhật trạng thái đơn hàng.');
    }
  };

  const confirmOrder = (id: string) => {
    updateOrderStatus(id, 'confirmed');
  };

  const cancelOrder = (id: string) => {
    if(window.confirm('Bạn có chắc chắn muốn huỷ đơn hàng này?')) {
      updateOrderStatus(id, 'cancelled');
    }
  };

  return (

    <div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 className="text-3xl font-bold m-0">
          Quản lý Đơn hàng
        </h1>
        <button 
          onClick={() => setShowCreateModal(true)}
          style={{ background: '#2563eb', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
        >
          + Tạo đơn hàng
        </button>
      </div>

      {/* ===== FILTER ===== */}

      {(() => {
        const tabs: { key: string; label: string; icon: string; active: string; inactive: string }[] = [
          { key: 'all',       label: 'Tất cả',      icon: '☰',  active: '#2563eb', inactive: '#64748b' },
          { key: 'pending',   label: 'Chờ duyệt',   icon: '⏳', active: '#d97706', inactive: '#64748b' },
          { key: 'confirmed', label: 'Đã xác nhận', icon: '✔',  active: '#059669', inactive: '#64748b' },
          { key: 'shipped',   label: 'Đang giao',   icon: '🚚', active: '#2563eb', inactive: '#64748b' },
          { key: 'delivered', label: 'Đã giao',     icon: '✅', active: '#10b981', inactive: '#64748b' },
          { key: 'cancelled', label: 'Đã huỷ',      icon: '✕',  active: '#dc2626', inactive: '#64748b' },
        ];
        return (
          <div style={{
            display: 'inline-flex', background: '#f1f5f9', borderRadius: '14px',
            padding: '5px', gap: '2px', marginBottom: '24px', flexWrap: 'wrap',
          }}>
            {tabs.map(t => {
              const isActive = filter === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => handleFilterChange(t.key)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: '6px',
                    padding: '7px 16px', borderRadius: '10px', border: 'none',
                    fontSize: '13px', fontWeight: isActive ? 600 : 500,
                    cursor: 'pointer', transition: 'all 0.15s',
                    background: isActive ? '#fff' : 'transparent',
                    color: isActive ? t.active : t.inactive,
                    boxShadow: isActive ? '0 1px 4px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  <span style={{ fontSize: '13px' }}>{t.icon}</span>
                  {t.label}
                </button>
              );
            })}
          </div>
        );
      })()}

      {/* ===== TABLE ===== */}

      <div className="bg-white rounded-2xl shadow overflow-hidden">

        <table className="w-full">

          <thead className="bg-gray-100">

            <tr>
              <th className="p-4 text-left">Mã đơn</th>
              <th className="p-4 text-left">User</th>
              <th className="p-4 text-left">Tổng tiền</th>
              <th className="p-4 text-left">Trạng thái</th>
              <th className="p-4 text-center">Thao tác</th>
            </tr>

          </thead>

          <tbody>

            {loading ? (
              <tr>
                <td colSpan={5} className="p-4 text-center text-gray-500">Đang tải dữ liệu...</td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-4 text-center text-gray-500">Không có đơn hàng nào</td>
              </tr>
            ) : orders.map(o => (

              <tr key={o.id} className="border-t hover:bg-gray-50">

                <td className="p-4 font-mono text-blue-700 font-semibold">
                  <button
                    onClick={() => setSelectedOrderId(o.id)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#2563eb', fontWeight: 600, fontFamily: 'monospace', fontSize: '14px', padding: 0, textDecoration: 'underline', textUnderlineOffset: '2px' }}
                  >
                    {o.orderCode || o.id.split('-')[0]}
                  </button>
                </td>

                <td className="p-4 font-medium">
                  {o.user ? `${o.user.firstName} ${o.user.lastName}` : 'Khách vãng lai'}
                </td>

                <td className="p-4 font-medium">
                  {o.totalAmount.toLocaleString()}đ
                </td>

                <td className="p-4">

                  {filter === 'cancelled' && (
                    <span className="px-4 py-1 rounded-full text-xs font-semibold bg-red-500 text-white">
                      ❌ Đã huỷ
                    </span>
                  )}

                  {filter !== 'cancelled' && (

                    <>
                      {o.status === 'pending' && (
                        <span className="px-4 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-700">
                          ⏳ Chờ duyệt
                        </span>
                      )}

                      {o.status === 'confirmed' && (
                        <span className="px-4 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                          ✔ Đã xác nhận
                        </span>
                      )}

                      {o.status === 'shipped' && (
                        <span className="px-4 py-1 rounded-full text-xs font-semibold bg-blue-500 text-white shadow">
                          🚚 Đang giao
                        </span>
                      )}

                      {o.status === 'delivered' && (
                        <span className="px-4 py-1 rounded-full text-xs font-semibold bg-emerald-600 text-white shadow">
                          ✔ Đã giao
                        </span>
                      )}
                    </>

                  )}

                </td>

                <td className="p-4 text-center">

                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => setSelectedOrderId(o.id)}
                      style={{ background: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe', padding: '6px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Chi tiết
                    </button>

                    {o.status === 'pending' && filter !== 'cancelled' && (
                      <>
                        <button
                          onClick={() => confirmOrder(o.id)}
                          className="bg-green-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-green-700"
                        >
                          Xác nhận
                        </button>
                        <button
                          onClick={() => cancelOrder(o.id)}
                          className="bg-red-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-red-700"
                        >
                          Huỷ
                        </button>
                      </>
                    )}
                  </div>

                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

      {/* ===== PAGINATION ===== */}

      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: '12px', marginTop: '20px',
        background: '#fff', borderRadius: '12px', padding: '14px 20px',
        border: '1px solid #e2e8f0',
      }}>

        {/* Info */}
        <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
          Trang{' '}
          <span style={{ fontWeight: 600, color: '#1e293b' }}>{currentPage}</span>
          {' '}/ <span style={{ fontWeight: 600, color: '#1e293b' }}>{totalPages || 1}</span>
          <span style={{ margin: '0 8px', color: '#cbd5e1' }}>·</span>
          Tổng <span style={{ fontWeight: 600, color: '#1e293b' }}>{totalItems}</span> đơn
        </p>

        {/* Page buttons */}
        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          {([
            { label: '«', action: () => setCurrentPage(1), disabled: currentPage === 1 },
            { label: '‹', action: () => setCurrentPage(p => Math.max(p - 1, 1)), disabled: currentPage === 1 },
          ] as const).map((btn, i) => (
            <button key={i} onClick={btn.action} disabled={btn.disabled} style={{
              width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0',
              background: '#fff', fontSize: '13px', cursor: btn.disabled ? 'not-allowed' : 'pointer',
              opacity: btn.disabled ? 0.4 : 1, fontWeight: 600, color: '#64748b',
            }}>{btn.label}</button>
          ))}

          {Array.from({ length: totalPages || 1 }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              style={{
                width: '32px', height: '32px', borderRadius: '8px', border: '1px solid',
                fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                borderColor: currentPage === page ? '#2563eb' : '#e2e8f0',
                background: currentPage === page ? '#2563eb' : '#fff',
                color: currentPage === page ? '#fff' : '#374151',
              }}
            >{page}</button>
          ))}

          {([
            { label: '›', action: () => setCurrentPage(p => Math.min(p + 1, totalPages)), disabled: currentPage === totalPages || totalPages === 0 },
            { label: '»', action: () => setCurrentPage(totalPages), disabled: currentPage === totalPages || totalPages === 0 },
          ] as const).map((btn, i) => (
            <button key={i} onClick={btn.action} disabled={btn.disabled} style={{
              width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0',
              background: '#fff', fontSize: '13px', cursor: btn.disabled ? 'not-allowed' : 'pointer',
              opacity: btn.disabled ? 0.4 : 1, fontWeight: 600, color: '#64748b',
            }}>{btn.label}</button>
          ))}
        </div>

        {/* Page size */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '13px', color: '#64748b' }}>Hiển thị</span>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            style={{
              border: '1px solid #e2e8f0', borderRadius: '8px',
              padding: '5px 10px', fontSize: '13px', color: '#1e293b',
              background: '#f8fafc', cursor: 'pointer', outline: 'none',
            }}
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
          </select>
          <span style={{ fontSize: '13px', color: '#64748b' }}>đơn/trang</span>
        </div>

      </div>

      {showCreateModal && (
        <CreateOrderModal
          onClose={() => setShowCreateModal(false)}
          onSave={() => fetchOrders()}
        />
      )}

      {selectedOrderId && (
        <OrderDetailModal
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
          onStatusChange={() => fetchOrders()}
        />
      )}

    </div>

  );

}
