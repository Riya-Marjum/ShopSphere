import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { productApi } from '../api/services';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { FALLBACK_PRODUCT_IMAGE, formatCurrency } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    productApi
      .getById(id)
      .then((data) => {
        setProduct(data);
        setQuantity(1);
      })
      .catch((err) => setError(extractErrorMessage(err, 'Product not found.')))
      .finally(() => setLoading(false));
  }, [id]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setAdding(true);
    setError('');
    setSuccess('');
    try {
      await addItem(product.id, quantity);
      setSuccess(`Added ${quantity} × ${product.name} to your cart.`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading product details..." />;

  if (!product) {
    return (
      <div className="space-y-4">
        <AlertBanner type="error" message={error || 'Product not found.'} />
        <Link to="/products" className="btn-secondary">
          ← Back to Products
        </Link>
      </div>
    );
  }

  const inStock = product.stockQuantity > 0;

  return (
    <div className="space-y-6">
      <Link to="/products" className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-700">
        ← Back to Catalog
      </Link>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {success && (
        <AlertBanner
          type="success"
          message={
            <span>
              {success}{' '}
              <Link to="/cart" className="underline font-semibold">
                Go to Cart
              </Link>
            </span>
          }
          onClose={() => setSuccess('')}
        />
      )}

      <div className="card overflow-hidden grid grid-cols-1 lg:grid-cols-2">
        <div className="bg-slate-100 aspect-square lg:aspect-auto">
          <img
            src={product.imageUrl || FALLBACK_PRODUCT_IMAGE}
            alt={product.name}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
            }}
            className="h-full w-full object-cover max-h-[520px]"
          />
        </div>

        <div className="p-6 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {product.categoryName}
              </span>
              <span
                className={`text-sm font-semibold ${
                  inStock ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {inStock ? `${product.stockQuantity} units available` : 'Out of stock'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{product.name}</h1>
            <p className="text-3xl font-bold text-slate-900">{formatCurrency(product.price)}</p>
            <p className="text-slate-600 leading-relaxed">{product.description}</p>
          </div>

          <div className="space-y-4 pt-6 border-t border-slate-200">
            {inStock && (
              <div className="flex items-center gap-4">
                <label htmlFor="quantity" className="text-sm font-medium text-slate-700">
                  Quantity
                </label>
                <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-1.5 text-slate-700 hover:bg-slate-100 rounded-l-lg"
                  >
                    −
                  </button>
                  <input
                    id="quantity"
                    type="number"
                    min="1"
                    max={product.stockQuantity}
                    value={quantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (Number.isNaN(val)) return;
                      setQuantity(Math.max(1, Math.min(product.stockQuantity, val)));
                    }}
                    className="w-14 text-center text-sm font-semibold border-x border-slate-300 py-1.5 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stockQuantity, q + 1))}
                    className="px-3 py-1.5 text-slate-700 hover:bg-slate-100 rounded-r-lg"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={!inStock || adding}
                onClick={handleAddToCart}
                className="btn-primary flex-1 sm:flex-none sm:px-8"
              >
                {adding ? 'Adding to Cart...' : inStock ? 'Add to Cart' : 'Unavailable'}
              </button>
              <Link to="/cart" className="btn-secondary">
                View Cart
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
