import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { orderApi, paymentApi } from '../api/services';
import { extractErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await orderApi.myOrders();
      setOrders(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load your orders.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handlePayNow = async (order, simulateSuccess) => {
    setBusyOrderId(order.id);
    setError('');
    setFeedback('');
    try {
      if (order.payment?.status === 'FAILED') {
        await paymentApi.initiate(order.id);
      }
      const payment = await paymentApi.verify({
        orderId: order.id,
        simulateSuccess,
        failureReason: simulateSuccess ? null : 'Simulated payment decline from order history',
      });
      await loadOrders();
      if (payment.status === 'SUCCESS') {
        setFeedback(`Payment succeeded for ${order.orderNumber} (Ref: ${payment.transactionReference}).`);
      } else {
        setError(`Payment failed for ${order.orderNumber}.`);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusyOrderId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your order history..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">My Orders</h1>
          <p className="text-sm text-slate-600 mt-1">Track order fulfillment and payment status.</p>
        </div>
        <Link to="/products" className="btn-secondary">
          Continue Shopping
        </Link>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {feedback && <AlertBanner type="success" message={feedback} onClose={() => setFeedback('')} />}

      {orders.length === 0 ? (
        <div className="card p-12 text-center space-y-4">
          <p className="text-lg font-semibold text-slate-800">No orders placed yet</p>
          <p className="text-sm text-slate-500">Once you place an order, it will appear here.</p>
          <Link to="/products" className="btn-primary">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const canRetryPayment =
              order.status !== 'CANCELLED' &&
              order.payment &&
              order.payment.status !== 'SUCCESS';

            return (
              <div key={order.id} className="card p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-bold text-slate-900">{order.orderNumber}</span>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="text-xs text-slate-500">Placed on {formatDateTime(order.createdAt)}</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-lg font-bold text-slate-900">{formatCurrency(order.totalAmount)}</p>
                    <p className="text-xs text-slate-500">
                      Payment: <StatusBadge status={order.payment?.status || 'PENDING'} />
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {order.items?.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm text-slate-700">
                      <span>
                        {item.quantity} × {item.productName}
                      </span>
                      <span className="font-medium text-slate-900">{formatCurrency(item.subtotal)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                  <div className="space-y-1">
                    <p>
                      <span className="font-semibold text-slate-800">Ship to:</span> {order.shippingAddress} ({order.phone})
                    </p>
                    {order.payment?.transactionReference && (
                      <p>
                        <span className="font-semibold text-slate-800">Transaction Ref:</span>{' '}
                        <code>{order.payment.transactionReference}</code>
                      </p>
                    )}
                    {order.payment?.failureReason && (
                      <p className="text-rose-600">
                        <span className="font-semibold">Failure Note:</span> {order.payment.failureReason}
                      </p>
                    )}
                  </div>

                  {canRetryPayment && (
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handlePayNow(order, true)}
                        className="btn-primary !py-1.5 !px-3 !text-xs !bg-emerald-600 hover:!bg-emerald-700"
                      >
                        {busyOrderId === order.id ? 'Processing...' : 'Complete Payment'}
                      </button>
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handlePayNow(order, false)}
                        className="btn-secondary !py-1.5 !px-3 !text-xs text-rose-600 border-rose-200"
                      >
                        Simulate Fail
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
