'use client';

import { useState, useEffect } from 'react';
import axiosClient from '@/lib/axiosClient';
import ProductForm from '@/components/admin/ProductForm';
import './products.css';

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Categories for select
  const [categories, setCategories] = useState<any[]>([]);

  // Search inputs
  const [nameInput, setNameInput] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [stockInput, setStockInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [search, setSearch] = useState({ name: '', price: '', stock: '', category: '' });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      let url = `/products?page=${currentPage}&limit=${pageSize}`;
      if (search.name) url += `&search=${encodeURIComponent(search.name)}`;
      if (search.category) url += `&categoryId=${search.category}`;
      if (search.price) url += `&minPrice=${search.price}`;
      if (search.stock) url += `&stock=${search.stock}`;

      const response: any = await axiosClient.get(url);
      setProducts(response.data || []);
      if (response.meta) {
        setTotalPages(response.meta.totalPages);
        setTotalItems(response.meta.totalItems);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response: any = await axiosClient.get('/categories?limit=100');
      setCategories(response.data || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [currentPage, pageSize, search]);

  const handleDelete = async (id: number | string) => {
    if (!confirm("Bạn có chắc muốn xóa sản phẩm này?")) return;
    try {
      await axiosClient.delete(`/products/${id}`);
      fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Không thể xóa sản phẩm.');
    }
  };

  const handleAddProduct = () => {
    setEditingProduct(null);
    setShowForm(true);
  };

  const handleEditProduct = (product: any) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleSaveProduct = async (productData: any) => {
    try {
      if (editingProduct) {
        await axiosClient.put(`/products/${editingProduct.id}`, productData);
      } else {
        await axiosClient.post('/products', productData);
      }
      setShowForm(false);
      fetchProducts();
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Lưu sản phẩm thất bại.');
    }
  };

  const handleSearch = () => {
    setSearch({ name: nameInput, price: priceInput, stock: stockInput, category: categoryInput });
    setCurrentPage(1); // reset về trang 1 khi search
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setCurrentPage(1);
  };

  return (
    <div className="products-page">
      {/* HEADER */}
      <div className="products-header">
        <h1>Quản lý Sản phẩm</h1>
        <button className="add-btn" onClick={handleAddProduct}>
          + Thêm sản phẩm
        </button>
      </div>

      {/* SEARCH BAR */}
      <div className="search-bar">
        <input
          type="text"
          placeholder="Tên sản phẩm"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
        />
        <input
          type="number"
          placeholder="Giá"
          value={priceInput}
          onChange={(e) => setPriceInput(e.target.value)}
        />
        <input
          type="number"
          placeholder="Tồn kho"
          value={stockInput}
          onChange={(e) => setStockInput(e.target.value)}
        />
        <select value={categoryInput} onChange={(e) => setCategoryInput(e.target.value)}>
          <option value="">Tất cả danh mục</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>
        <button className="search-btn" onClick={handleSearch}>
          Tìm kiếm
        </button>
      </div>

      {/* TABLE */}
      <div className="table-wrapper">
        <table className="products-table">
          <thead>
            <tr >
              <th>Ảnh</th>
              <th>Sản phẩm</th>
              <th>Giá</th>
              <th>Tồn kho</th>
              <th>Danh mục</th>
              <th style={{ textAlign: "center" }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="text-center p-4">Đang tải dữ liệu...</td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan={6} className="text-center p-4">Không có sản phẩm nào</td></tr>
            ) : products.map(product => (
              <tr key={product.id}>
                <td>
                  <img
                    src={product.images?.[0] || "/no-image.png"}
                    className="product-image"
                    alt={product.name}
                  />
                </td>
                <td className="product-name">{product.name}</td>
                <td className="product-price">{product.price.toLocaleString()}đ</td>
                <td className="product-stock">{product.stock}</td>
                <td>
                  <span className="product-category text-xs px-2 py-1 bg-gray-100 rounded-md">
                    {product.categories && product.categories.length > 0 
                      ? product.categories.map((c: any) => c.name).join(', ') 
                      : "Chưa phân loại"}
                  </span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button className="edit-btn" onClick={() => handleEditProduct(product)}>Sửa</button>
                    <button className="delete-btn" onClick={() => handleDelete(product.id)}>Xóa</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* PAGINATION */}
      <div className="pagination">
        <div className="pagination-info">
          Trang <strong>{currentPage}</strong> / <strong>{totalPages || 1}</strong>
          &nbsp;·&nbsp; Tổng <strong>{totalItems}</strong> sản phẩm
        </div>

        <div className="pagination-controls">
          <button onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>««</button>
          <button onClick={() => setCurrentPage(p => p - 1)} disabled={currentPage === 1}>‹</button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={currentPage === page ? 'active' : ''}
            >
              {page}
            </button>
          ))}

          <button onClick={() => setCurrentPage(p => p + 1)} disabled={currentPage === totalPages}>›</button>
          <button onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>»»</button>
        </div>

        <div className="pagination-size">
          <label>Bản ghi/trang:</label>
          <select value={pageSize} onChange={handlePageSizeChange}>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={40}>40</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* MODAL */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <ProductForm
              product={editingProduct}
              onClose={() => setShowForm(false)}
              onSave={handleSaveProduct}
            />
          </div>
        </div>
      )}
    </div>
  );
}