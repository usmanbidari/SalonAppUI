import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { DrawerToggleButton } from "@react-navigation/drawer";
import { Redirect, Tabs } from "expo-router";
import { Stack } from "expo-router/stack";
import { GestureHandleRootView } from "react-native-gesture-handler";
import { Header } from "@react-navigation/elements";
import { View } from 'react-native';
import { styles } from "../../../assets/styles/drawer.styles";
import { COLORS } from "../../../constants/colors";
import { useSafeAreaFrame, useSafeAreaInsets } from "react-native-safe-area-context";
import CustomTransparentHeader from "../../../components/CustomTransparentHeader"; // Import the new component
import { SafeAreaView } from 'react-native-safe-area-context';
// import { Provider } from 'react-redux';
// import { store } from '../../redux/store';


export default function Layout() {
  const { isSignedIn, isLoaded } = useUser();
  const { top, bottom } = useSafeAreaInsets();

  if (!isLoaded) return null; // this is for a better ux

  if (!isSignedIn) return <Redirect href={"/sign-in"} />;
// Re-using the custom header for clarity, but you can also define it inline.
function CustomHeaderWithToggle() {
  return (
    <SafeAreaView>
      <View style={{ paddingLeft: 10 }}>
        <DrawerToggleButton />
      </View>
    </SafeAreaView>
  );
}
  return (
     
      <View  style={[
        styles.tabcontainer,
        { paddingTop: top},
      ]}>
   <Tabs tab
      screenOptions={{
        headerShown: false,
        headerTransparent: true,
         tabBarActiveTintColor: '#4A3428', // Your desired active color
        tabBarInactiveTintColor: '#727272', // Your desired inactive color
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
        //  headerLeft: () => <CustomHeaderWithToggle  />,
        // headerTitle: '',     
      }}
      
    >
        <Tabs.Screen style={styles.tabcontainer}
            name="index" options={{
            title:"Home", 
            tabBarIcon:({ color, size}) => <Ionicons name="home"  color={color} size={size}></Ionicons>
          }}
        >
        </Tabs.Screen>
        <Tabs.Screen
            name="profile" options={{
            title:"Profile", 
            tabBarIcon:({ color, size}) => <Ionicons name="person"  color={color} size={size}></Ionicons>
          }}>
        </Tabs.Screen>
        <Tabs.Screen name="createproject" options={{ href: null }} />
        {/* <Tabs.Screen name="create" options={{ href: null }} /> */}
        {/* <Tabs.Screen name="TransactionList"  options={{ href: null }} />
        <Tabs.Screen name="EditTransactions" options={{ href: null }} /> */}
        <Tabs.Screen name="(projecttabs)" options={{ href: null }} />
    </Tabs>
</View>
  );
}