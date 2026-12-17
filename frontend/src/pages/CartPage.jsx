import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { extractErrorMessage } from '../api/axiosClient';
import { FALLBACK_PRODUCT_IMAGE, formatCurrency } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';

export default function CartPage() {
  const { cart, cartLoading, updateItemQuantity, removeItem, clearCart } = useCart();
  const navigate = useNavigate();

  const [busyItemId, setBusyItemId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleQuantityChange = async (item, newQty) => {
    if (newQty < 1) return;
    if (newQty > item.availableStock) {
      setError(`Only ${item.availableStock} unit(s) available for ${item.productName}.`);
      return;
    }
    setBusyItemId(item.id);
    setError('');
    setMessage('');
    try {
      await updateItemQuantity(item.id, newQty);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemove = async (itemId) => {
    setBusyItemId(itemId);
    setError('');
    setMessage('');
    try {
      await removeItem(itemId);
      setMessage('Item removed from cart.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusyItemId(null);
    }
  };

  const handleClear = async () => {
    setError('');
    setMessage('');
    try {
      await clearCart();
      setMessage('Cart cleared.');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (cartLoading) return <LoadingSpinner label="Loading your cart..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Shopping Cart</h1>
          <p className="text-sm text-slate-600 mt-1">
            {cart.totalItems} item(s) currently in your cart.
          </p>
        </div>
        {cart.items.length > 0 && (
          <button type="button" onClick={handleClear} className="btn-secondary text-rose-600 border-rose-200 hover:bg-rose-50">
            Clear Cart
          </button>
        )}
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {message && <AlertBanner type="success" message={message} onClose={() => setMessage('')} />}

      {cart.items.length === 0 ? (
        <div className="card p-12 text-center space-y-4">
          <p className="text-lg font-semibold text-slate-800">Your cart is empty</p>
          <p className="text-sm text-slate-500">Explore our catalog to add items before checking out.</p>
          <Link to="/products" className="btn-primary">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-4">
            {cart.items.map((item) => {
              const busy = busyItemId === item.id;
              return (
                <div key={item.id} className="card p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                  <Link to={`/products/${item.productId}`} className="shrink-0">
                    <img
                      src={item.productImageUrl || FALLBACK_PRODUCT_IMAGE}
                      alt={item.productName}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                      }}
                      className="h-24 w-24 rounded-lg object-cover bg-slate-100"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/products/${item.productId}`}
                      className="font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {item.productName}
                    </Link>
                    <p className="text-sm text-slate-600 mt-0.5">
                      {formatCurrency(item.unitPrice)} each
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Available stock: {item.availableStock}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                    <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                      <button
                        type="button"
                        disabled={busy || item.quantity <= 1}
                        onClick={() => handleQuantityChange(item, item.quantity - 1)}
                        className="px-2.5 py-1 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        −
                      </button>
                      <span className="px-3 py-1 text-sm font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={busy || item.quantity >= item.availableStock}
                        onClick={() => handleQuantityChange(item, item.quantity + 1)}
                        className="px-2.5 py-1 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>

                    <p className="font-bold text-slate-900 w-24 text-right">
                      {formatCurrency(item.subtotal)}
                    </p>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRemove(item.id)}
                      className="text-sm font-medium text-rose-600 hover:text-rose-700"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Summary */}
          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>
            <div className="space-y-2 text-sm text-slate-600">
              <div className="flex justify-between">
                <span>Items ({cart.totalItems})</span>
                <span>{formatCurrency(cart.totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-emerald-700 font-medium">Free</span>
              </div>
            </div>
            <div className="border-t border-slate-200 pt-3 flex justify-between text-base font-bold text-slate-900">
              <span>Total</span>
              <span>{formatCurrency(cart.totalAmount)}</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="btn-primary w-full"
            >
              Proceed to Checkout
            </button>
            <Link to="/products" className="btn-secondary w-full">
              Continue Shopping
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
