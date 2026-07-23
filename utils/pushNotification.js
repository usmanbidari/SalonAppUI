import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { API_URL } from '@/constants/api';

// Configure foreground notification presentation
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Registers current physical device for push notifications
 * and uploads token to backend for Admin/Staff/Client users.
 */
export async function registerForPushNotificationsAsync(userId) {
  let token = null;

  if (!Device.isDevice) {
    console.log('Push notifications require a physical device.');
    return null;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Push notification permission denied.');
      return null;
    }

    // Get Expo Push Token
    token = (await Notifications.getExpoPushTokenAsync()).data;

    // Send token to backend to update user's expopushtoken column
    if (userId && token) {
      await fetch(`${API_URL}/user/update-push-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, pushToken: token }),
      });
    }
  } catch (error) {
    console.error('Error registering for push notifications:', error);
  }

  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#4A3728',
    });
  }

  return token;
}

/**
 * Triggers immediate local notification on current customer's phone
 */
export async function triggerLocalCustomerNotification(appointmentId, date, time) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🎉 Appointment Confirmed!',
        body: `Booking #${appointmentId} set for ${date} at ${time}.`,
        sound: 'default',
      },
      trigger: null, // Displays instantly
    });
  } catch (error) {
    console.error('Local notification error:', error);
  }
}