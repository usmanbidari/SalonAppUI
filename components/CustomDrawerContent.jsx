import { DrawerContentScrollView, DrawerItem, DrawerItemList } from "@react-navigation/drawer";
import { useRouter } from "expo-router";
import { View, Text } from 'react-native';
import { useUser } from '@clerk/clerk-expo'
import { useSafeAreaFrame, useSafeAreaInsets } from "react-native-safe-area-context";
import { styles } from "../assets/styles/drawer.styles";

export default function CustomDrawerContent(props){
  const router = useRouter();
  const { user } = useUser();
  const { top, bottom } = useSafeAreaInsets();
  const firstLetter = user.primaryEmailAddress?.emailAddress?.[0]?.toUpperCase() ?? '?';

    return(
        <View style={styles.container}>
            <DrawerContentScrollView 
                {...props}
                scrollEnabled={false}
                contentContainerStyle={{ flex: 1 }}
            >
            <View style={styles.header}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{firstLetter}</Text>
                </View>
                <Text style={styles.username}>{user.primaryEmailAddress.emailAddress}</Text>
            </View>
                <DrawerItemList {...props} />
                <DrawerItem label={"Logout"} onPress={()=>router.replace('/')}/>
            </DrawerContentScrollView>
        </View>
    );
}