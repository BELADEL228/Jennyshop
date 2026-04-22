import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";

export const PayPalButton = ({ amount, currency, onSuccess, onError }) => {
  const initialOptions = {
    clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID,
    currency: currency,
    intent: "capture",
  };

  const createOrder = async () => {
    try {
      const response = await fetch('/api/paypal/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, currency })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to create order');
      return data.id;
    } catch (err) {
      onError(err);
      throw err;
    }
  };

  const onApprove = async (data, actions) => {
    // La capture se fait côté serveur, ici on valide juste
    onSuccess(data);
  };

  return (
    <PayPalScriptProvider options={initialOptions}>
      <PayPalButtons
        createOrder={createOrder}
        onApprove={onApprove}
        onError={onError}
        style={{ layout: "horizontal" }}
      />
    </PayPalScriptProvider>
  );
};