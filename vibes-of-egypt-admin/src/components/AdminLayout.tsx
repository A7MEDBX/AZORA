import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Briefcase,
  CheckCheck,
  Compass,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Route as RouteIcon,
  Ship,
  Sparkles,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  formatRelativeTime,
  NotificationsProvider,
  useNotifications,
  type AdminNotificationItem,
} from '@/context/NotificationsContext';

export const AdminLayout: React.FC = () => {
  const { adminUser, signOut } = useAuth();
  const { notifications, counts, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();

  const [bellOpen, setBellOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const bellWrapRef = useRef<HTMLDivElement>(null);

  const closeMobileNav = () => setMobileNavOpen(false);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [mobileNavOpen]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  useEffect(() => {
    if (!bellOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (bellWrapRef.current && !bellWrapRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBellOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [bellOpen]);

  const handleNotificationClick = async (item: AdminNotificationItem) => {
    setBellOpen(false);
    if (item.kind === 'inquiry' || item.kind === 'trip_plan') {
      await markAsRead(item);
    }
    navigate(item.route);
  };

  const userInitial = (adminUser?.email || 'A').charAt(0).toUpperCase();

  return (
    <div className="admin-shell">
      <a href="#admin-main" className="skip-link">
        Skip to main content
      </a>

      {mobileNavOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={closeMobileNav}
          aria-hidden="true"
        />
      )}

      <aside
        id="admin-sidebar"
        className={`admin-sidebar${mobileNavOpen ? ' open' : ''}`}
        aria-label="Admin sidebar navigation"
      >
        <div className="sidebar-brand">
          <div className="sidebar-brand-mark" aria-hidden="true">
            VE
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="sidebar-brand-title">VIBES OF EGYPT</div>
            <div className="sidebar-brand-badge">Executive Portal</div>
          </div>
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={closeMobileNav}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" onClick={(e) => {
          if ((e.target as HTMLElement).closest('a')) closeMobileNav();
        }}>
          <div className="sidebar-group-label">Overview</div>
          <NavLink
            to="/"
            end
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </NavLink>

          <div className="sidebar-group-label">Catalog</div>
          <NavLink
            to="/destinations"
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <MapPin size={17} />
            <span>Destinations</span>
          </NavLink>
          <NavLink
            to="/tours"
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Compass size={17} />
            <span>Tours</span>
          </NavLink>
          <NavLink
            to="/packages"
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Briefcase size={17} />
            <span>Packages</span>
          </NavLink>
          <NavLink
            to="/cruises"
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Ship size={17} />
            <span>Cruises</span>
          </NavLink>
          <NavLink
            to="/experiences"
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Sparkles size={17} />
            <span>Experiences</span>
          </NavLink>
          <NavLink
            to="/special-offers"
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Tag size={17} />
            <span>Special Offers</span>
          </NavLink>
          <NavLink
            to="/journal"
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <BookOpen size={17} />
            <span>Journal</span>
          </NavLink>

          <div className="sidebar-group-label">Operations</div>
          <NavLink
            to="/inquiries"
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <MessageSquare size={17} />
            <span>Inquiries</span>
            {counts.inquiries > 0 && (
              <span className="sidebar-unread-badge" aria-label={`${counts.inquiries} unread inquiries`}>
                {counts.inquiries}
              </span>
            )}
          </NavLink>
          <NavLink
            to="/trip-plans"
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <RouteIcon size={17} />
            <span>Trip Plans</span>
            {counts.tripPlans > 0 && (
              <span className="sidebar-unread-badge" aria-label={`${counts.tripPlans} unread trip plans`}>
                {counts.tripPlans}
              </span>
            )}
          </NavLink>
          <NavLink
            to="/reviews"
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Star size={17} />
            <span>Reviews</span>
            {counts.reviews > 0 && (
              <span className="sidebar-unread-badge sidebar-unread-badge-gold" aria-label={`${counts.reviews} pending reviews`}>
                {counts.reviews}
              </span>
            )}
          </NavLink>
        </nav>
      </aside>

      <div className="admin-main">
        <header className="admin-header">
          <div className="admin-header-left">
            <button
              type="button"
              className="admin-mobile-menu-btn"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Open navigation menu"
              aria-expanded={mobileNavOpen}
              aria-controls="admin-sidebar"
            >
              <Menu size={20} />
            </button>
            <div className="admin-header-title">Vibes of Egypt Content Management</div>
            <span className="admin-header-pill">
              <span className="admin-header-dot" />
              Live Workspace
            </span>
          </div>

          <div className="admin-header-user">
            {/* Topbar Notification Bell & Dropdown */}
            <div className="notif-wrap" ref={bellWrapRef}>
              <button
                type="button"
                className={`notif-bell-btn${bellOpen ? ' active' : ''}`}
                onClick={() => setBellOpen((prev) => !prev)}
                aria-label="Open notifications"
                aria-expanded={bellOpen}
                aria-haspopup="true"
              >
                <Bell size={18} />
                {counts.total > 0 && (
                  <span className="notif-bell-badge">
                    {counts.total > 99 ? '99+' : counts.total}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="notif-dropdown" role="menu">
                  <div className="notif-dropdown-header">
                    <div>
                      <strong className="notif-dropdown-title">Notifications</strong>
                      <span className="notif-dropdown-sub">
                        {counts.total > 0 ? `${counts.total} unread` : 'All caught up'}
                      </span>
                    </div>
                    {(counts.inquiries > 0 || counts.tripPlans > 0) && (
                      <button
                        type="button"
                        className="notif-mark-all-btn"
                        onClick={() => void markAllAsRead()}
                      >
                        <CheckCheck size={14} />
                        <span>Mark all as read</span>
                      </button>
                    )}
                  </div>

                  <div className="notif-dropdown-list">
                    {notifications.length === 0 ? (
                      <div className="notif-empty">
                        No unread inquiries, trip plans, or pending reviews.
                      </div>
                    ) : (
                      notifications.slice(0, 12).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="notif-item"
                          onClick={() => void handleNotificationClick(item)}
                          role="menuitem"
                        >
                          <span className={`notif-item-icon notif-item-icon-${item.kind}`}>
                            {item.kind === 'inquiry' ? (
                              <MessageSquare size={14} />
                            ) : item.kind === 'trip_plan' ? (
                              <RouteIcon size={14} />
                            ) : (
                              <Star size={14} />
                            )}
                          </span>
                          <span className="notif-item-body">
                            <span className="notif-item-top">
                              <strong className="notif-item-name">{item.customerName}</strong>
                              <span className="notif-item-time">
                                {formatRelativeTime(item.createdAt)}
                              </span>
                            </span>
                            <span className="notif-item-type">
                              {item.kind === 'inquiry'
                                ? 'New Inquiry'
                                : item.kind === 'trip_plan'
                                ? 'Trip Plan Request'
                                : 'Pending Review'}
                            </span>
                            <span className="notif-item-summary">{item.summary}</span>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="admin-user-chip">
              <span className="admin-user-avatar" aria-hidden="true">
                {userInitial}
              </span>
              <span className="admin-user-email">{adminUser?.email}</span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleSignOut}>
              <LogOut size={15} />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <main id="admin-main" tabIndex={-1} className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export const AuthenticatedAdminLayout: React.FC = () => (
  <NotificationsProvider>
    <AdminLayout />
  </NotificationsProvider>
);
