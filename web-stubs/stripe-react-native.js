// Web stub for @stripe/stripe-react-native
export const StripeProvider = ({ children }) => children;
export const useStripe = () => ({
  initPaymentSheet: async () => ({ error: null }),
  presentPaymentSheet: async () => ({ error: null }),
  confirmPayment: async () => ({ error: null }),
  createPaymentMethod: async () => ({ error: null, paymentMethod: null }),
  createToken: async () => ({ error: null, token: null }),
});
export const CardField = () => null;
export const CardForm = () => null;
export const ApplePayButton = () => null;
export const GooglePayButton = () => null;
export const AuBECSDebitForm = () => null;
export default {};
