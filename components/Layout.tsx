
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { User } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  user: User | null;
  onLogout: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, user, onLogout }) => {
  const location = useLocation();

  if (!user) return <>{children}</>;

  const adminNav = [
    { path: '/', label: 'Painel Geral', icon: '📊' },
    { path: '/clientes', label: 'Meus Clientes', icon: '👥' },
  ];

  const clientNav = [
    { path: '/', label: 'Minhas Guias', icon: '📄' },
  ];

  const navItems = user.role === 'admin' ? adminNav : clientNav;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar / Mobile Nav */}
      <aside className="w-full md:w-72 bg-white border-r border-slate-200 flex-shrink-0 flex flex-col safe-top">
        <div className="p-8 text-center border-b border-slate-50 hidden md:block">
          <div className="inline-block text-left">
            <h1 className="text-3xl font-logo-main text-black leading-none uppercase">DAMIAN</h1>
            <div className="flex items-center gap-2 -mt-1">
              <div className="h-[1px] bg-slate-200 flex-grow"></div>
              <span className="font-logo-script text-lg">Assessoria Contábil</span>
              <div className="h-[1px] bg-slate-200 flex-grow"></div>
            </div>
          </div>
        </div>
        
        {/* Mobile Header Branding */}
        <div className="md:hidden p-6 flex justify-between items-center border-b border-slate-100">
           <h1 className="text-2xl font-logo-main text-black uppercase">DAMIAN</h1>
           <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white text-xs font-bold">D</div>
        </div>

        <nav className="mt-4 md:mt-8 px-4 space-y-2 flex-grow">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-5 py-4 rounded-2xl transition-all ${
                location.pathname === item.path 
                ? 'bg-black text-white shadow-xl shadow-slate-200' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-black'
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className="font-bold text-xs uppercase tracking-widest">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-6 mb-safe-bottom">
          <div className="bg-slate-50 rounded-3xl p-5 mb-4 border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center font-bold text-sm">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-slate-800 truncate">{user.name}</p>
                <p className="text-[9px] text-slate-400 uppercase font-black tracking-tighter">
                  {user.role === 'admin' ? 'Gestor' : 'Cliente'}
                </p>
              </div>
            </div>
          </div>
          <button 
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 text-rose-500 hover:bg-rose-50 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-colors"
          >
            Sair do Portal
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-12 overflow-y-auto custom-scroll safe-top">
        <header className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">
              {navItems.find(i => i.path === location.pathname)?.label || 'Portal'}
            </h2>
            <p className="text-slate-400 text-sm font-medium">DAMIAN Assessoria Contábil</p>
          </div>
        </header>
        <div className="safe-bottom">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
