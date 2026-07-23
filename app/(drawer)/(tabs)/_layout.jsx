import { Ionicons } from "@expo/vector-icons";
import { DrawerToggleButton } from "@react-navigation/drawer";
import { Redirect, Tabs } from "expo-router";
import { View, ActivityIndicator } from 'react-native';
import { styles } from "../../../assets/styles/drawer.styles";
import { COLORS } from "../../../constants/colors";
import { useSafeAreaInsets, SafeAreaView } from "react-native-safe-area-context";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Layout() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [userRole, setUserRole] = useState('customer');
  const { top } = useSafeAreaInsets();

  useEffect(() => {
    const checkSession = async () => {
      try {
        const session = await AsyncStorage.getItem("user_session");
        if (session) {
          const parsedUser = JSON.parse(session);
          setIsSignedIn(true);

          // Extract role safely (case-insensitive)
          const rawRole = parsedUser?.role || parsedUser?.Role || 'customer';
          setUserRole(String(rawRole).trim().toLowerCase());
        } else {
          setIsSignedIn(false);
        }
      } catch (error) {
        console.error("Error checking session:", error);
        setIsSignedIn(false);
      } finally {
        setIsLoaded(true);
      }
    };

    checkSession();
  }, []);

  if (!isLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background || '#FFF' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!isSignedIn) return <Redirect href={"/sign-in"} />;

  const isStaff = userRole === 'staff';

  return (
    <View style={[styles.tabcontainer, { flex: 1 }]}>
      <Tabs
        screenOptions={{
          headerShown: false,
          headerTransparent: true,
          tabBarActiveTintColor: '#4A3428',
          tabBarInactiveTintColor: '#727272',
          tabBarStyle: {
            height: 80,
            borderTopLeftRadius: 40,
            borderTopRightRadius: 40,
            backgroundColor: COLORS.border,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: "bold",
            marginBottom: 10,
          },
          tabBarIndicatorStyle: {
            backgroundColor: COLORS.primary,
            height: 3,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color, size }) => <Ionicons name="home" color={color} size={size} />,
            // Hide Home tab from bottom bar completely when user is Staff
            href: isStaff ? null : undefined,
          }}
        />
        <Tabs.Screen
          name="AppointmentManagement"
          options={{
            title: "Appointments",
            tabBarIcon: ({ color, size }) => <Ionicons name="calendar" color={color} size={size} />,
          }}
        />
        <Tabs.Screen name="createproject" options={{ href: null }} />
        <Tabs.Screen name="schedule" options={{ href: null }} />
        <Tabs.Screen name="slot-picker" options={{ href: null }} />
      </Tabs>
    </View>
  );
}