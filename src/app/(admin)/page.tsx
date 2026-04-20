'use client';

import { useEffect, useState } from "react";
import axiosClient from '@/lib/axiosClient';
import StatCard from '@/components/admin/StatCard';
import RevenueLineChart from '@/components/charts/RevenueLineChart';
import TopProductsBarChart from '@/components/charts/TopProductsBarChart';
import "./page.css";

export default function Dashboard() {

  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        
        // Let's get past 7 days
        const to = new Date();
        const from = new Date();
        from.setDate(to.getDate() - 7);
        
        // Use Promise.allSettled to not crash if 403 Forbidden happens
        const results = await Promise.allSettled([
          axiosClient.get(`/admin/revenue`),
          axiosClient.get('/admin/stats'),
          axiosClient.get('/admin/top-products'),
          axiosClient.get('/orders?limit=100') // Fetch recent orders to build the chart
        ]);

        const revenueRes = results[0].status === 'fulfilled' ? results[0].value : null;
        const statsRes = results[1].status === 'fulfilled' ? results[1].value : null;
        const topProductsRes = results[2].status === 'fulfilled' ? results[2].value : null;
        const ordersRes = results[3].status === 'fulfilled' ? results[3].value : null;

        // Build revenue line chart data from recent orders
        const orders = (ordersRes as any)?.data || [];
        const revenueMap: { [key: string]: number } = {};
        
        // Populate last 7 days with 0 first
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dateStr = d.toLocaleDateString("vi-VN", { month: '2-digit', day: '2-digit' });
          revenueMap[dateStr] = 0;
        }

        orders.forEach((order: any) => {
          if (order.status === 'delivered' || order.status === 'completed') {
             const dateStr = new Date(order.createdAt).toLocaleDateString("vi-VN", { month: '2-digit', day: '2-digit' });
             if (revenueMap[dateStr] !== undefined) {
               revenueMap[dateStr] += Number(order.totalAmount || 0);
             }
          }
        });

        const formatted = Object.keys(revenueMap).map(date => ({
          date,
          revenue: revenueMap[date]
        }));
        setRevenueData(formatted);

        const statsData = (statsRes as any)?.data || {};
        const totalRevenue = (revenueRes as any)?.data || 0;
        
        setStats({
          totalOrders: statsData.totalOrder || 0,
          totalUsers: statsData.totalUser || 0,
          totalRevenue: totalRevenue,
        });

        setTopProducts((topProductsRes as any)?.data || []);

      } catch (error: any) {
        console.error("Lỗi fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();

  }, []);


  return (

    <div className="dashboard-container fade-in">

      <div className="dashboard-header">
        <h1 className="dashboard-title">Dashboard</h1>
        <p className="dashboard-subtitle">
          Tổng quan hệ thống thương mại điện tử
        </p>
      </div>


      {/* ===== STATISTICS ===== */}
      <div className="stats-wrapper">
        <div className="stats-grid">

          <StatCard
            title="Tổng đơn hàng"
            value={stats?.totalOrders?.toLocaleString() || "0"}
            unit=""
            trend=""
          />

          <StatCard
            title="Tổng người dùng"
            value={stats?.totalUsers?.toLocaleString() || "0"}
            unit=""
            trend=""
          />

          <StatCard
            title="Tổng Doanh thu"
            value={stats?.totalRevenue ? (stats.totalRevenue / 1000000).toFixed(1) : "0"}
            unit="triệu"
            trend=""
          />

        </div>
      </div>


      {/* ===== CHARTS ===== */}
      <div className="charts-grid">

        <div className="chart-card">

          <div className="chart-header">
            <h2 className="chart-title">
              Doanh thu 7 ngày gần nhất
            </h2>

            <span className="chart-badge">
              realtime
            </span>

          </div>

          {loading ? (
            <p>Đang tải dữ liệu...</p>
          ) : (
            <RevenueLineChart data={revenueData} />
          )}

        </div>


        <div className="chart-card">

          <h2 className="chart-title">
            Top sản phẩm bán chạy
          </h2>

          {loading ? (
            <p>Đang tải dữ liệu...</p>
          ) : (
            <TopProductsBarChart data={topProducts.map(p => ({
              name: p.name,
              sales: Number(p.totalsold) || 0
            }))} />
          )}

        </div>

      </div>

    </div>

  );

}