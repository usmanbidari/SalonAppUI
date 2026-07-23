import { useRouter } from 'expo-router'
import { Text, TextInput, TouchableOpacity, View, Image, ActivityIndicator, Platform } from 'react-native'
import React, { useState } from 'react'
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view"
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Notifications from 'expo-notifications'
import * as Device from 'expo-device'
import Constants, { ExecutionEnvironment } from 'expo-constants'
import { styles } from "../../assets/styles/auth.styles"
import { Ionicons } from "@expo/vector-icons"
import { COLORS } from "../../constants/colors"
import { API_URL } from "../../constants/api"

// Detect whether the app is running in Expo Go client
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// Helper to register device for Expo Push Notifications
async function registerForPushNotificationsAsync(userId) {
  if (!Device.isDevice) return null;

  // ⚠️ SDK 53+: Remote notifications are disabled in Expo Go on Android.
  // We log a friendly warning and return early without throwing errors.
  if (isExpoGo) {
    console.warn('[Push] Running in Expo Go: Skipping remote push token registration. Use a development build to test remote notifications.');
    return null;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') return null;

    const token = (await Notifications.getExpoPushTokenAsync()).data;

    // Send token to backend DB for this user
    if (userId && token) {
      await fetch(`${API_URL}/user/update-push-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, pushToken: token }),
      });
    }

    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: COLORS.primary || '#4A3728',
      });
    }

    return token;
  } catch (error) {
    console.error('Error registering push token on auth:', error);
    return null;
  }
}

export default function MobileAuthScreen() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Form states
  const [phoneNumber, setPhoneNumber] = useState('');
  
  // Signup extra fields toggle state
  const [isRegistering, setIsRegistering] = useState(false);
  const [fullName, setFullName] = useState('');
  const [emailAddress, setEmailAddress] = useState('');

  // Handle phone number verification & registration flow
  const handleAuthSubmit = async () => {
    const cleanPhone = phoneNumber.trim();

    // 10-digit validation check
    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(cleanPhone)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      if (!isRegistering) {
        // Step 1: Check if mobile number exists in database
        const checkResponse = await fetch(`${API_URL}/auth/check-phone`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: cleanPhone })
        });

        const checkData = await checkResponse.json();

        if (checkResponse.ok && checkData.exists) {
          // User exists -> Save session to AsyncStorage
          await AsyncStorage.setItem('user_session', JSON.stringify(checkData.user));
          
          // 🔔 Register Device Push Token for Logged-In User
          const userId = checkData.user?.id || checkData.user?.ID;
          if (userId) {
            await registerForPushNotificationsAsync(userId);
          }

          router.replace('/');
        } else {
          // User does not exist -> Prompt for full name & optional email to sign up
          setIsRegistering(true);
        }
      } else {
        // Step 2: Complete Registration for new user
        if (!fullName.trim()) {
          setError("Please enter your full name.");
          setIsLoading(false);
          return;
        }

        const registerResponse = await fetch(`${API_URL}/auth/register-phone`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: fullName.trim(),
            phone: cleanPhone,
            email: emailAddress.trim() || null // Optional email
          })
        });

        const registerData = await registerResponse.json();

        if (registerResponse.ok && registerData.success) {
          // Registered & Logged in successfully -> Save session
          await AsyncStorage.setItem('user_session', JSON.stringify(registerData.user));

          // 🔔 Register Device Push Token for Newly Registered User
          const userId = registerData.user?.id || registerData.user?.ID;
          if (userId) {
            await registerForPushNotificationsAsync(userId);
          }

          router.replace('/');
        } else {
          throw new Error(registerData.error || 'Failed to create account.');
        }
      }
    } catch (err) {
      setError(err.message || "An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ flexGrow: 1 }}
      enableOnAndroid={true}
      enableAutomaticScroll={true}
      extraScrollHeight={30}
    >
      <View style={styles.container}>
        <Image source={require("../../assets/images/revenue-i4.png")} style={styles.illustration} />
        <Text style={styles.title}>
          {isRegistering ? "Complete Your Profile" : "Welcome"}
        </Text>

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={20} color={COLORS.expense} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => setError("")}>
              <Ionicons name="close" size={20} color={COLORS.textLight} />
            </TouchableOpacity>
          </View>
        ) : null}

        {isRegistering && (
          <TextInput
            style={[styles.input, error && styles.errorInput]}
            value={fullName}
            placeholder="Enter full name"
            placeholderTextColor="#9A8478"
            onChangeText={setFullName}
          />
        )}

        <TextInput
          style={[styles.input, error && styles.errorInput]}
          autoCapitalize="none"
          value={phoneNumber}
          placeholder="Enter 10-digit mobile number"
          placeholderTextColor="#9A8478"
          keyboardType="phone-pad"
          maxLength={10}
          onChangeText={setPhoneNumber}
        />

        {isRegistering && (
          <TextInput
            style={[styles.input, error && styles.errorInput]}
            autoCapitalize="none"
            value={emailAddress}
            placeholder="Enter email id (Optional)"
            placeholderTextColor="#9A8478"
            keyboardType="email-address"
            onChangeText={setEmailAddress}
          />
        )}

        <TouchableOpacity 
          style={[styles.button, isLoading && { opacity: 0.7 }]} 
          onPress={handleAuthSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.buttonText}>
              {isRegistering ? "Sign Up & Continue" : "Continue"}
            </Text>
          )}
        </TouchableOpacity>

        {isRegistering && (
          <TouchableOpacity 
            style={{ marginTop: 15, alignItems: 'center' }} 
            onPress={() => { setIsRegistering(false); setError(""); }}
          >
            <Text style={{ color: COLORS.textLight, fontSize: 13 }}>
              Already have an account? <Text style={{ color: COLORS.primary, fontWeight: 'bold' }}>Sign in</Text>
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAwareScrollView>
  );
}