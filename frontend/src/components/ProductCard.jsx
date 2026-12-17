import { Link } from 'react-router-dom';
import { FALLBACK_PRODUCT_IMAGE, formatCurrency } from '../utils/formatters';

export default function ProductCard({ product, onAddToCart, adding }) {
  const inStock = product.stockQuantity > 0;

  return (
    <div className="card overflow-hidden flex flex-col hover:shadow-md transition-shadow">
      <Link to={`/products/${product.id}`} className="block aspect-[4/3] bg-slate-100 overflow-hidden">
        <img
          src={product.imageUrl || FALLBACK_PRODUCT_IMAGE}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
          }}
          className="h-full w-full object-cover hover:scale-105 transition-transform duration-300"
        />
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            {product.categoryName}
          </span>
          <span
            className={`text-xs font-medium ${
              inStock ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {inStock ? `${product.stockQuantity} in stock` : 'Out of stock'}
          </span>
        </div>

        <Link
          to={`/products/${product.id}`}
          className="text-base font-semibold text-slate-900 hover:text-indigo-600 line-clamp-1"
        >
          {product.name}
        </Link>

        <p className="mt-1 text-sm text-slate-600 line-clamp-2 flex-1">
          {product.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <span className="text-lg font-bold text-slate-900">
            {formatCurrency(product.price)}
          </span>
          <div className="flex items-center gap-2">
            <Link to={`/products/${product.id}`} className="btn-secondary !px-3 !py-1.5 !text-xs">
              View
            </Link>
            {onAddToCart && (
              <button
                type="button"
                disabled={!inStock || adding}
                onClick={() => onAddToCart(product.id)}
                className="btn-primary !px-3 !py-1.5 !text-xs"
              >
                {adding ? 'Adding...' : 'Add'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
