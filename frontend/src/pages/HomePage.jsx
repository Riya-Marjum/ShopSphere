import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { categoryApi, productApi } from '../api/services';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [addingId, setAddingId] = useState(null);

  useEffect(() => {
    async function loadStorefront() {
      try {
        const [productData, categoryData] = await Promise.all([
          productApi.list(),
          categoryApi.list(),
        ]);
        setFeaturedProducts(productData.slice(0, 4));
        setCategories(categoryData);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load storefront data.'));
      } finally {
        setLoading(false);
      }
    }
    loadStorefront();
  }, []);

  const handleAddToCart = async (productId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setAddingId(productId);
    setError('');
    setFeedback('');
    try {
      await addItem(productId, 1);
      setFeedback('Item added to your shopping cart.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="space-y-12">
      {/* Hero section */}
      <section className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-800 px-6 py-14 sm:px-12 text-white shadow-lg">
        <div className="max-w-2xl space-y-5">
          <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-200">
            ShopSphere Online Store
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
            Everyday essentials, curated with clean simplicity.
          </h1>
          <p className="text-base sm:text-lg text-slate-200">
            Browse electronics, fashion, workspace gear, books, and fitness essentials backed by real-time stock checks and sandbox checkout.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/products" className="btn-primary !bg-white !text-slate-900 hover:!bg-slate-100">
              Shop All Products
            </Link>
            {!isAuthenticated && (
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-lg border border-white/30 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
              >
                Create Account
              </Link>
            )}
          </div>
        </div>
      </section>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {feedback && <AlertBanner type="success" message={feedback} onClose={() => setFeedback('')} />}

      {loading ? (
        <LoadingSpinner label="Loading storefront..." />
      ) : (
        <>
          {/* Category cards */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">Browse by Category</h2>
              <Link to="/products" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                View all →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  to={`/products?categoryId=${category.id}`}
                  className="card p-4 hover:border-indigo-300 hover:shadow-md transition-all"
                >
                  <p className="font-semibold text-slate-900">{category.name}</p>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                    {category.description || 'Explore products in this category'}
                  </p>
                </Link>
              ))}
            </div>
          </section>

          {/* Featured products */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">Featured Products</h2>
              <Link to="/products" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                See full catalog →
              </Link>
            </div>
            {featuredProducts.length === 0 ? (
              <div className="card p-10 text-center text-slate-500">
                No products are available yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {featuredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={handleAddToCart}
                    adding={addingId === product.id}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
