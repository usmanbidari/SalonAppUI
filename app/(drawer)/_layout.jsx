import { Redirect } from "expo-router";
import { Drawer } from "expo-router/drawer";
import { Ionicons } from "@expo/vector-icons";
import CustomDrawerContent from "../../components/CustomDrawerContent";
import { View, ActivityIndicator } from 'react-native';
import { styles } from "../../assets/styles/create.styles";
import { COLORS } from "../../constants/colors";
import { API_URL } from "../../constants/api";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Layout() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [userRole, setUserRole] = useState('customer');

  useEffect(() => {
    const checkSession = async () => {
      try {
        const session = await AsyncStorage.getItem("user_session");
        if (session) {
          const parsedUser = JSON.parse(session);
          setIsSignedIn(true);

          // 🔄 Automatically fetch fresh user profile from backend to catch DB updates (e.g. Admin role change)
          const userPhone = parsedUser?.phone;
          if (userPhone) {
            try {
              const response = await fetch(`${API_URL}/auth/check-phone`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: userPhone })
              });
              const data = await response.json();
              if (response.ok && data.exists && data.user) {
                // Update local storage cache with live DB user object
                await AsyncStorage.setItem("user_session", JSON.stringify(data.user));
                const rawRole = data.user?.role || data.user?.Role || 'customer';
                setUserRole(String(rawRole).trim().toLowerCase());
                setIsLoaded(true);
                return;
              }
            } catch (fetchErr) {
              console.log("Could not sync live session, falling back to cache:", fetchErr);
            }
          }

          // Fallback to cached session data if offline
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

  // Case-insensitive check for Admin
  const isAdmin = userRole === 'admin';

  return (
    <Drawer 
      style={styles.header}
      drawerContent={CustomDrawerContent}
      screenOptions={{
        drawerHideStatusBarOnOpen: true,
        drawerActiveBackgroundColor: COLORS.primary,
        drawerActiveTintColor: '#fff',
        drawerLabelStyle: { marginLeft: 0 },
      }}
    >
      <Drawer.Screen 
        name="(tabs)" 
        options={{ 
          drawerLabel: 'Home', 
          headerTitle: 'Home', 
          headerShown: false,
          drawerIcon: ({ size, color }) => ( 
            <Ionicons name="home-outline" size={size} color={color} /> 
          ),
        }}
      />
      <Drawer.Screen 
        name="MasterLibrary" 
        options={{ 
          drawerLabel: 'Master Library', 
          headerTitle: 'Master Library', 
          headerShown: false,
          drawerIcon: ({ size, color }) => ( 
            <Ionicons name="layers" size={size} color={color} /> 
          ),
          // Completely hide from drawer item list if user is not admin
          drawerItemStyle: isAdmin ? undefined : { display: 'none' },
        }}
      />
      <Drawer.Screen 
        name="StaffDetails" 
        options={{
          title: 'Hidden Details',
          headerShown: false,
          drawerItemStyle: { display: 'none' }, 
        }}
      />
      <Drawer.Screen 
        name="Services" 
        options={{
          title: 'Hidden Details',
          headerShown: false,
          drawerItemStyle: { display: 'none' }, 
        }}
      />
      <Drawer.Screen 
        name="PackageCreation" 
        options={{
          title: 'Hidden Details',
          headerShown: false,
          drawerItemStyle: { display: 'none' }, 
        }}
      />
    </Drawer>
  );
}