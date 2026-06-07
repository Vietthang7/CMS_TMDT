'use client';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';

/* ===== Custom Tooltip ===== */
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const value: number = payload[0].value;
  return (
    <div style={{
      background: 'white',
      border: '1px solid #e2e8f0',
      borderRadius: '12px',
      padding: '10px 16px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
      minWidth: '140px',
    }}>
      <p style={{ margin: '0 0 4px', fontSize: '12px', color: '#94a3b8', fontWeight: 600 }}>
        {label}
      </p>
      <p style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#2563eb' }}>
        {value === 0 ? '0đ' : value >= 1_000_000
          ? `${(value / 1_000_000).toFixed(1)}tr đ`
          : `${value.toLocaleString('vi-VN')}đ`}
      </p>
    </div>
  );
};

/* ===== Custom Dot ===== */
const CustomDot = (props: any) => {
  const { cx, cy, value } = props;
  if (value === 0) return null;
  return (
    <circle
      cx={cx} cy={cy} r={5}
      fill="#2563eb" stroke="white" strokeWidth={2}
      style={{ filter: 'drop-shadow(0 2px 4px rgba(37,99,235,0.4))' }}
    />
  );
};

/* ===== Y-axis formatter ===== */
const yFormatter = (v: number) => {
  if (v === 0) return '0';
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}tr`;
  if (v >= 1_000)     return `${(v / 1_000).toFixed(0)}k`;
  return `${v}`;
};

/* ===== Main ===== */
export default function RevenueLineChart({ data }: { data: any[] }) {
  const hasData = data.some(d => d.revenue > 0);
  const maxVal  = Math.max(...data.map(d => d.revenue), 0);

  return (
    <div style={{ position: 'relative' }}>
      {!hasData && (
        <div style={{
          position: 'absolute', inset: 0, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          zIndex: 2, pointerEvents: 'none',
        }}>
          <p style={{ color: '#cbd5e1', fontSize: '14px', fontWeight: 500 }}>
            Không có doanh thu trong khoảng thời gian này
          </p>
        </div>
      )}

      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>

          {/* Gradient fill */}
          <defs>
            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor="#2563eb" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="4 4"
            stroke="#f1f5f9"
            vertical={false}
          />

          <XAxis
            dataKey="date"
            tick={{ fontSize: 12, fill: '#94a3b8', fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            dy={6}
          />

          <YAxis
            tickFormatter={yFormatter}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            axisLine={false}
            tickLine={false}
            width={48}
          />

          <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#2563eb', strokeWidth: 1, strokeDasharray: '4 4' }} />

          {maxVal > 0 && (
            <ReferenceLine y={maxVal} stroke="#2563eb" strokeDasharray="3 3" strokeOpacity={0.3} />
          )}

          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#2563eb"
            strokeWidth={2.5}
            fill="url(#revenueGradient)"
            dot={<CustomDot />}
            activeDot={{ r: 7, fill: '#2563eb', stroke: 'white', strokeWidth: 2 }}
          />

        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
