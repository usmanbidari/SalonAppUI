import { Slot } from "expo-router";
import { ClerkProvider } from "@clerk/clerk-expo";
import SafeScreen from "@/components/SafeScreen";
import { StatusBar } from "expo-status-bar";
import { tokenCache } from '@clerk/clerk-expo/token-cache';
import Constants from 'expo-constants';


// Read the key from the 'extra' field of the Expo config
const CLERK_PUBLISHABLE_KEY = Constants.expoConfig?.extra?.clerkPublishableKey;

// Optional: Add a check for debugging (helpful during development)
if (!CLERK_PUBLISHABLE_KEY) {
  throw new Error('Clerk Publishable Key is missing. Check EAS secrets and app.config.js.');
}
export default function RootLayout() {
  return (
      // <ClerkProvider tokenCache={tokenCache}>
        <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY}>
      <SafeScreen>
        <Slot />
      </SafeScreen>
      <StatusBar style="dark" />
    </ClerkProvider>
  )
}
