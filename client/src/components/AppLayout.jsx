import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  ArrowLeftRight,
  Boxes,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Tag,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getInitials } from '../utils/format.js';

const PAGE_TITLES = [
  { prefix: '/products/', title: 'Product Details' },
  { prefix: '/products', title: 'Products' },
  { prefix: '/movements', title: 'Stock Movements' },
  { prefix: '/categories', title: 'Categories' },
  { prefix: '/suppliers', title: 'Suppliers' },
  { prefix: '/users', title: 'Users & Access' },
  { prefix: '/', title: 'Dashboard' },
];

export function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const currentTitle =
    PAGE_TITLES.find((item) => location.pathname.startsWith(item.prefix))?.title || 'StockFlow';

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-mark">
            <Boxes size={19} />
          </span>
          <div>
            <span className="brand-title">StockFlow</span>
            <span className="brand-subtitle">Inventory Control</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={closeSidebar}
            style={{ marginLeft: 'auto', color: '#94a3b8', display: sidebarOpen ? 'inline-flex' : 'none' }}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <span className="nav-section-label">Overview</span>
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>

          <span className="nav-section-label">Inventory</span>
          <NavLink to="/products" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <Package size={18} />
            <span>Products</span>
          </NavLink>
          <NavLink to="/movements" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <ArrowLeftRight size={18} />
            <span>Stock Movements</span>
          </NavLink>
          <NavLink to="/categories" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <Tag size={18} />
            <span>Categories</span>
          </NavLink>
          <NavLink to="/suppliers" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <Truck size={18} />
            <span>Suppliers</span>
          </NavLink>

          {isAdmin ? (
            <>
              <span className="nav-section-label">Administration</span>
              <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
                <Users size={18} />
                <span>Users & Access</span>
              </NavLink>
            </>
          ) : null}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <span className="user-avatar">{getInitials(user?.name)}</span>
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">{user?.name}</div>
              <div className="sidebar-user-role">{user?.role}</div>
            </div>
          </div>
          <button type="button" className="sidebar-logout" onClick={logout}>
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <h1 className="topbar-title">{currentTitle}</h1>
          </div>
          <div className="topbar-right">
            <span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>
              {user?.role}
            </span>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
