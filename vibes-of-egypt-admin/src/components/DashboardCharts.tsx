import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const DONUT_COLORS = ['#d4a74f', '#6366f1', '#10b981', '#38bdf8', '#a78bfa', '#f59e0b'];

export interface CatalogChartDatum {
  name: string;
  Published: number;
  Draft: number;
  total: number;
}

export interface OperationsPulseDatum {
  name: string;
  Count: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}

const MinimalTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="custom-tooltip">
      {label && <div className="custom-tooltip-label">{label}</div>}
      {payload.map((entry, idx) => (
        <div key={idx} className="custom-tooltip-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#cbd5e1' }}>
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: entry.color || '#c99a43',
              }}
            />
            {entry.name}
          </span>
          <strong style={{ color: '#ffffff' }}>{entry.value}</strong>
        </div>
      ))}
    </div>
  );
};

interface DashboardChartsProps {
  catalogChartData: CatalogChartDatum[];
  operationsPulseData: OperationsPulseDatum[];
  totalCatalogItems: number;
}

export const DashboardCharts: React.FC<DashboardChartsProps> = ({
  catalogChartData,
  operationsPulseData,
  totalCatalogItems,
}) => {
  return (
    <>
      <div className="charts-grid">
        {/* Published vs Draft Inventory Bar Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <h2 className="chart-title">Catalog Inventory Breakdown</h2>
              <p className="chart-subtitle">Published vs. draft items across each vertical</p>
            </div>
            <div className="chart-legend-inline">
              <span className="chart-legend-item">
                <span className="chart-legend-dot" style={{ background: '#d4a74f' }} />
                Published
              </span>
              <span className="chart-legend-item">
                <span className="chart-legend-dot" style={{ background: '#334155' }} />
                Draft
              </span>
            </div>
          </div>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catalogChartData} barGap={4} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.07)" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <Tooltip content={<MinimalTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }} />
                <Bar dataKey="Published" fill="#d4a74f" radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="Draft" fill="#334155" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Catalog Share Donut Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <h2 className="chart-title">Portfolio Distribution</h2>
              <p className="chart-subtitle">Share of total catalog entries ({totalCatalogItems})</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 200, position: 'relative' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={catalogChartData}
                  dataKey="total"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={3}
                  stroke="none"
                >
                  {catalogChartData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={DONUT_COLORS[index % DONUT_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<MinimalTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
              }}
            >
              <span
                style={{
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.1,
                }}
              >
                {totalCatalogItems}
              </span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Total Items
              </span>
            </div>
          </div>
          <div className="chart-legend-inline" style={{ marginTop: '0.5rem', justifyContent: 'center' }}>
            {catalogChartData.map((item, idx) => (
              <span key={item.name} className="chart-legend-item">
                <span
                  className="chart-legend-dot"
                  style={{ background: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                />
                {item.name} ({item.total})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Operations Pulse Area Chart */}
      <div className="chart-card" style={{ marginBottom: '1.75rem' }}>
        <div className="chart-header">
          <div>
            <h2 className="chart-title">Operations &amp; Lead Activity Pulse</h2>
            <p className="chart-subtitle">Live snapshot across promotions, inquiries, trip plans, and reviews</p>
          </div>
        </div>
        <div style={{ width: '100%', height: 210 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={operationsPulseData} margin={{ top: 10, right: 16, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="goldPulseGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#c99a43" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#c99a43" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.07)" />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#94a3b8', fontSize: 12 }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 12 }}
              />
              <Tooltip content={<MinimalTooltip />} />
              <Area
                type="monotone"
                dataKey="Count"
                stroke="#d4a74f"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#goldPulseGradient)"
                activeDot={{ r: 5, fill: '#d4a74f', stroke: '#131c31', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
};

export default DashboardCharts;
