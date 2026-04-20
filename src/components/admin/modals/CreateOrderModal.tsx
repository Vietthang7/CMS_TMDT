'use client';
import { useState, useEffect } from 'react';
import axiosClient from '@/lib/axiosClient';
import '@/app/(admin)/users/users.css';

interface Props {
  onClose: () => void;
  onSave: () => void;
}

export default function CreateOrderModal({ onClose, onSave }: Props) {
  const [products, setProducts] = useState<any[]>([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedItems, setSelectedItems] = useState<{ product: any, quantity: number }[]>([]);
  
  const [customerName, setCustomerName] = useState('Khách vãng lai');
  const [shippingAddress, setShippingAddress] = useState('Mua tại quầy');
  const [notes, setNotes] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Fetch products to select from
    const fetchProducts = async () => {
      try {
        const res: any = await axiosClient.get(`/products?limit=100${searchKeyword ? `&keyword=${searchKeyword}` : ''}`);
        setProducts(res.data || []);
      } catch (err) {
        console.error(err);
      }
    };
    
    // Simple debounce
    const timer = setTimeout(() => {
      fetchProducts();
    }, 500);
    return () => clearTimeout(timer);
  }, [searchKeyword]);

  const handleAddItem = (product: any) => {
    const existing = selectedItems.find(item => item.product.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) return alert('Vượt quá số lượng tồn kho');
      setSelectedItems(selectedItems.map(item => 
        item.product.id === product.id 
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      if (product.stock < 1) return alert('Sản phẩm đã hết hàng');
      setSelectedItems([...selectedItems, { product, quantity: 1 }]);
    }
  };

  const handleRemoveItem = (productId: string) => {
    setSelectedItems(selectedItems.filter(item => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity < 1) return;
    const item = selectedItems.find(i => i.product.id === productId);
    if (item && quantity > item.product.stock) return alert('Vượt quá số lượng tồn kho');
    
    setSelectedItems(selectedItems.map(item => 
      item.product.id === productId 
        ? { ...item, quantity }
        : item
    ));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) return alert('Vui lòng chọn ít nhất 1 sản phẩm');
    
    setIsSubmitting(true);
    try {
      const payload = {
        shippingAddress: `${customerName} - ${shippingAddress}`,
        notes,
        items: selectedItems.map(item => ({
          productId: item.product.id,
          quantity: item.quantity
        }))
      };
      
      await axiosClient.post('/orders', payload);
      alert('Tạo đơn hàng thành công!');
      onSave(); // Refresh data
      onClose();
    } catch (error: any) {
      console.error('Error creating order:', error);
      alert(error.response?.data?.message || 'Tạo đơn hàng thất bại');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalAmount = selectedItems.reduce((sum, item) => sum + (Number(item.product.price) * item.quantity), 0);

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '800px', width: '90%', maxHeight: '90vh', overflowY: 'auto' }}>
        <h3 className="modal-title">Tạo Đơn Hàng Tại Quầy</h3>
        
        <div className="modal-body" style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
          
          {/* Left side: Product selection */}
          <div style={{ flex: '1 1 300px' }}>
            <h4 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: 600 }}>Tìm sản phẩm</h4>
            <input 
              type="text" 
              className="modal-input" 
              placeholder="Nhập tên sản phẩm..." 
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              style={{ marginBottom: '12px' }}
            />
            
            <div style={{ maxHeight: '350px', overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '8px', background: '#f8fafc' }}>
              {products.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#64748b', padding: '20px 0' }}>Không tìm thấy sản phẩm</p>
              ) : (
                products.map(p => (
                  <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', marginBottom: '8px', background: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0' }}>
                    <div style={{ flex: 1, paddingRight: '12px' }}>
                      <div style={{ fontWeight: 600, fontSize: '14px', color: '#1e293b', marginBottom: '4px' }}>{p.name}</div>
                      <div style={{ fontSize: '13px', color: '#64748b', display: 'flex', gap: '12px' }}>
                        <span style={{ color: '#2563eb', fontWeight: 600 }}>{Number(p.price).toLocaleString()}đ</span>
                        <span>Tồn kho: {p.stock}</span>
                      </div>
                    </div>
                    <button 
                      type="button"
                      onClick={() => handleAddItem(p)}
                      disabled={p.stock < 1}
                      style={{ padding: '8px 16px', background: p.stock < 1 ? '#e2e8f0' : '#2563eb', color: p.stock < 1 ? '#94a3b8' : 'white', border: 'none', borderRadius: '8px', cursor: p.stock < 1 ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: '13px', transition: 'all 0.2s' }}
                    >
                      Thêm
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right side: Cart & Customer info */}
          <div style={{ flex: '1 1 300px' }}>
            <form onSubmit={handleSubmit} className="modal-form">
              <h4 style={{ marginBottom: '0px', fontSize: '16px', fontWeight: 600 }}>Giỏ hàng</h4>
              
              <div style={{ background: '#f8fafc', padding: '16px', border: '1px solid #cbd5e1', borderRadius: '12px', minHeight: '100px', maxHeight: '220px', overflowY: 'auto' }}>
                {selectedItems.length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#94a3b8', margin: 0, fontSize: '14px', paddingTop: '20px' }}>Giỏ hàng trống</p>
                ) : (
                  selectedItems.map(item => (
                    <div key={item.product.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', fontSize: '14px', background: 'white', padding: '8px 12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ flex: 1, fontWeight: 500, color: '#334155' }}>{item.product.name}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <input 
                          type="number" 
                          min="1" 
                          max={item.product.stock}
                          value={item.quantity}
                          onChange={(e) => updateQuantity(item.product.id, Number(e.target.value))}
                          style={{ width: '60px', padding: '6px', border: '1px solid #cbd5e1', borderRadius: '6px', textAlign: 'center', fontSize: '14px', outline: 'none' }}
                        />
                        <button type="button" onClick={() => handleRemoveItem(item.product.id)} style={{ color: '#ef4444', background: '#fee2e2', border: 'none', borderRadius: '6px', cursor: 'pointer', padding: '6px 10px', fontSize: '12px', fontWeight: 'bold' }}>✕</button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '20px', margin: '16px 0', padding: '16px', background: '#eff6ff', borderRadius: '12px', border: '1px solid #bfdbfe' }}>
                <span style={{ color: '#1e293b' }}>Tổng thanh toán:</span>
                <span style={{ color: '#2563eb' }}>{totalAmount.toLocaleString()}đ</span>
              </div>

              <h4 style={{ margin: '10px 0 0 0', fontSize: '16px', fontWeight: 600 }}>Thông tin khách hàng</h4>
              <input 
                type="text" 
                className="modal-input" 
                placeholder="Tên khách hàng" 
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                required
              />
              <input 
                type="text" 
                className="modal-input" 
                placeholder="Số ĐT / Địa chỉ (nếu có)" 
                value={shippingAddress}
                onChange={e => setShippingAddress(e.target.value)}
                required
              />
              <textarea 
                className="modal-input" 
                placeholder="Ghi chú đơn hàng..." 
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={2}
              />

              <div className="modal-actions" style={{ marginTop: '16px' }}>
                <button type="button" onClick={onClose} className="modal-btn modal-btn-cancel">Hủy</button>
                <button type="submit" disabled={isSubmitting || selectedItems.length === 0} className="modal-btn modal-btn-primary">
                  {isSubmitting ? 'Đang tạo...' : 'Tạo đơn ngay'}
                </button>
              </div>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
}
