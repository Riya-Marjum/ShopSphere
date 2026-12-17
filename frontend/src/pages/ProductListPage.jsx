import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { categoryApi, productApi } from '../api/services';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';

export default function ProductListPage() {
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('categoryId') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [addingId, setAddingId] = useState(null);

  useEffect(() => {
    categoryApi.list().then(setCategories).catch(() => {});
  }, []);

  const loadProducts = useCallback(async (searchValue, categoryIdValue) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (searchValue.trim()) params.search = searchValue.trim();
      if (categoryIdValue) params.categoryId = categoryIdValue;
      const data = await productApi.list(params);
      setProducts(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch products.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const querySearch = searchParams.get('search') || '';
    const queryCat = searchParams.get('categoryId') || '';
    setSearchInput(querySearch);
    setSelectedCategory(queryCat);
    loadProducts(querySearch, queryCat);
  }, [searchParams, loadProducts]);

  const applyFilters = (e) => {
    e.preventDefault();
    const next = {};
    if (searchInput.trim()) next.search = searchInput.trim();
    if (selectedCategory) next.categoryId = selectedCategory;
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchInput('');
    setSelectedCategory('');
    setSearchParams({});
  };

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
      setFeedback('Product added to your cart.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Product Catalog</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search by name or narrow results by category.
          </p>
        </div>
        <p className="text-sm font-medium text-slate-500">
          {loading ? 'Loading...' : `${products.length} product(s) found`}
        </p>
      </div>

      {/* Filters */}
      <form onSubmit={applyFilters} className="card p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          className="input-field flex-1"
          placeholder="Search products by name..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select
          className="input-field sm:w-56"
          value={selectedCategory}
          onChange={(e) => {
            const value = e.target.value;
            setSelectedCategory(value);
            const next = {};
            if (searchInput.trim()) next.search = searchInput.trim();
            if (value) next.categoryId = value;
            setSearchParams(next);
          }}
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary">
            Search
          </button>
          <button type="button" onClick={resetFilters} className="btn-secondary">
            Reset
          </button>
        </div>
      </form>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {feedback && <AlertBanner type="success" message={feedback} onClose={() => setFeedback('')} />}

      {loading ? (
        <LoadingSpinner label="Fetching products..." />
      ) : products.length === 0 ? (
        <div className="card p-12 text-center space-y-2">
          <p className="text-lg font-semibold text-slate-800">No matching products found</p>
          <p className="text-sm text-slate-500">Try clearing your search or choosing a different category.</p>
          <button type="button" onClick={resetFilters} className="btn-secondary mt-3">
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={handleAddToCart}
              adding={addingId === product.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
