'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { LayoutDashboard, Package, Users, ShoppingCart, Warehouse, LogOut } from 'lucide-react';
import { removeToken } from '@/lib/token';
import axiosClient from '@/lib/axiosClient';
import './Sidebar.css';

const ALL_MENU = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard, roles: ['admin'] },
  { name: 'Quản lý Sản phẩm', href: '/products', icon: Package, roles: ['admin'] },
  { name: 'Quản lý Người dùng', href: '/users', icon: Users, roles: ['admin'] },
  { name: 'Quản lý Đơn hàng', href: '/orders', icon: ShoppingCart, roles: ['admin', 'warehouse_worker'] },
  { name: 'Nhân viên Kho', href: '/warehouse', icon: Warehouse, roles: ['admin', 'warehouse_worker'] },
];

export default function Sidebar() {

  const pathname = usePathname();
  const router = useRouter();
  const [userRole, setUserRole] = useState<string>('');

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res: any = await axiosClient.get('/auth/me');
        if (res && res.role) {
          setUserRole(res.role);
          // Redirect if warehouse_worker tries to access admin-only pages
          if (res.role === 'warehouse_worker' && ['/', '/products', '/users'].includes(pathname)) {
            router.push('/warehouse');
          }
        }
      } catch (err) {
        console.error('Error fetching user info:', err);
        // Do not redirect to login here to avoid loop if already redirecting by interceptor
      }
    };
    fetchUser();
  }, [pathname, router]);

  const handleLogout = () => {
    if (window.confirm('Bạn có chắc chắn muốn đăng xuất?')) {
      removeToken();
      router.push('/login');
    }
  };

  const menu = ALL_MENU.filter(item => !userRole || item.roles.includes(userRole));

  return (
    <aside className="sidebar">

      <div className="sidebar-logo">
        GymStore
      </div>

      <nav className="sidebar-menu">

        {menu.map((item) => {

          const Icon = item.icon;
          const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-item ${isActive ? "active" : ""}`}
            >
              <Icon size={20}/>
              <span>{item.name}</span>
            </Link>
          );

        })}

      </nav>

      <div className="sidebar-footer">
        <button onClick={handleLogout} className="sidebar-item logout">
          <LogOut size={20} />
          <span>Đăng xuất</span>
        </button>
      </div>

    </aside>
  );
}
