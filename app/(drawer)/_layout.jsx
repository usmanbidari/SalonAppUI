import { useUser } from "@clerk/clerk-expo";
import { Redirect } from "expo-router";
import { Stack } from "expo-router/stack";
import { GestureHandleRootView } from "react-native-gesture-handler";
import { Drawer } from "expo-router/drawer";
import { Ionicons } from "@expo/vector-icons";
import CustomDrawerContent from "../../components/CustomDrawerContent";
import { View } from 'react-native';
import { styles } from "../../assets/styles/create.styles";
import { COLORS } from "../../constants/colors";

export default function Layout() {
  const { isSignedIn, isLoaded } = useUser();

  if (!isLoaded) return null; // this is for a better ux

  if (!isSignedIn) return <Redirect href={"/sign-in"} />;

  return (
  
   <Drawer style={styles.header}
    drawerContent={CustomDrawerContent}
    screenOptions={{
      drawerHideStatusBarOnOpen:true,
      drawerActiveBackgroundColor:COLORS.primary,
      drawerActiveTintColor:'#fff',
      drawerLabelStyle: { marginLeft:0 },
    }}
   >
    <Drawer.Screen 
      name="(tabs)" 
      options={{ 
        drawerLabel:'Home', 
        headerTitle:'Home', 
         headerShown: false,
        drawerIcon:({ size, color})=> ( 
          <Ionicons name="home-outline" size={size} color={color} /> 
          ),
           }}
          />
      <Drawer.Screen 
      name="MasterLibrary" 
      options={{ 
        drawerLabel:'Master Library', 
        headerTitle:'Master Library', 
         headerShown: false,
        drawerIcon:({ size, color})=> ( 
          <Ionicons name="layers" size={size} color={color} /> 
          ),
           }}
          />
          <Drawer.Screen 
            name="MasterCategoryLibrary" 
              options={{
              title: 'Hidden Details',
              headerShown:false,
              // Set these properties to completely hide the item
              drawerItemStyle: {
                height: 0,
                overflow: 'hidden',
                marginVertical: 0, // Ensure no leftover margin/padding
              }, 
            }}
          />
    {/* <Stack screenOptions={{ headerShown: false }} /> */}
</Drawer>
  );
}