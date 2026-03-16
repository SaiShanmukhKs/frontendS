import React from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingCart, User, Receipt } from 'lucide-react';

// Pages
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import POS from './pages/POS';
import Sales from './pages/Sales';
import Login from './pages/Login';
import Profile from './pages/Profile';
import { AuthProvider, AuthContext } from './context/AuthContext';

const SidebarItem = ({ to, icon: Icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${isActive
        ? 'bg-primary-600/10 text-primary-500 border border-primary-500/20'
        : 'text-slate-400 hover:bg-dark-700 hover:text-slate-200'
        }`}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
      {isActive && (
        <div className="absolute left-0 w-1 h-8 bg-primary-500 rounded-r-full shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
      )}
    </Link>
  );
};

const Navigation = () => {
  return (
    <nav className="w-64 h-screen fixed left-0 top-0 border-r border-dark-700 bg-dark-800/50 backdrop-blur-xl flex flex-col pt-8">
      <div className="px-6 mb-12 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
          <ShoppingCart size={24} className="text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            SuperManage
          </h1>
          <p className="text-xs text-primary-500 font-medium tracking-wider">PRO</p>
        </div>
      </div>

      <div className="flex-1 px-4 space-y-2">
        <SidebarItem to="/" icon={LayoutDashboard} label="Dashboard" />
        <SidebarItem to="/inventory" icon={Package} label="Inventory" />
        <SidebarItem to="/pos" icon={ShoppingCart} label="Point of Sale" />
        <SidebarItem to="/sales" icon={Receipt} label="Sales History" />
      </div>

      <div className="px-4 mb-6">
        <SidebarItem to="/profile" icon={User} label="Profile Settings" />
      </div>

      <div className="p-6 text-sm flex justify-between items-center text-slate-500 border-t border-dark-700/50">
        <span>© 2026 Admin</span>
        <button onClick={() => {
          localStorage.removeItem('token');
          window.location.reload();
        }} className="hover:text-rose-400 transition-colors">
          Logout
        </button>
      </div>
    </nav>
  );
};

const ProtectedRoute = ({ children }) => {
  const { user, loading } = React.useContext(AuthContext);
  if (loading) return <div className="h-screen w-screen flex items-center justify-center bg-dark-900 text-white">Loading Auth...</div>;
  if (!user) return <Navigate to="/login" />;
  return (
    <div className="flex min-h-screen bg-dark-900 text-slate-100">
      <Navigation />
      <main className="flex-1 ml-64 p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/inventory" element={<ProtectedRoute><Inventory /></ProtectedRoute>} />
          <Route path="/pos" element={<ProtectedRoute><POS /></ProtectedRoute>} />
          <Route path="/sales" element={<ProtectedRoute><Sales /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
