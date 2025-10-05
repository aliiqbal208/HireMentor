import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Navbar: React.FC = () => {
  const { pathname } = useLocation();

  const linkClass = (path: string) => (
    `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      pathname === path
        ? 'text-white bg-primary-600'
        : 'text-gray-700 hover:text-primary-600 hover:bg-gray-100'
    }`
  );

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between">
          {/* Left: Brand */}
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-primary-600 text-white grid place-items-center font-bold">HM</div>
            <span className="text-lg font-semibold text-gray-900">HireMentor</span>
          </Link>

          {/* Right: Nav links */}
          <nav className="hidden md:flex items-center gap-1">
            <Link to="/" className={linkClass('/')}>Home</Link>
            <Link to="/history" className={linkClass('/history')}>History</Link>
            <Link to="/prompts" className={linkClass('/prompts')}>Prompts</Link>
            <Link to="/roles" className={linkClass('/roles')}>Roles</Link>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
