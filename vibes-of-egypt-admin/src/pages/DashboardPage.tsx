import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Compass,
  MapPin,
  MessageSquare,
  Plus,
  Route as RouteIcon,
  Ship,
  Sparkles,
  Star,
  Tag,
} from 'lucide-react';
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
import { adminClient } from '@/api/adminClient';
import type { AdminStats } from '@/types/admin';

const DONUT_COLORS = ['#d4a74f', '#6366f1', '#10b981', '#38bdf8', '#a78bfa', '#f59e0b'];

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

function publishRate(published: number, total: number): string {
  if (!total) return '0% live';
  return `${Math.round((published / total) * 100)}% live`;
}

export const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminClient
      .get<{ data: AdminStats }>('/stats')
      .then((res) => {
        if (active) setStats(res.data);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard stats.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const quickActions = [
    { label: 'New Destination', to: '/destinations/new' },
    { label: 'New Tour', to: '/tours/new' },
    { label: 'New Package', to: '/packages/new' },
    { label: 'New Cruise', to: '/cruises/new' },
    { label: 'New Experience', to: '/experiences/new' },
    { label: 'New Special Offer', to: '/special-offers/new' },
    { label: 'New Journal Article', to: '/journal/new' },
  ];

  // Derived purely from existing stats state for visual charts
  const catalogChartData = stats
    ? [
        {
          name: 'Destinations',
          Published: stats.catalog.destinations.published,
          Draft: Math.max(0, stats.catalog.destinations.total - stats.catalog.destinations.published),
          total: stats.catalog.destinations.total,
        },
        {
          name: 'Tours',
          Published: stats.catalog.tours.published,
          Draft: Math.max(0, stats.catalog.tours.total - stats.catalog.tours.published),
          total: stats.catalog.tours.total,
        },
        {
          name: 'Packages',
          Published: stats.catalog.packages.published,
          Draft: Math.max(0, stats.catalog.packages.total - stats.catalog.packages.published),
          total: stats.catalog.packages.total,
        },
        {
          name: 'Cruises',
          Published: stats.catalog.cruises.published,
          Draft: Math.max(0, stats.catalog.cruises.total - stats.catalog.cruises.published),
          total: stats.catalog.cruises.total,
        },
        {
          name: 'Experiences',
          Published: stats.catalog.experiences.published,
          Draft: Math.max(0, stats.catalog.experiences.total - stats.catalog.experiences.published),
          total: stats.catalog.experiences.total,
        },
        {
          name: 'Journal',
          Published: stats.catalog.journalArticles.published,
          Draft: Math.max(
            0,
            stats.catalog.journalArticles.total - stats.catalog.journalArticles.published
          ),
          total: stats.catalog.journalArticles.total,
        },
      ]
    : [];

  const totalCatalogItems = catalogChartData.reduce((sum, item) => sum + item.total, 0);
  const totalPublishedItems = catalogChartData.reduce((sum, item) => sum + item.Published, 0);

  const operationsPulseData = stats
    ? [
        { name: 'Active Offers', Count: stats.activeSpecialOffers },
        { name: 'New Inquiries', Count: stats.newInquiries },
        { name: 'Trip Plans', Count: stats.newTripPlans },
        { name: 'Pending Reviews', Count: stats.pendingReviews },
      ]
    : [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard Overview</h1>
          <p className="page-subtitle">
            Live catalog inventory, active promotions, and incoming customer leads.
          </p>
        </div>
        {stats && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.45rem 0.9rem',
              borderRadius: '10px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-xs)',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span>Catalog Health:</span>
            <strong style={{ color: 'var(--text-primary)' }}>
              {totalPublishedItems} / {totalCatalogItems} Published
            </strong>
          </div>
        )}
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {isLoading ? (
        <div aria-busy="true" aria-label="Loading dashboard analytics">
          <div className="kpi-grid">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="skeleton-kpi-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="skeleton-bar" style={{ width: 38, height: 38, borderRadius: 10 }} />
                  <div className="skeleton-bar" style={{ width: 64, height: 22, borderRadius: 999 }} />
                </div>
                <div className="skeleton-bar" style={{ width: '55%', height: 12 }} />
                <div className="skeleton-bar" style={{ width: '35%', height: 30 }} />
                <div className="skeleton-bar" style={{ width: '75%', height: 12 }} />
              </div>
            ))}
          </div>
          <div className="charts-grid">
            <div className="chart-card">
              <div className="skeleton-bar" style={{ width: '40%', height: 18, marginBottom: 10 }} />
              <div className="skeleton-bar" style={{ width: '100%', height: 240 }} />
            </div>
            <div className="chart-card">
              <div className="skeleton-bar" style={{ width: '45%', height: 18, marginBottom: 10 }} />
              <div className="skeleton-bar" style={{ width: '100%', height: 240 }} />
            </div>
          </div>
        </div>
      ) : stats ? (
        <>
          {/* Operations & Priority Queue Summary Row */}
          <p className="section-label">Operations &amp; Engagement Queue</p>
          <div className="kpi-grid">
            <Link to="/special-offers" className="kpi-card">
              <div className="kpi-card-top">
                <div className="kpi-icon-badge kpi-icon-gold">
                  <Tag size={18} />
                </div>
                <span className="kpi-trend-pill kpi-trend-positive">Active</span>
              </div>
              <div>
                <div className="kpi-label">Active Special Offers</div>
                <div className="kpi-value">{stats.activeSpecialOffers}</div>
              </div>
              <div className="kpi-meta">
                <span>Currently active promotions</span>
                <ArrowUpRight size={14} />
              </div>
            </Link>

            <Link to="/inquiries" className="kpi-card">
              <div className="kpi-card-top">
                <div className="kpi-icon-badge kpi-icon-indigo">
                  <MessageSquare size={18} />
                </div>
                <span
                  className={`kpi-trend-pill ${
                    stats.newInquiries > 0 ? 'kpi-trend-attention' : 'kpi-trend-neutral'
                  }`}
                >
                  {stats.newInquiries > 0 ? 'Needs Reply' : 'All Clear'}
                </span>
              </div>
              <div>
                <div className="kpi-label">New Inquiries</div>
                <div className="kpi-value">{stats.newInquiries}</div>
              </div>
              <div className="kpi-meta">
                <span>Awaiting concierge response</span>
                <ArrowUpRight size={14} />
              </div>
            </Link>

            <Link to="/trip-plans" className="kpi-card">
              <div className="kpi-card-top">
                <div className="kpi-icon-badge kpi-icon-emerald">
                  <RouteIcon size={18} />
                </div>
                <span
                  className={`kpi-trend-pill ${
                    stats.newTripPlans > 0 ? 'kpi-trend-attention' : 'kpi-trend-neutral'
                  }`}
                >
                  {stats.newTripPlans > 0 ? 'In Queue' : 'Up to Date'}
                </span>
              </div>
              <div>
                <div className="kpi-label">New Trip Plans</div>
                <div className="kpi-value">{stats.newTripPlans}</div>
              </div>
              <div className="kpi-meta">
                <span>Bespoke itineraries to design</span>
                <ArrowUpRight size={14} />
              </div>
            </Link>

            <Link to="/reviews" className="kpi-card">
              <div className="kpi-card-top">
                <div className="kpi-icon-badge kpi-icon-amber">
                  <Star size={18} />
                </div>
                <span
                  className={`kpi-trend-pill ${
                    stats.pendingReviews > 0 ? 'kpi-trend-attention' : 'kpi-trend-positive'
                  }`}
                >
                  {stats.pendingReviews > 0 ? 'Moderation' : 'Reviewed'}
                </span>
              </div>
              <div>
                <div className="kpi-label">Pending Reviews</div>
                <div className="kpi-value">{stats.pendingReviews}</div>
              </div>
              <div className="kpi-meta">
                <span>Awaiting moderation approval</span>
                <ArrowUpRight size={14} />
              </div>
            </Link>
          </div>

          {/* Interactive Analytics Visualizations */}
          <p className="section-label">Catalog &amp; Operations Analytics</p>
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

          {/* Catalog Inventory Cards */}
          <p className="section-label">Catalog Verticals</p>
          <div className="kpi-grid-catalog">
            <Link to="/destinations" className="kpi-card">
              <div className="kpi-card-top">
                <div className="kpi-icon-badge kpi-icon-gold">
                  <MapPin size={18} />
                </div>
                <span className="kpi-trend-pill kpi-trend-positive">
                  {publishRate(stats.catalog.destinations.published, stats.catalog.destinations.total)}
                </span>
              </div>
              <div>
                <div className="kpi-label">Destinations</div>
                <div className="kpi-value">{stats.catalog.destinations.total}</div>
              </div>
              <div className="kpi-meta">
                <span>{stats.catalog.destinations.published} published</span>
                <ArrowUpRight size={14} />
              </div>
            </Link>

            <Link to="/tours" className="kpi-card">
              <div className="kpi-card-top">
                <div className="kpi-icon-badge kpi-icon-indigo">
                  <Compass size={18} />
                </div>
                <span className="kpi-trend-pill kpi-trend-positive">
                  {publishRate(stats.catalog.tours.published, stats.catalog.tours.total)}
                </span>
              </div>
              <div>
                <div className="kpi-label">Private Tours</div>
                <div className="kpi-value">{stats.catalog.tours.total}</div>
              </div>
              <div className="kpi-meta">
                <span>{stats.catalog.tours.published} published</span>
                <ArrowUpRight size={14} />
              </div>
            </Link>

            <Link to="/packages" className="kpi-card">
              <div className="kpi-card-top">
                <div className="kpi-icon-badge kpi-icon-emerald">
                  <Briefcase size={18} />
                </div>
                <span className="kpi-trend-pill kpi-trend-positive">
                  {publishRate(stats.catalog.packages.published, stats.catalog.packages.total)}
                </span>
              </div>
              <div>
                <div className="kpi-label">Packages</div>
                <div className="kpi-value">{stats.catalog.packages.total}</div>
              </div>
              <div className="kpi-meta">
                <span>{stats.catalog.packages.published} published</span>
                <ArrowUpRight size={14} />
              </div>
            </Link>

            <Link to="/cruises" className="kpi-card">
              <div className="kpi-card-top">
                <div className="kpi-icon-badge kpi-icon-sky">
                  <Ship size={18} />
                </div>
                <span className="kpi-trend-pill kpi-trend-positive">
                  {publishRate(stats.catalog.cruises.published, stats.catalog.cruises.total)}
                </span>
              </div>
              <div>
                <div className="kpi-label">Nile Cruises</div>
                <div className="kpi-value">{stats.catalog.cruises.total}</div>
              </div>
              <div className="kpi-meta">
                <span>{stats.catalog.cruises.published} published</span>
                <ArrowUpRight size={14} />
              </div>
            </Link>

            <Link to="/experiences" className="kpi-card">
              <div className="kpi-card-top">
                <div className="kpi-icon-badge kpi-icon-violet">
                  <Sparkles size={18} />
                </div>
                <span className="kpi-trend-pill kpi-trend-positive">
                  {publishRate(stats.catalog.experiences.published, stats.catalog.experiences.total)}
                </span>
              </div>
              <div>
                <div className="kpi-label">Experiences</div>
                <div className="kpi-value">{stats.catalog.experiences.total}</div>
              </div>
              <div className="kpi-meta">
                <span>{stats.catalog.experiences.published} published</span>
                <ArrowUpRight size={14} />
              </div>
            </Link>

            <Link to="/journal" className="kpi-card">
              <div className="kpi-card-top">
                <div className="kpi-icon-badge kpi-icon-rose">
                  <BookOpen size={18} />
                </div>
                <span className="kpi-trend-pill kpi-trend-positive">
                  {publishRate(
                    stats.catalog.journalArticles.published,
                    stats.catalog.journalArticles.total
                  )}
                </span>
              </div>
              <div>
                <div className="kpi-label">Journal Articles</div>
                <div className="kpi-value">{stats.catalog.journalArticles.total}</div>
              </div>
              <div className="kpi-meta">
                <span>{stats.catalog.journalArticles.published} published</span>
                <ArrowUpRight size={14} />
              </div>
            </Link>
          </div>
        </>
      ) : null}

      <div className="card">
        <div className="card-body">
          <h2 className="form-section-title">Quick Actions</h2>
          <div className="quick-actions-grid">
            {quickActions.map((action) => (
              <Link key={action.to} to={action.to} className="quick-action-tile">
                <span className="quick-action-icon" aria-hidden="true">
                  <Plus size={15} />
                </span>
                <span>{action.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
