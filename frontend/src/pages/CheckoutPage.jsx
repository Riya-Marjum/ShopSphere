import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { orderApi, paymentApi } from '../api/services';
import { extractErrorMessage } from '../api/axiosClient';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/formatters';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';

export default function CheckoutPage() {
  const { cart, refreshCart } = useCart();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);
  const [paymentInfo, setPaymentInfo] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (shippingAddress.trim().length < 10) {
      setError('Shipping address must be at least 10 characters long.');
      return;
    }
    if (!/^[0-9+\-\s]{7,20}$/.test(phone.trim())) {
      setError('Please enter a valid phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await orderApi.place({
        shippingAddress: shippingAddress.trim(),
        phone: phone.trim(),
      });
      setPlacedOrder(order);
      setPaymentInfo(order.payment || null);
      await refreshCart();
      setSuccess(`Order ${order.orderNumber} created! Complete sandbox payment below.`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not place order.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSandboxPayment = async (simulateSuccess) => {
    if (!placedOrder) return;
    setProcessingPayment(true);
    setError('');
    setSuccess('');
    try {
      // Ensure payment record is reset to PENDING if retrying after failure
      if (paymentInfo?.status === 'FAILED') {
        await paymentApi.initiate(placedOrder.id);
      }

      const result = await paymentApi.verify({
        orderId: placedOrder.id,
        simulateSuccess,
        failureReason: simulateSuccess ? null : 'User simulated a declined sandbox transaction',
      });
      setPaymentInfo(result);

      const refreshedOrder = await orderApi.getById(placedOrder.id);
      setPlacedOrder(refreshedOrder);

      if (result.status === 'SUCCESS') {
        setSuccess(
          `Payment successful! Transaction Ref: ${result.transactionReference}. Order is now CONFIRMED.`
        );
      } else {
        setError(`Payment failed: ${result.failureReason || 'Sandbox payment declined.'} You can retry below.`);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Payment processing failed.'));
    } finally {
      setProcessingPayment(false);
    }
  };

  if (!placedOrder && cart.items.length === 0) {
    return (
      <div className="card p-12 text-center space-y-4 max-w-xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-900">Nothing to checkout</h1>
        <p className="text-sm text-slate-600">Add items to your cart before proceeding to checkout.</p>
        <Link to="/products" className="btn-primary">
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Checkout</h1>
        <p className="text-sm text-slate-600 mt-1">
          {placedOrder ? 'Step 2: Complete sandbox payment' : 'Step 1: Enter shipping details and place your order'}
        </p>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />}

      {!placedOrder ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <form onSubmit={handlePlaceOrder} className="card p-6 space-y-4 lg:col-span-2">
            <h2 className="text-lg font-bold text-slate-900">Shipping Information</h2>

            <div>
              <label htmlFor="address" className="block text-sm font-medium text-slate-700 mb-1">
                Full Shipping Address
              </label>
              <textarea
                id="address"
                rows={4}
                className="input-field"
                placeholder="House/Flat No, Street, City, State, Postal Code"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-slate-700 mb-1">
                Contact Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                className="input-field"
                placeholder="e.g., 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <div className="pt-2 flex gap-3">
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Placing Order...' : `Place Order (${formatCurrency(cart.totalAmount)})`}
              </button>
              <Link to="/cart" className="btn-secondary">
                Back to Cart
              </Link>
            </div>
          </form>

          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Cart Summary</h2>
            <div className="divide-y divide-slate-100">
              {cart.items.map((item) => (
                <div key={item.id} className="py-2.5 flex justify-between gap-2 text-sm">
                  <span className="text-slate-700 truncate">
                    {item.quantity} × {item.productName}
                  </span>
                  <span className="font-semibold text-slate-900 shrink-0">
                    {formatCurrency(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-200 pt-3 flex justify-between font-bold text-slate-900">
              <span>Total Payable</span>
              <span>{formatCurrency(cart.totalAmount)}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">Order Details</h2>
              <StatusBadge status={placedOrder.status} />
            </div>
            <div className="text-sm space-y-2 text-slate-700">
              <p>
                <span className="font-semibold text-slate-900">Order ID:</span>{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5">{placedOrder.orderNumber}</code>
              </p>
              <p>
                <span className="font-semibold text-slate-900">Shipping Address:</span>{' '}
                {placedOrder.shippingAddress}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Phone:</span> {placedOrder.phone}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Amount:</span>{' '}
                {formatCurrency(placedOrder.totalAmount)}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-3 space-y-1.5">
              {placedOrder.items?.map((item) => (
                <div key={item.id} className="flex justify-between text-sm text-slate-600">
                  <span>
                    {item.quantity} × {item.productName}
                  </span>
                  <span className="font-medium text-slate-900">{formatCurrency(item.subtotal)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">Payment Sandbox</h2>
              <StatusBadge status={paymentInfo?.status || 'PENDING'} />
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 space-y-1.5">
              <p>
                <span className="font-semibold">Provider:</span>{' '}
                {paymentInfo?.provider || 'RAZORPAY_MOCK'}
              </p>
              <p>
                <span className="font-semibold">Gateway Order Ref:</span>{' '}
                <code className="text-xs">{paymentInfo?.gatewayOrderId || '—'}</code>
              </p>
              {paymentInfo?.transactionReference && (
                <p>
                  <span className="font-semibold">Transaction Ref:</span>{' '}
                  <code className="text-xs">{paymentInfo.transactionReference}</code>
                </p>
              )}
              {paymentInfo?.mockMode !== false && (
                <p className="text-xs text-slate-500 pt-1">
                  Running in safe mock sandbox mode (no real card details or API keys required).
                  Set <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> to use Razorpay Test Mode.
                </p>
              )}
            </div>

            {paymentInfo?.status === 'SUCCESS' ? (
              <div className="space-y-3">
                <p className="text-sm text-emerald-700 font-medium">
                  Your payment has been recorded and your order is confirmed.
                </p>
                <button type="button" onClick={() => navigate('/orders')} className="btn-primary w-full">
                  View My Orders
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-slate-600">
                  Simulate a payment gateway response to test both success and failure handling:
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    disabled={processingPayment}
                    onClick={() => handleSandboxPayment(true)}
                    className="btn-primary flex-1 !bg-emerald-600 hover:!bg-emerald-700"
                  >
                    {processingPayment ? 'Processing...' : 'Simulate Payment Success'}
                  </button>
                  <button
                    type="button"
                    disabled={processingPayment}
                    onClick={() => handleSandboxPayment(false)}
                    className="btn-danger flex-1"
                  >
                    {processingPayment ? 'Processing...' : 'Simulate Payment Failure'}
                  </button>
                </div>
                <Link to="/orders" className="btn-secondary w-full">
                  Pay Later from My Orders
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
