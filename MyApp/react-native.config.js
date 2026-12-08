/**
 * Razorpay's native SDK is left out of Android builds: the Google Play release
 * sells nothing (PLAN_PURCHASE_ENABLED is false in src/config/env.ts), so the
 * payment SDK isn't shipped or declared. checkout.ts loads it only when its
 * native module exists, so the app works without it.
 *
 * To build with Razorpay again (only where selling with Razorpay is allowed):
 *   MEMO_WITH_RAZORPAY=1 ./gradlew bundleRelease
 */
const withRazorpay = process.env.MEMO_WITH_RAZORPAY === '1';

module.exports = {
  dependencies: withRazorpay ? {} : { 'react-native-razorpay': { platforms: { android: null, ios: null } } },
};
