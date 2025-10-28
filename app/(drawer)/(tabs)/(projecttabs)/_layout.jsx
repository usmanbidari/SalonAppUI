// app/(drawer)/(tabs)/TransactionList/_layout.js

import { Tabs } from 'expo-router';
import { COLORS } from '../../../../constants/colors';
import { styles } from '../../../../assets/styles/home.styles'; // Import your styles
import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { View, Platform } from 'react-native';

// Use a slightly transparent white for the "mirror" base
const ACTIVE_TAB_BG_COLOR = 'rgba(255, 255, 255, 0.9)'; 
const NEON_SHADOW_COLOR = '#7e30eaff'; // A strong cyan/blue color
const ACTIVE_SHADOW_COLOR = '#000000';
const NEON_PRESS_COLOR = '#92656530'; // Light neon blue with 30% opacity

export default function Layout() {
  return (

    <Tabs
        screenOptions={({ route }) => ({
                headerShown: false, 
                headerTransparent: true,
                tabBarPosition: 'top', 
                
                tabBarPressColor: NEON_PRESS_COLOR,
                
                tabBarActiveTintColor: NEON_SHADOW_COLOR, 
                tabBarInactiveTintColor: COLORS.text,
                tabBarStyle: {
                    backgroundColor: COLORS.background,
                    paddingTop: 10,
                    height: 80,
                    borderBottomWidth: 0, 
                    elevation: 0, 
                },
                
                // 1. STYLING THE TAB CONTAINER (Conditional styling for active tab)
                tabBarItemStyle: {
                    borderRadius: 10, 
                    marginHorizontal: 5, 
                    padding: 0, 
                    
                    // Conditional styles applied to the ACTIVE tab only
                    ... (route.name === 'TransactionList' || route.name === 'materials' 
                         ? { 
                            // Background for the polished look
                            backgroundColor: ACTIVE_TAB_BG_COLOR, 
                            
                            // 2. SHARP SHADOWS FOR POLISHED EFFECT
                            ...Platform.select({
                                ios: {
                                    // Stronger, tighter shadow for a defined edge
                                    shadowColor: NEON_SHADOW_COLOR,
                                    shadowOffset: { width: 1, height: 1 },
                                    shadowOpacity: 0.25,
                                    shadowRadius: 2,
                                    borderWidth: 1, 
                                    borderColor: 'rgba(255, 255, 255, 0.5)',
                                },
                                android: {
                                    // High elevation for a strong lift
                                    elevation: 8, 
                                    // Note: Android elevation always uses black shadow
                                },
                            })
                         }
                         : { 
                            // **************** INACTIVE STYLES (Clean Reset) ****************
                            backgroundColor: 'transparent', 
                            transform: [{ scale: 1 }], 
                            
                            // Reset shadows/borders
                            ...Platform.select({
                                ios: {
                                    shadowOpacity: 0, 
                                    shadowRadius: 0,
                                },
                                android: {
                                    elevation: 0, 
                                    borderWidth: 0, 
                                },
                            }),
                        } 
                    )
                },

                // 3. INDICATOR STYLE: Hiding the line is essential for the floating/polished button look
                tabBarIndicatorStyle: {
                    height: 0, 
                },
                
                tabBarLabelStyle: {
                    fontSize: 12,
                    fontWeight: "bold",
                    marginBottom: 10,
                },
            })}
    >
      <Tabs.Screen
        name="TransactionList" // This will be the route for all.jsx
        options={{
          title: 'Project',
            tabBarIcon:({ color, size}) => <Ionicons name="folder-open-outline"  color={color} size={size}></Ionicons>
        }}
      />
       <Tabs.Screen style={styles.tabcontainer}
            name="materials" options={{
            title:"Material", 
            tabBarIcon:({ color, size}) => <Ionicons name="construct"  color={color} size={size}></Ionicons>
          }}
        >
        </Tabs.Screen>
         <Tabs.Screen name="create" options={{ href: null }} />
        <Tabs.Screen name="EditTransactions" options={{ href: null }} />
        <Tabs.Screen name="CreateMaterialScreen" options={{ href: null }} />
        <Tabs.Screen name="EditMaterialScreen" options={{ href: null }} />
      
    </Tabs>
  );
}