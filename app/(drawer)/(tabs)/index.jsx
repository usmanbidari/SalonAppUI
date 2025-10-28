import { useUser } from '@clerk/clerk-expo'
import { useRouter } from 'expo-router'
import { Alert, FlatList, Image, TouchableOpacity, RefreshControl, Text, View } from 'react-native'
import { SignOutButton } from '@/components/SignOutButton'
import { useTransactions } from "../../../hooks/useTransactions";
import { useEffect, useState } from 'react'
import PageLoader from '@/components/PageLoader';
import { styles } from '../../../assets/styles/home.styles';
import { Ionicons } from "@expo/vector-icons";
import NoTransactionsFound from "@/components/NoTransactionsFound";
import { ProjectListItems } from "@/components/ProjectListItems";
import { useNavigation } from '@react-navigation/native';

export default function Page() {
  const { user } = useUser()
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
const navigation = useNavigation();
  const { transactions, summary, isLoading, loadData, deleteTransaction, projectlist } = useTransactions(
    user.id
  );

  const onRefresh = async () => {
    setRefreshing(false);
    await loadData();
    setRefreshing(false);
  };

    useEffect(() => {
    loadData();
  }, [loadData]);
//console.log(projectlist)
  const handleDelete = (id) => {
    Alert.alert("Delete Transaction", "Are you sure you want to delete this transaction?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteTransaction(id) },
    ]);
  };

  if (isLoading && !refreshing) return <PageLoader />;

  return (
    <View style={styles.container}>
        <View style={styles.content}>
     {/* {HEADER} */}
          <View style={styles.header}>
            {/* {LEFT} */}
            <View style={styles.headerLeft}>
              <TouchableOpacity 
                            style={styles.menuButton} // You may need to define this style
                            onPress={() => navigation.toggleDrawer()}
                        >
                            <Ionicons name="menu" size={28} color="#000" />
                        </TouchableOpacity>
              <Image
                source={require("../../../assets/images/logo.png")}
                style={styles.headerLogo}
                resizeMode="contain" />
              <View style={styles.welcomeContainer}>
                <Text style={styles.welcomeText}>Welcome,</Text>
                <Text style={styles.usernameText}>
                  {user?.emailAddresses[0]?.emailAddress.split("@")[0]}
                </Text>
              </View>
            </View>
            {/* RIGHT */}
            <View style={styles.headerRight}>
              <TouchableOpacity style={styles.addButton} onPress={() => router.push("/createproject")}>
                <Ionicons name="add" size={20} color="#FFF" />
                <Text style={styles.addButtonText}>Add Projects</Text>
              </TouchableOpacity>
              <SignOutButton />
            </View> 
        </View>
      </View>
    <FlatList
          style={styles.transactionsList}
          contentContainerStyle={styles.transactionsListContent}
          data={projectlist}
          renderItem={({ item }) => <ProjectListItems item={item} onDelete={handleDelete} />}
          ListEmptyComponent={<NoTransactionsFound />}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} />
    </View>


  )
}