import React from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import {
  LayoutDashboard, Package, ShoppingCart, FileText, LogOut,
  Boxes, Users, Warehouse as WarehouseIcon, Tag, Truck, UserCheck
} from 'lucide-react';

const navSections = [
  {
    title: 'Overview',
    items: [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    ]
  },
  {
    title: 'Master Data',
    items: [
      { name: 'Categories', path: '/categories', icon: Tag },
      { name: 'Products', path: '/products', icon: Package },
      { name: 'Employees', path: '/employees', icon: Users },
      { name: 'Warehouses', path: '/warehouses', icon: WarehouseIcon },
    ]
  },
  {
    title: 'Supply Chain',
    items: [
      { name: 'Suppliers', path: '/suppliers', icon: Truck },
      { name: 'Customers', path: '/customers', icon: UserCheck },
      { name: 'Inventory', path: '/inventory', icon: Boxes },
    ]
  },
  {
    title: 'Operations',
    items: [
      { name: 'Orders', path: '/orders', icon: ShoppingCart },
      { name: 'Reports', path: '/reports', icon: FileText, managerOnly: true },
    ]
  },
];

const Layout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <div className="flex h-screen overflow-hidden">

      {/* Sidebar */}
      <aside className="w-60 bg-slate-900 text-slate-300 flex flex-col h-full flex-shrink-0">
        {/* Brand */}
        <div className="h-16 flex items-center px-5 border-b border-slate-800">
          <Boxes className="w-7 h-7 text-indigo-400 mr-2.5" />
          <span className="text-lg font-bold text-white tracking-tight">NexGen<span className="text-indigo-400">WMS</span></span>
        </div>

        {/* User badge */}
        <div className="px-4 py-3 border-b border-slate-800 bg-slate-800/30">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
              {user?.name?.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
              <span className={`text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${
                user?.role === 'Manager' ? 'bg-indigo-500/20 text-indigo-300' : 'bg-slate-600/30 text-slate-400'
              }`}>{user?.role}</span>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navSections.map(section => (
            <div key={section.title}>
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">{section.title}</p>
              <div className="space-y-0.5">
                {section.items
                  .filter(item => !item.managerOnly || user?.role === 'Manager')
                  .map(item => (
                    <NavLink key={item.path} to={item.path}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                          isActive
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                        }`
                      }>
                      <item.icon size={17} />
                      {item.name}
                    </NavLink>
                  ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-slate-800">
          <button onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-rose-400 hover:bg-rose-500/10 rounded-lg transition">
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 flex-shrink-0">
          <h1 className="text-lg font-bold text-slate-800 capitalize">
            {location.pathname.substring(1).replace(/-/g, ' ') || 'Dashboard'}
          </h1>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200">
            <span className="relative flex h-2 w-2"><span className="animate-ping absolute h-full w-full rounded-full bg-emerald-400 opacity-75" /><span className="relative rounded-full h-2 w-2 bg-emerald-500" /></span>
            MySQL Connected
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-50">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
