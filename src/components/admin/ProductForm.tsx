'use client';
import { useState, useEffect, useRef } from 'react';
import axiosClient from '@/lib/axiosClient';

interface ProductFormProps {
  product?: any;
  onClose: () => void;
  onSave: (product: any) => void;
}

/* All styles are inline so Tailwind purge does not affect this modal */
const baseInput: React.CSSProperties = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  border: '1.5px solid #e2e8f0',
  borderRadius: '10px',
  padding: '10px 14px',
  fontSize: '14px',
  color: '#1e293b',
  background: '#f8fafc',
  outline: 'none',
  fontFamily: 'inherit',
  transition: 'border-color 0.15s, box-shadow 0.15s',
};

const focusInput: React.CSSProperties = {
  ...baseInput,
  border: '1.5px solid #2563eb',
  background: '#fff',
  boxShadow: '0 0 0 3px rgba(37,99,235,0.12)',
};

export default function ProductForm({ product, onClose, onSave }: ProductFormProps) {
  const [categories, setCategories] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [focused, setFocused] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res: any = await axiosClient.get('/categories?limit=100');
        setCategories(res.data || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchCats();
  }, []);

  const [form, setForm] = useState({
    name: product?.name || '',
    description: product?.description || '',
    price: product?.price || '',
    stock: product?.stock || '',
    categoryIds: product?.categories ? product.categories.map((c: any) => c.id) : [],
    tags: product?.tags || [],
  });
  
  // Existing Cloudinary URLs
  const [uploadedImages, setUploadedImages] = useState<string[]>(product?.images || []);
  
  // New files to be uploaded
  const [newFiles, setNewFiles] = useState<File[]>([]);
  // Local preview URLs for new files
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const fileArray = Array.from(files);
    setNewFiles((prev) => [...prev, ...fileArray]);
    
    const urls = fileArray.map((f) => URL.createObjectURL(f));
    setPreviewUrls((prev) => [...prev, ...urls]);
  };

  const removeUploadedImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  const removeNewFile = (index: number) => {
    setNewFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => {
      // Release object URL to avoid memory leak
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    
    if (isUploading) return;
    setIsUploading(true);
    
    try {
      let finalImages = [...uploadedImages];
      
      if (newFiles.length > 0) {
        const formData = new FormData();
        newFiles.forEach((file) => formData.append('files', file));
        
        const response: any = await axiosClient.post('/upload/multiple', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        
        // Backend returns an array or wraps it in data
        const uploadResults = Array.isArray(response) ? response : response.data || [];
        const newUrls = uploadResults.map((res: any) => res.secureUrl || res.url);
        
        finalImages = [...finalImages, ...newUrls];
      }
      
      onSave({ ...form, price: Number(form.price), stock: Number(form.stock), images: finalImages });
    } catch (error) {
      console.error('Error uploading images:', error);
      alert('Không thể upload ảnh, vui lòng thử lại.');
    } finally {
      setIsUploading(false);
    }
  };

  const iStyle = (field: string) => focused === field ? focusInput : baseInput;

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 999,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px',
        background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)',
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div style={{
        background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '620px',
        maxHeight: '92vh', display: 'flex', flexDirection: 'column',
        boxShadow: '0 25px 60px rgba(0,0,0,0.2)', overflow: 'hidden',
      }}>

        {/* ── Header ── */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 28px 18px', borderBottom: '1px solid #f1f5f9',
        }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
              {product ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#94a3b8' }}>
              {product ? 'Cập nhật thông tin sản phẩm' : 'Điền đầy đủ thông tin bên dưới'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: '34px', height: '34px', borderRadius: '50%',
              border: 'none', background: '#f1f5f9', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#64748b', flexShrink: 0,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* ── Body ── */}
        <form
          id="product-form"
          onSubmit={handleSubmit}
          style={{ overflowY: 'auto', padding: '24px 28px', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}
        >
          {/* Label helper */}
          {(() => {
            const lbl = (text: string, required?: boolean) => (
              <label style={{
                display: 'block', fontSize: '11px', fontWeight: 700,
                letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748b', marginBottom: '6px',
              }}>
                {text}{required && <span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span>}
              </label>
            );
            return null; // used below inline
          })()}

          {/* Tên sản phẩm */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748b', marginBottom: '6px' }}>
              Tên sản phẩm <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              onFocus={() => setFocused('name')} onBlur={() => setFocused('')}
              style={iStyle('name')}
              placeholder="Nhập tên sản phẩm..."
              required
            />
          </div>

          {/* Mô tả */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748b', marginBottom: '6px' }}>
              Mô tả
            </label>
            <textarea
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              onFocus={() => setFocused('desc')} onBlur={() => setFocused('')}
              style={{ ...iStyle('desc'), resize: 'none', lineHeight: 1.6 }}
              rows={3}
              placeholder="Mô tả ngắn về sản phẩm..."
            />
          </div>

          {/* Giá & Tồn kho */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748b', marginBottom: '6px' }}>
                Giá bán (đ) <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="number" min={0}
                value={form.price}
                onChange={e => setForm({ ...form, price: e.target.value })}
                onFocus={() => setFocused('price')} onBlur={() => setFocused('')}
                style={iStyle('price')} placeholder="0" required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748b', marginBottom: '6px' }}>
                Tồn kho <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="number" min={0}
                value={form.stock}
                onChange={e => setForm({ ...form, stock: e.target.value })}
                onFocus={() => setFocused('stock')} onBlur={() => setFocused('')}
                style={iStyle('stock')} placeholder="0" required
              />
            </div>
          </div>

          {/* Danh mục */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748b', marginBottom: '6px' }}>
              Danh mục <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <select
              value={form.categoryIds[0] || ''}
              onChange={e => setForm({ ...form, categoryIds: [e.target.value] })}
              onFocus={() => setFocused('cat')} onBlur={() => setFocused('')}
              style={{ ...iStyle('cat'), cursor: 'pointer' }}
              required
            >
              <option value="">-- Chọn danh mục --</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Upload ảnh */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748b', marginBottom: '6px' }}>
              Hình ảnh sản phẩm
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
              style={{
                border: `2px dashed ${dragOver ? '#2563eb' : '#cbd5e1'}`,
                borderRadius: '12px',
                padding: '32px 20px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                cursor: 'pointer',
                background: dragOver ? '#eff6ff' : '#f8fafc',
                transition: 'all 0.15s',
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none"
                stroke={dragOver ? '#2563eb' : '#94a3b8'} strokeWidth="1.5"
                strokeLinecap="round" strokeLinejoin="round">
                <polyline points="16 16 12 12 8 16" />
                <line x1="12" y1="12" x2="12" y2="21" />
                <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
              </svg>
              <p style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: dragOver ? '#2563eb' : '#334155' }}>
                Kéo thả ảnh vào đây
              </p>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>
                hoặc{' '}
                <span style={{ color: '#2563eb', fontWeight: 600 }}>chọn từ máy tính</span>
                {' '}— PNG, JPG, WEBP
              </p>
              <input
                ref={fileInputRef}
                type="file" multiple accept="image/*"
                style={{ display: 'none' }}
                onChange={e => addFiles(e.target.files)}
              />
            </div>

            {(uploadedImages.length > 0 || previewUrls.length > 0) && (
              <div style={{ display: 'flex', gap: '10px', marginTop: '12px', flexWrap: 'wrap' }}>
                {uploadedImages.map((img, i) => (
                  <div key={`uploaded-${i}`} style={{ position: 'relative' }}>
                    <img
                      src={img}
                      style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #e2e8f0', display: 'block' }}
                      alt={`uploaded-${i}`}
                    />
                    <button
                      type="button"
                      onClick={() => removeUploadedImage(i)}
                      style={{
                        position: 'absolute', top: '-7px', right: '-7px',
                        width: '20px', height: '20px', borderRadius: '50%',
                        background: '#ef4444', color: '#fff', border: 'none',
                        fontSize: '15px', lineHeight: '20px', textAlign: 'center',
                        cursor: 'pointer', padding: 0, fontWeight: 900,
                      }}
                    >×</button>
                  </div>
                ))}
                {previewUrls.map((img, i) => (
                  <div key={`preview-${i}`} style={{ position: 'relative' }}>
                    <img
                      src={img}
                      style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '8px', border: '1px dashed #2563eb', display: 'block', opacity: 0.8 }}
                      alt={`preview-${i}`}
                    />
                    <button
                      type="button"
                      onClick={() => removeNewFile(i)}
                      style={{
                        position: 'absolute', top: '-7px', right: '-7px',
                        width: '20px', height: '20px', borderRadius: '50%',
                        background: '#ef4444', color: '#fff', border: 'none',
                        fontSize: '15px', lineHeight: '20px', textAlign: 'center',
                        cursor: 'pointer', padding: 0, fontWeight: 900,
                      }}
                    >×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>

        {/* ── Footer ── */}
        <div style={{ padding: '16px 28px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '12px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              flex: 1, padding: '11px 0', borderRadius: '10px',
              border: '1.5px solid #e2e8f0', background: '#fff',
              fontSize: '14px', fontWeight: 600, color: '#475569', cursor: 'pointer',
            }}
          >
            Hủy
          </button>
          <button
            type="submit"
            form="product-form"
            disabled={isUploading}
            style={{
              flex: 1, padding: '11px 0', borderRadius: '10px',
              border: 'none', background: isUploading ? '#94a3b8' : '#2563eb',
              fontSize: '14px', fontWeight: 600, color: '#fff', 
              cursor: isUploading ? 'not-allowed' : 'pointer',
            }}
          >
            {isUploading ? 'Đang tải lên...' : product ? 'Lưu thay đổi' : 'Thêm sản phẩm'}
          </button>
        </div>

      </div>
    </div>
  );
}