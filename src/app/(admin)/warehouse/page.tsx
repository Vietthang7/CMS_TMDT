'use client';
import { useState, useEffect } from 'react';
import axiosClient from '@/lib/axiosClient';
import './warehouse.css';

export default function WarehousePage() {

const [orders, setOrders] = useState<any[]>([]);
const [loading, setLoading] = useState(true);

const [shippingCode, setShippingCode] = useState<{ [key: string]: string }>(() => {
if (typeof window !== 'undefined') {
  const saved = localStorage.getItem('warehouse_shippingCode');
  return saved ? JSON.parse(saved) : {};
}
return {};
});

const [workerId, setWorkerId] = useState<{ [key: string]: string }>(() => {
if (typeof window !== 'undefined') {
  const saved = localStorage.getItem('warehouse_workerId');
  return saved ? JSON.parse(saved) : {};
}
return {};
});

/* ===== TRẠNG THÁI ĐÃ GIAO ===== */

const [delivered, setDelivered] = useState<{ [key: string]: boolean }>(() => {
if (typeof window !== 'undefined') {
  const saved = localStorage.getItem('warehouse_delivered');
  return saved ? JSON.parse(saved) : {};
}
return {};
});

/* ===== PAGINATION ===== */

const [currentPage, setCurrentPage] = useState(1);
const [pageSize, setPageSize] = useState(10);
const [totalPages, setTotalPages] = useState(1);
const [totalItems, setTotalItems] = useState(0);

const fetchOrders = async () => {
  setLoading(true);
  try {
    const response: any = await axiosClient.get(`/orders?page=${currentPage}&limit=${pageSize}`);
    // Here we have to filter locally if the backend doesn't support status filter
    // Note: This might not get all confirmed orders if they are on a different page.
    // In a real app, backend should support ?status=confirmed
    const allOrders = response.data || [];
    setOrders(allOrders.filter((o: any) => o.status === 'confirmed'));
    
    if (response.meta) {
      setTotalPages(response.meta.totalPages);
      setTotalItems(response.meta.totalItems);
    }
  } catch (error) {
    console.error('Error fetching warehouse orders:', error);
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
  fetchOrders();
}, [currentPage, pageSize]);

/* ===== SAVE LOCAL STORAGE ===== */

useEffect(() => {
localStorage.setItem('warehouse_shippingCode', JSON.stringify(shippingCode));
}, [shippingCode]);

useEffect(() => {
localStorage.setItem('warehouse_workerId', JSON.stringify(workerId));
}, [workerId]);

useEffect(() => {
localStorage.setItem('warehouse_delivered', JSON.stringify(delivered));
}, [delivered]);

useEffect(() => {
localStorage.setItem('warehouse_currentPage', String(currentPage));
}, [currentPage]);

useEffect(() => {
localStorage.setItem('warehouse_pageSize', String(pageSize));
}, [pageSize]);

/* ===== GIAO ĐƠN ===== */

const markDelivered = async (id: string) => {
  try {
    await axiosClient.patch(`/orders/${id}/status`, { status: 'shipped' });
    setDelivered(prev => ({
      ...prev,
      [id]: true
    }));

    alert(
      `Đơn ${id} đã giao cho ĐVVC!\n` +
      `Mã vận đơn: ${shippingCode[id]}\n` +
      `Nhân viên: ${workerId[id] || 'Chưa nhập'}`
    );
    
    // Remove from UI
    setOrders(prev => prev.filter(o => o.id !== id));
  } catch (err) {
    console.error(err);
    alert('Không thể cập nhật trạng thái đơn hàng.');
  }
};

const isReady = (id: string) => !!shippingCode[id] && !!workerId[id];

/* ===== PAGINATION LOGIC ===== */

// No local slicing since it's server side paginated (though filtered locally)
const paginated = orders;

const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
const newSize = Number(e.target.value);
setPageSize(newSize);
setCurrentPage(1);
};

return (
  <div className="warehouse-page">

    <h1 className="page-title">
      Nhận phiếu xuất kho & Giao ĐVVC
    </h1>

    <div className="orders-grid">

      {paginated.map(o => (
        <div key={o.id} className="order-card">
          <div className="order-info">
            <div className="order-id">
              Đơn hàng: <span>{o.orderCode || o.id.split('-')[0]}</span>
            </div>
            <div className="order-customer">
              Khách: <strong>{o.user ? `${o.user.firstName} ${o.user.lastName}` : 'Khách vãng lai'}</strong> 
              &nbsp;–&nbsp; {o.totalAmount.toLocaleString('vi-VN')}đ
            </div>
          </div>

          <div className="order-actions">
            <input
              type="text"
              placeholder="Nhập mã vận đơn"
              value={shippingCode[o.id] || ''}
              onChange={e =>
                setShippingCode(prev => ({
                  ...prev,
                  [o.id]: e.target.value.trim()
                }))
              }
              className="input-field tracking"
            />

            <input
              type="text"
              placeholder="Nhân viên kho"
              value={workerId[o.id] || ''}
              onChange={e =>
                setWorkerId(prev => ({
                  ...prev,
                  [o.id]: e.target.value.trim()
                }))
              }
              className="input-field worker"
            />

            <button
              onClick={() => markDelivered(o.id)}
              disabled={!isReady(o.id) || delivered[o.id]}
              className="deliver-btn"
            >
              {delivered[o.id] ? 'Đã giao cho ĐVVC' : 'Giao cho ĐVVC'}
            </button>
          </div>
        </div>
      ))}

    </div>

    {orders.length === 0 && (
      <div className="empty-message">
        Hiện tại không có đơn hàng nào chờ giao.
      </div>
    )}

    {/* ===== PAGINATION ===== */}
    {orders.length > 0 && (
      <div className="pagination">
        <div className="pagination-info">
          Trang <strong>{currentPage}</strong> / <strong>{totalPages || 1}</strong>
          &nbsp;·&nbsp;
          Tổng <strong>{totalItems}</strong> đơn hàng trên toàn hệ thống
        </div>

        <div className="pagination-controls">
          <button
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1}
          >
            ««
          </button>
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            ‹
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={currentPage === page ? 'active' : ''}
            >
              {page}
            </button>
          ))}

          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages || totalPages === 0}
          >
            ›
          </button>
          <button
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages || totalPages === 0}
          >
            »»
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
            <option value={40}>40</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>
    )}

  </div>


);
}
