'use client';
import { useState, useEffect } from 'react';
import axiosClient from '@/lib/axiosClient';
import '@/app/(admin)/users/users.css';

interface OrderItem {
  id: string;
  quantity: number;
  unitPrice?: number;
  priceAtPurchase?: number;
  totalPrice?: number;
  product: {
    id: string;
    name: string;
    images?: string[];
    price: number;
  };
}

interface OrderDetail {
  id: string;
  orderCode: string;
  status: string;
  totalAmount: number;
  shippingAddress?: string | null;
  guestShippingAddress?: string | null;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
  } | null;
  guestName?: string | null;
  guestEmail?: string | null;
  guestPhone?: string | null;
  items: OrderItem[];
  couponCode?: string | null;
  discountAmount?: number;
  shippingFee?: number;
}

interface Props {
  orderId: string;
  onClose: () => void;
  onStatusChange?: () => void;
}

const STATUS_MAP: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  pending:   { label: 'Chờ duyệt',   color: '#d97706', bg: '#fef3c7', icon: '⏳' },
  confirmed: { label: 'Đã xác nhận', color: '#059669', bg: '#d1fae5', icon: '✔' },
  shipped:   { label: 'Đang giao',   color: '#2563eb', bg: '#dbeafe', icon: '🚚' },
  delivered: { label: 'Đã giao',     color: '#047857', bg: '#a7f3d0', icon: '✅' },
  cancelled: { label: 'Đã huỷ',     color: '#dc2626', bg: '#fee2e2', icon: '❌' },
};

export default function OrderDetailModal({ orderId, onClose, onStatusChange }: Props) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      try {
        const res: any = await axiosClient.get(`/orders/${orderId}`);
        setOrder(res.data ?? res);
      } catch (err) {
        console.error('Error fetching order detail:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [orderId]);

  const updateStatus = async (status: string) => {
    if (!order) return;
    setUpdating(true);
    try {
      await axiosClient.patch(`/orders/${orderId}/status`, { status });
      setOrder(prev => prev ? { ...prev, status } : prev);
      onStatusChange?.();
    } catch (err) {
      alert('Không thể cập nhật trạng thái đơn hàng.');
    } finally {
      setUpdating(false);
    }
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const statusInfo = order ? (STATUS_MAP[order.status] ?? { label: order.status, color: '#64748b', bg: '#f1f5f9', icon: '•' }) : null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'white', borderRadius: '20px', padding: '32px',
          width: '90%', maxWidth: '700px', maxHeight: '90vh',
          overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          animation: 'modalIn 0.25s ease',
        }}
      >

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 700, color: '#1e293b' }}>
              Chi tiết đơn hàng
            </h2>
            {order && (
              <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b', fontFamily: 'monospace' }}>
                #{order.orderCode || order.id}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#f1f5f9', border: 'none', borderRadius: '10px',
              width: '36px', height: '36px', fontSize: '18px', cursor: 'pointer',
              color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >✕</button>
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#94a3b8' }}>
            Đang tải...
          </div>
        )}

        {!loading && !order && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#ef4444' }}>
            Không tìm thấy thông tin đơn hàng.
          </div>
        )}

        {!loading && order && (
          <>
            {/* Status + Actions */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              flexWrap: 'wrap', gap: '12px',
              background: '#f8fafc', borderRadius: '14px', padding: '16px 20px',
              marginBottom: '20px', border: '1px solid #e2e8f0',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '18px' }}>{statusInfo!.icon}</span>
                <span style={{
                  padding: '5px 16px', borderRadius: '999px', fontWeight: 600, fontSize: '13px',
                  color: statusInfo!.color, background: statusInfo!.bg,
                }}>
                  {statusInfo!.label}
                </span>
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {order.status === 'pending' && (
                  <>
                    <button
                      disabled={updating}
                      onClick={() => updateStatus('confirmed')}
                      style={{ padding: '8px 18px', background: '#059669', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
                    >
                      Xác nhận
                    </button>
                    <button
                      disabled={updating}
                      onClick={() => { if (window.confirm('Huỷ đơn hàng này?')) updateStatus('cancelled'); }}
                      style={{ padding: '8px 18px', background: '#dc2626', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
                    >
                      Huỷ đơn
                    </button>
                  </>
                )}
                {order.status === 'confirmed' && (
                  <button
                    disabled={updating}
                    onClick={() => updateStatus('shipped')}
                    style={{ padding: '8px 18px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
                  >
                    Giao hàng
                  </button>
                )}
                {order.status === 'shipped' && (
                  <button
                    disabled={updating}
                    onClick={() => updateStatus('delivered')}
                    style={{ padding: '8px 18px', background: '#047857', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
                  >
                    Đã giao
                  </button>
                )}
              </div>
            </div>

            {/* Info grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>

              {/* Thông tin khách */}
              <div style={{ background: '#f8fafc', borderRadius: '14px', padding: '16px', border: '1px solid #e2e8f0' }}>
                <p style={{ margin: '0 0 10px', fontWeight: 700, color: '#1e293b', fontSize: '14px' }}>Khách hàng</p>
                <p style={{ margin: '0 0 6px', fontSize: '14px', color: '#334155' }}>
                  👤 {order.user
                    ? `${order.user.firstName} ${order.user.lastName}`
                    : order.guestName || 'Khách vãng lai'}
                </p>
                {(order.user?.email || order.guestEmail) && (
                  <p style={{ margin: '0 0 6px', fontSize: '13px', color: '#64748b' }}>
                    ✉ {order.user?.email || order.guestEmail}
                  </p>
                )}
                {(order.user?.phone || order.guestPhone) && (
                  <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                    📞 {order.user?.phone || order.guestPhone}
                  </p>
                )}
              </div>

              {/* Thông tin giao hàng */}
              <div style={{ background: '#f8fafc', borderRadius: '14px', padding: '16px', border: '1px solid #e2e8f0' }}>
                <p style={{ margin: '0 0 10px', fontWeight: 700, color: '#1e293b', fontSize: '14px' }}>Giao hàng</p>
                <p style={{ margin: '0 0 6px', fontSize: '13px', color: '#334155' }}>
                  📍 {order.shippingAddress || order.guestShippingAddress || '—'}
                </p>
                {order.notes && (
                  <p style={{ margin: '0 0 6px', fontSize: '13px', color: '#64748b' }}>
                    📝 {order.notes}
                  </p>
                )}
                <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>
                  🕐 {formatDate(order.createdAt)}
                </p>
              </div>

            </div>

            {/* Danh sách sản phẩm */}
            <div style={{ marginBottom: '20px' }}>
              <p style={{ margin: '0 0 12px', fontWeight: 700, color: '#1e293b', fontSize: '14px' }}>
                Sản phẩm ({order.items?.length ?? 0})
              </p>

              {(!order.items || order.items.length === 0) ? (
                <p style={{ color: '#94a3b8', fontSize: '14px', textAlign: 'center', padding: '20px' }}>
                  Không có sản phẩm
                </p>
              ) : (
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden' }}>
                  {order.items.map((item, idx) => {
                    const img = item.product?.images?.[0];
                    const unitPrice = Number(item.priceAtPurchase ?? item.unitPrice ?? item.product?.price ?? 0);
                    const total = Number(item.totalPrice ?? unitPrice * item.quantity);
                    return (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '14px',
                          padding: '14px 16px',
                          borderTop: idx === 0 ? 'none' : '1px solid #f1f5f9',
                          background: 'white',
                        }}
                      >
                        {img ? (
                          <img
                            src={img}
                            alt={item.product.name}
                            style={{ width: '54px', height: '54px', objectFit: 'cover', borderRadius: '10px', border: '1px solid #e2e8f0', flexShrink: 0 }}
                          />
                        ) : (
                          <div style={{ width: '54px', height: '54px', background: '#f1f5f9', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', flexShrink: 0 }}>
                            📦
                          </div>
                        )}

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ margin: '0 0 4px', fontWeight: 600, fontSize: '14px', color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {item.product?.name ?? 'Sản phẩm'}
                          </p>
                          <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                            {unitPrice.toLocaleString()}đ × {item.quantity}
                          </p>
                        </div>

                        <p style={{ margin: 0, fontWeight: 700, fontSize: '15px', color: '#1e293b', flexShrink: 0 }}>
                          {total.toLocaleString()}đ
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Tổng tiền */}
            <div style={{ background: '#eff6ff', borderRadius: '14px', padding: '16px 20px', border: '1px solid #bfdbfe' }}>
              {order.shippingFee !== undefined && order.shippingFee > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px', color: '#64748b' }}>
                  <span>Phí vận chuyển</span>
                  <span>{Number(order.shippingFee).toLocaleString()}đ</span>
                </div>
              )}
              {order.discountAmount !== undefined && order.discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px', color: '#059669' }}>
                  <span>Giảm giá {order.couponCode && `(${order.couponCode})`}</span>
                  <span>-{Number(order.discountAmount).toLocaleString()}đ</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: 700, color: '#1e293b', borderTop: '1px solid #bfdbfe', paddingTop: '12px', marginTop: '4px' }}>
                <span>Tổng thanh toán</span>
                <span style={{ color: '#2563eb' }}>{Number(order.totalAmount).toLocaleString()}đ</span>
              </div>
            </div>

          </>
        )}

      </div>
    </div>
  );
}
