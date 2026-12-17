import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { categoryApi, productApi } from '../api/services';
import { extractErrorMessage } from '../api/axiosClient';
import { FALLBACK_PRODUCT_IMAGE, formatCurrency } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';

const INITIAL_FORM = {
  name: '',
  description: '',
  price: '',
  stockQuantity: '',
  imageUrl: '',
  categoryId: '',
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prodData, catData] = await Promise.all([productApi.list(), categoryApi.list()]);
      setProducts(prodData);
      setCategories(catData);
      setForm((prev) => ({
        ...prev,
        categoryId: prev.categoryId || (catData[0]?.id ? String(catData[0].id) : ''),
      }));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load catalog data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const resetForm = () => {
    setEditingId(null);
    setForm({
      ...INITIAL_FORM,
      categoryId: categories[0]?.id ? String(categories[0].id) : '',
    });
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      stockQuantity: String(product.stockQuantity),
      imageUrl: product.imageUrl || '',
      categoryId: String(product.categoryId),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      stockQuantity: parseInt(form.stockQuantity, 10),
      imageUrl: form.imageUrl.trim() || null,
      categoryId: Number(form.categoryId),
    };

    if (!payload.categoryId) {
      setError('Please select a category.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await productApi.update(editingId, payload);
        setFeedback('Product updated successfully.');
      } else {
        await productApi.create(payload);
        setFeedback('New product added to catalog.');
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save product.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setError('');
    setFeedback('');
    try {
      await productApi.remove(product.id);
      setFeedback(`Deleted "${product.name}".`);
      if (editingId === product.id) resetForm();
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete product.'));
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (newCategoryName.trim().length < 2) return;
    setError('');
    setFeedback('');
    try {
      const created = await categoryApi.create({ name: newCategoryName.trim(), description: '' });
      setNewCategoryName('');
      setCategories((prev) => [...prev, created]);
      setForm((prev) => ({ ...prev, categoryId: String(created.id) }));
      setFeedback(`Category "${created.name}" created.`);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading product management..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Manage Products</h1>
          <p className="text-sm text-slate-600 mt-1">Add, update, or remove products in the ShopSphere catalog.</p>
        </div>
        <Link to="/admin" className="btn-secondary">
          ← Back to Dashboard
        </Link>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {feedback && <AlertBanner type="success" message={feedback} onClose={() => setFeedback('')} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <form onSubmit={handleSubmit} className="card p-6 space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? 'Edit Product' : 'Add New Product'}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs font-semibold text-slate-500 hover:text-slate-800">
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Product Name</label>
              <input
                type="text"
                className="input-field"
                value={form.name}
                onChange={updateField('name')}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
              <select
                className="input-field"
                value={form.categoryId}
                onChange={updateField('categoryId')}
                required
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Price (INR)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className="input-field"
                value={form.price}
                onChange={updateField('price')}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Stock Quantity</label>
              <input
                type="number"
                min="0"
                className="input-field"
                value={form.stockQuantity}
                onChange={updateField('stockQuantity')}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Image URL</label>
            <input
              type="url"
              className="input-field"
              placeholder="https://images.unsplash.com/..."
              value={form.imageUrl}
              onChange={updateField('imageUrl')}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              className="input-field"
              value={form.description}
              onChange={updateField('description')}
              required
            />
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} className="btn-secondary">
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Quick add category */}
        <div className="card p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Categories</h2>
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              className="input-field flex-1"
              placeholder="New category..."
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
            />
            <button type="submit" className="btn-secondary">
              Add
            </button>
          </form>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <span
                key={cat.id}
                className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
              >
                {cat.name}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Product table */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-900">All Products ({products.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left font-semibold text-slate-600">Product</th>
                <th className="px-6 py-3 text-left font-semibold text-slate-600">Category</th>
                <th className="px-6 py-3 text-left font-semibold text-slate-600">Price</th>
                <th className="px-6 py-3 text-left font-semibold text-slate-600">Stock</th>
                <th className="px-6 py-3 text-right font-semibold text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={product.imageUrl || FALLBACK_PRODUCT_IMAGE}
                        alt={product.name}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                        }}
                        className="h-10 w-10 rounded-lg object-cover bg-slate-100 shrink-0"
                      />
                      <span className="font-semibold text-slate-900">{product.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-slate-600">{product.categoryName}</td>
                  <td className="px-6 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                    {formatCurrency(product.price)}
                  </td>
                  <td className="px-6 py-3.5">
                    <span
                      className={`font-semibold ${
                        product.stockQuantity > 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {product.stockQuantity}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => startEdit(product)}
                      className="text-indigo-600 hover:text-indigo-800 font-semibold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(product)}
                      className="text-rose-600 hover:text-rose-800 font-semibold"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
