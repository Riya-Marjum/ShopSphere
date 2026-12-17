import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-sm text-slate-600">
          <span className="font-semibold text-slate-900">ShopSphere</span> — Java Spring Boot &amp; React E-Commerce Project
        </div>
        <div className="flex items-center gap-5 text-sm text-slate-500">
          <Link to="/products" className="hover:text-slate-900">
            Catalog
          </Link>
          <Link to="/cart" className="hover:text-slate-900">
            Cart
          </Link>
          <Link to="/orders" className="hover:text-slate-900">
            Orders
          </Link>
        </div>
      </div>
    </footer>
  );
}
