import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api/services';
import { extractErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';

const ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.allOrders();
      setOrders(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load orders.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (order, nextStatus) => {
    if (nextStatus === order.status) return;
    setUpdatingId(order.id);
    setError('');
    setFeedback('');
    try {
      const updated = await adminApi.updateOrderStatus(order.id, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setFeedback(`Order ${order.orderNumber} updated to ${nextStatus}.`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not update order status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading customer orders..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Manage Orders</h1>
          <p className="text-sm text-slate-600 mt-1">Review orders and advance fulfillment status.</p>
        </div>
        <Link to="/admin" className="btn-secondary">
          ← Back to Dashboard
        </Link>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {feedback && <AlertBanner type="success" message={feedback} onClose={() => setFeedback('')} />}

      {orders.length === 0 ? (
        <div className="card p-12 text-center text-slate-500">
          No customer orders found.
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold text-slate-600">Order #</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-600">Customer</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-600">Items</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-600">Total</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-600">Payment</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-600">Status</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-600">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {orders.map((order) => {
                  const locked = order.status === 'CANCELLED' || order.status === 'DELIVERED';
                  return (
                    <tr key={order.id} className="hover:bg-slate-50 align-top">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="font-semibold text-slate-900">{order.orderNumber}</p>
                        <p className="text-xs text-slate-500">{formatDateTime(order.createdAt)}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-slate-900">{order.customerName}</p>
                        <p className="text-xs text-slate-500">{order.customerEmail}</p>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {order.items?.map((item) => (
                          <div key={item.id}>
                            {item.quantity} × {item.productName}
                          </div>
                        ))}
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={order.payment?.status || 'PENDING'} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <select
                          disabled={locked || updatingId === order.id}
                          value={order.status}
                          onChange={(e) => handleStatusChange(order, e.target.value)}
                          className="input-field !py-1.5 !text-xs !w-36 disabled:opacity-60"
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
