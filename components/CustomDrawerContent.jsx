import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { DrawerContentScrollView, DrawerItemList } from '@react-navigation/drawer';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';

export default function CustomDrawerContent(props) {
  const router = useRouter();
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const session = await AsyncStorage.getItem('user_session');
        if (session) {
          setUserData(JSON.parse(session));
        }
      } catch (error) {
        console.error('Failed to load user session', error);
      }
    };
    fetchSession();
  }, []);

  const handleSignOut = async () => {
    try {
      await AsyncStorage.removeItem('user_session');
      router.replace('/sign-in');
    } catch (error) {
      console.error('Failed to sign out', error);
    }
  };

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={{ flex: 1 }}>
      {/* User Info Header */}
      <View style={styles.userInfoSection}>
        <View style={styles.avatarContainer}>
          <Ionicons name="person" size={24} color="#FFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.userName} numberOfLines={1}>
            {userData?.fullname || userData?.FullName || 'User'}
          </Text>
          <Text style={styles.userPhone} numberOfLines={1}>
            {userData?.phone || userData?.Phone || ''}
          </Text>
        </View>
      </View>

      {/* Drawer Items */}
      <View style={{ flex: 1, marginTop: 10 }}>
        <DrawerItemList {...props} />
      </View>

      {/* Logout Button */}
      <View style={styles.signOutSection}>
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  userInfoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
    marginBottom: 10,
    gap: 12,
  },
  avatarContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  userPhone: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  signOutSection: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
  },
});