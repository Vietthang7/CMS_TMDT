'use client';

import { useState, useEffect } from 'react';
import axiosClient from '@/lib/axiosClient';
import CreateOrderModal from '@/components/admin/modals/CreateOrderModal';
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

  /* ===== FETCH DATA ===== */

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response: any = await axiosClient.get(`/orders?page=${currentPage}&limit=${pageSize}`);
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
  }, [currentPage, pageSize]);

  /* ===== FILTER (Client side for now, could be server side later) ===== */

  const filtered = filter === 'all' 
    ? orders 
    : orders.filter(o => o.status === filter);

  const handleFilterChange = (s: string) => {
    setFilter(s);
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

      <div className="flex gap-3 mb-6 flex-wrap">

        {['all','pending','confirmed','shipped','delivered','cancelled'].map(s => (

          <button
            key={s}
            onClick={() => handleFilterChange(s)}
            className={`px-6 py-2 rounded-full text-sm font-medium ${
              filter === s
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 hover:bg-gray-300'
            }`}
          >

            {s === 'all' && 'Tất cả'}
            {s === 'pending' && 'Chờ duyệt'}
            {s === 'confirmed' && 'Đã xác nhận'}
            {s === 'shipped' && 'Đang giao'}
            {s === 'delivered' && 'Đã giao'}
            {s === 'cancelled' && 'Đã huỷ'}

          </button>

        ))}

      </div>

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
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-4 text-center text-gray-500">Không có đơn hàng nào</td>
              </tr>
            ) : filtered.map(o => (

              <tr key={o.id} className="border-t hover:bg-gray-50">

                <td className="p-4 font-mono text-blue-700 font-semibold">{o.orderCode || o.id.split('-')[0]}</td>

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

                  {filter === 'cancelled' ? (

                    <span className="text-red-500 text-sm">
                      Đơn đã huỷ
                    </span>

                  ) : (

                    <>
                      {o.status === 'pending' && (

                        <>
                          <button
                            onClick={() => confirmOrder(o.id)}
                            className="bg-green-600 text-white px-4 py-2 rounded-xl text-sm mr-2 hover:bg-green-700"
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

                      {o.status !== 'pending' && (
                        <span className="text-gray-400 text-sm">
                          Đã xử lý
                        </span>
                      )}
                    </>

                  )}

                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

      {/* ===== PAGINATION ===== */}

      <div className="flex items-center justify-between flex-wrap gap-3 mt-6">

        <div className="text-sm text-gray-500">
          Trang <strong>{currentPage}</strong> / <strong>{totalPages || 1}</strong>
          · Tổng <strong>{totalItems}</strong> đơn
        </div>

        <div className="flex gap-2">

          <button
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1}
            className="px-3 py-1 rounded-lg border text-sm disabled:opacity-40"
          >
            ««
          </button>

          <button
            onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="px-3 py-1 rounded-lg border text-sm disabled:opacity-40"
          >
            ‹
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (

            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`px-3 py-1 rounded-lg border text-sm ${
                currentPage === page
                  ? 'bg-blue-600 text-white border-blue-600'
                  : ''
              }`}
            >
              {page}
            </button>

          ))}

          <button
            onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages || totalPages === 0}
            className="px-3 py-1 rounded-lg border text-sm disabled:opacity-40"
          >
            ›
          </button>

          <button
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages || totalPages === 0}
            className="px-3 py-1 rounded-lg border text-sm disabled:opacity-40"
          >
            »»
          </button>

        </div>

        <div className="flex items-center gap-2 text-sm">

          <label className="text-gray-500">
            Bản ghi/trang:
          </label>

          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="border rounded-lg px-3 py-1"
          >

            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={40}>40</option>
            <option value={50}>50</option>

          </select>

        </div>

      </div>

      {showCreateModal && (
        <CreateOrderModal 
          onClose={() => setShowCreateModal(false)} 
          onSave={() => fetchOrders()} 
        />
      )}

    </div>

  );

}
