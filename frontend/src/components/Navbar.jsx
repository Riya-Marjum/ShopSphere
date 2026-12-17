import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart, resetLocalCart } = useCart();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    resetLocalCart();
    setMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-indigo-600' : 'text-slate-600 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-lg shadow-sm">
            S
          </span>
          <span className="text-xl font-bold tracking-tight text-slate-900">
            Shop<span className="text-indigo-600">Sphere</span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-6">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/products" className={navLinkClass}>
            Products
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/cart" className={navLinkClass}>
                Cart
                {cart.totalItems > 0 && (
                  <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white">
                    {cart.totalItems}
                  </span>
                )}
              </NavLink>
              <NavLink to="/orders" className={navLinkClass}>
                My Orders
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-900 leading-tight">{user?.name}</p>
                <p className="text-xs text-slate-500">{user?.role}</p>
              </div>
              <button type="button" onClick={handleLogout} className="btn-secondary !py-2 !px-3.5">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary !py-2 !px-3.5">
                Login
              </Link>
              <Link to="/register" className="btn-primary !py-2 !px-3.5">
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center rounded-lg border border-slate-300 p-2 text-slate-700"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            {menuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile navigation panel */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2.5">
            <NavLink to="/" end onClick={() => setMenuOpen(false)} className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/products" onClick={() => setMenuOpen(false)} className={navLinkClass}>
              Products
            </NavLink>
            {isAuthenticated && (
              <>
                <NavLink to="/cart" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                  Cart ({cart.totalItems})
                </NavLink>
                <NavLink to="/orders" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                  My Orders
                </NavLink>
              </>
            )}
            {isAdmin && (
              <NavLink to="/admin" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                Admin Dashboard
              </NavLink>
            )}
          </div>
          <div className="border-t border-slate-200 pt-3 flex items-center gap-2">
            {isAuthenticated ? (
              <button type="button" onClick={handleLogout} className="btn-secondary w-full">
                Logout ({user?.name})
              </button>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary flex-1">
                  Login
                </Link>
                <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary flex-1">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
