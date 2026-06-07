'use client';

import { useEffect, useState, useCallback } from "react";
import axiosClient from '@/lib/axiosClient';
import StatCard from '@/components/admin/StatCard';
import RevenueLineChart from '@/components/charts/RevenueLineChart';
import TopProductsBarChart from '@/components/charts/TopProductsBarChart';
import "./page.css";

/* ===== helpers ===== */

const toDateInput = (d: Date) => d.toISOString().slice(0, 10); // "YYYY-MM-DD"

const buildDayMap = (from: Date, to: Date): Record<string, number> => {
  const map: Record<string, number> = {};
  const cur = new Date(from);
  cur.setHours(0, 0, 0, 0);
  const end = new Date(to);
  end.setHours(23, 59, 59, 999);
  while (cur <= end) {
    const key = cur.toLocaleDateString('vi-VN', { month: '2-digit', day: '2-digit' });
    map[key] = 0;
    cur.setDate(cur.getDate() + 1);
  }
  return map;
};

/* ===== preset options ===== */
type Preset = '7d' | '30d' | '3m' | 'custom';

const PRESETS: { key: Preset; label: string }[] = [
  { key: '7d',     label: '7 ngày'  },
  { key: '30d',    label: '30 ngày' },
  { key: '3m',     label: '3 tháng' },
  { key: 'custom', label: 'Tuỳ chọn' },
];

const presetRange = (key: Preset): { from: Date; to: Date } => {
  const to = new Date(); to.setHours(23, 59, 59, 999);
  const from = new Date(); from.setHours(0, 0, 0, 0);
  if (key === '30d') from.setDate(from.getDate() - 29);
  else if (key === '3m') from.setMonth(from.getMonth() - 3);
  else from.setDate(from.getDate() - 6); // 7d
  return { from, to };
};

/* ===== component ===== */

export default function Dashboard() {

  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);

  const [preset, setPreset] = useState<Preset>('7d');
  const [customFrom, setCustomFrom] = useState(() => toDateInput((() => { const d = new Date(); d.setDate(d.getDate() - 6); return d; })()));
  const [customTo, setCustomTo]   = useState(() => toDateInput(new Date()));
  const [showCustom, setShowCustom] = useState(false);

  /* ===== build chart from orders ===== */
  const buildChart = useCallback(async (from: Date, to: Date) => {
    setChartLoading(true);
    try {
      const res: any = await axiosClient.get('/orders?limit=500');
      const orders = res?.data || [];

      // Normalize: start of `from` day, end of `to` day (local time)
      const fromDay = new Date(from); fromDay.setHours(0, 0, 0, 0);
      const toDay   = new Date(to);   toDay.setHours(23, 59, 59, 999);

      const map = buildDayMap(fromDay, toDay);

      orders.forEach((order: any) => {
        // Bỏ qua đơn đã huỷ, tính tất cả trạng thái còn lại
        if (order.status === 'cancelled') return;
        const d = new Date(order.createdAt);
        if (d >= fromDay && d <= toDay) {
          const key = d.toLocaleDateString('vi-VN', { month: '2-digit', day: '2-digit' });
          if (key in map) map[key] += Number(order.totalAmount || 0);
        }
      });

      setRevenueData(Object.entries(map).map(([date, revenue]) => ({ date, revenue })));
    } catch (err) {
      console.error('Error building chart:', err);
    } finally {
      setChartLoading(false);
    }
  }, []);

  /* ===== initial full fetch ===== */
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const results = await Promise.allSettled([
          axiosClient.get('/admin/revenue'),
          axiosClient.get('/admin/stats'),
          axiosClient.get('/admin/top-products'),
        ]);

        const revenueRes      = results[0].status === 'fulfilled' ? results[0].value : null;
        const statsRes        = results[1].status === 'fulfilled' ? results[1].value : null;
        const topProductsRes  = results[2].status === 'fulfilled' ? results[2].value : null;

        const statsData    = (statsRes as any)?.data || {};
        const totalRevenue = (revenueRes as any)?.data || 0;

        setStats({
          totalOrders:  statsData.totalOrder || 0,
          totalUsers:   statsData.totalUser  || 0,
          totalRevenue,
        });

        setTopProducts((topProductsRes as any)?.data || []);
      } catch (err) {
        console.error('Dashboard init error:', err);
      } finally {
        setLoading(false);
      }
    };

    init();
    // build chart for default 7d
    const { from, to } = presetRange('7d');
    buildChart(from, to);
  }, [buildChart]);

  /* ===== preset click ===== */
  const handlePreset = (key: Preset) => {
    setPreset(key);
    if (key === 'custom') {
      setShowCustom(true);
      return;
    }
    setShowCustom(false);
    const { from, to } = presetRange(key);
    buildChart(from, to);
  };

  /* ===== apply custom range ===== */
  const handleApplyCustom = () => {
    // Parse "YYYY-MM-DD" as local time (not UTC)
    const [fy, fm, fd] = customFrom.split('-').map(Number);
    const [ty, tm, td] = customTo.split('-').map(Number);
    const from = new Date(fy, fm - 1, fd);
    const to   = new Date(ty, tm - 1, td);
    if (from > to) return alert('Ngày bắt đầu phải trước ngày kết thúc');
    buildChart(from, to);
  };

  /* ===== chart title ===== */
  const chartTitle = () => {
    if (preset === 'custom') {
      return `Doanh thu từ ${customFrom.split('-').reverse().join('/')} đến ${customTo.split('-').reverse().join('/')}`;
    }
    const labels: Record<Preset, string> = {
      '7d': 'Doanh thu 7 ngày gần nhất',
      '30d': 'Doanh thu 30 ngày gần nhất',
      '3m': 'Doanh thu 3 tháng gần nhất',
      'custom': '',
    };
    return labels[preset];
  };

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

          {/* Header + controls */}
          <div className="chart-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
            <h2 className="chart-title">{chartTitle()}</h2>
            <span className="chart-badge">realtime</span>
          </div>

          {/* Preset buttons */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
            {PRESETS.map(p => (
              <button
                key={p.key}
                onClick={() => handlePreset(p.key)}
                style={{
                  padding: '5px 14px',
                  borderRadius: '8px',
                  border: '1px solid',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  borderColor: preset === p.key ? '#2563eb' : '#e2e8f0',
                  background:  preset === p.key ? '#2563eb' : '#f8fafc',
                  color:       preset === p.key ? '#fff'    : '#64748b',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom date inputs */}
          {showCustom && (
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '14px', background: '#f8fafc', padding: '12px 14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <label style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>Từ</label>
                <input
                  type="date"
                  value={customFrom}
                  max={customTo}
                  onChange={e => setCustomFrom(e.target.value)}
                  style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none', color: '#1e293b' }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <label style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>Đến</label>
                <input
                  type="date"
                  value={customTo}
                  min={customFrom}
                  max={toDateInput(new Date())}
                  onChange={e => setCustomTo(e.target.value)}
                  style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none', color: '#1e293b' }}
                />
              </div>
              <button
                onClick={handleApplyCustom}
                style={{ padding: '6px 16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
              >
                Xem
              </button>
            </div>
          )}

          {(loading || chartLoading) ? (
            <p style={{ color: '#94a3b8', fontSize: '14px' }}>Đang tải dữ liệu...</p>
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
