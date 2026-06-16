import React from 'react';
import { Link, useNavigate, Outlet } from 'react-router-dom';
import { Search, Upload, CheckCircle, User, BarChart2, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';

const Layout = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100">
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="text-2xl font-black text-indigo-600 flex items-center gap-2 group">
                <div className="bg-indigo-600 p-1.5 rounded-lg text-white group-hover:scale-110 transition-transform">
                  <BarChart2 className="w-6 h-6" />
                </div>
                <span className="tracking-tight">Cost Collective</span>
              </Link>
              <div className="hidden sm:ml-10 sm:flex sm:space-x-8">
                {[
                  { to: '/search', icon: Search, label: 'Search' },
                  { to: '/upload', icon: Upload, label: 'Upload' },
                  { to: '/validate', icon: CheckCircle, label: 'Validate' },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="inline-flex items-center px-1 pt-1 text-sm font-semibold text-slate-500 hover:text-indigo-600 border-b-2 border-transparent hover:border-indigo-600 transition-all"
                  >
                    <item.icon className="w-4 h-4 mr-2" /> {item.label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-6">
              {token ? (
                <>
                  <Link to="/dashboard" className="text-slate-500 hover:text-indigo-600 transition-colors p-2 hover:bg-slate-100 rounded-full">
                    <User className="w-6 h-6" />
                  </Link>
                  <button onClick={logout} className="text-slate-500 hover:text-red-600 transition-colors p-2 hover:bg-red-50 rounded-full">
                    <LogOut className="w-6 h-6" />
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="text-sm font-bold text-slate-600 hover:text-indigo-600 transition-colors">Login</Link>
                  <Link to="/signup" className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all hover:-translate-y-0.5 active:translate-y-0">
                    Join Us
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <motion.main
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
      >
        <Outlet />
      </motion.main>

      <footer className="bg-white border-t border-slate-200 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="text-indigo-600 font-bold mb-4 flex justify-center items-center gap-2">
            <BarChart2 className="w-5 h-5" /> Cost Collective
          </div>
          <div className="text-slate-400 text-sm">
            &copy; {new Date().getFullYear()} Cost Collective. Built by the community, for the community.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
