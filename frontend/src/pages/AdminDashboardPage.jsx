import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api/services';
import { extractErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .dashboard()
      .then(setSummary)
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load admin dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading admin dashboard..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-600 mt-1">Store overview, catalog controls, and order fulfillment.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/admin/products" className="btn-primary">
            Manage Products
          </Link>
          <Link to="/admin/orders" className="btn-secondary">
            Manage Orders
          </Link>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      {summary && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="card p-6">
              <p className="text-sm font-medium text-slate-500">Total Products</p>
              <p className="mt-2 text-4xl font-bold text-slate-900">{summary.totalProducts}</p>
              <Link to="/admin/products" className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                Edit catalog →
              </Link>
            </div>
            <div className="card p-6">
              <p className="text-sm font-medium text-slate-500">Registered Customers</p>
              <p className="mt-2 text-4xl font-bold text-slate-900">{summary.totalCustomers}</p>
              <p className="mt-4 text-xs text-slate-500">Active customer accounts</p>
            </div>
            <div className="card p-6">
              <p className="text-sm font-medium text-slate-500">Total Orders</p>
              <p className="mt-2 text-4xl font-bold text-slate-900">{summary.totalOrders}</p>
              <Link to="/admin/orders" className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                View all orders →
              </Link>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Recent Orders</h2>
              <Link to="/admin/orders" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                Manage all →
              </Link>
            </div>

            {summary.recentOrders.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No orders have been placed yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-6 py-3 text-left font-semibold text-slate-600">Order #</th>
                      <th className="px-6 py-3 text-left font-semibold text-slate-600">Customer</th>
                      <th className="px-6 py-3 text-left font-semibold text-slate-600">Date</th>
                      <th className="px-6 py-3 text-left font-semibold text-slate-600">Amount</th>
                      <th className="px-6 py-3 text-left font-semibold text-slate-600">Payment</th>
                      <th className="px-6 py-3 text-left font-semibold text-slate-600">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {summary.recentOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50">
                        <td className="px-6 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                          {order.orderNumber}
                        </td>
                        <td className="px-6 py-3.5 text-slate-700">{order.customerName}</td>
                        <td className="px-6 py-3.5 text-slate-500 whitespace-nowrap">
                          {formatDateTime(order.createdAt)}
                        </td>
                        <td className="px-6 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                          {formatCurrency(order.totalAmount)}
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge status={order.payment?.status || 'PENDING'} />
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge status={order.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
