import { SignedIn, SignedOut, useUser } from '@clerk/clerk-expo'
import { Link, useRouter } from 'expo-router'
import { Alert, FlatList, Image, TouchableOpacity, RefreshControl, Text, View } from 'react-native'
import { SignOutButton } from '@/components/SignOutButton'
import { useTransactions } from "../../hooks/useTransactions";
import { useEffect, useState } from 'react'
import PageLoader from '@/components/PageLoader';
import { styles } from '../../assets/styles/home.styles';
import { Ionicons } from "@expo/vector-icons";
import { BalanceCard } from '@/components/BalanceCard';
import { TransactionItem } from "@/components/TransactionItem";
import NoTransactionsFound from "@/components/NoTransactionsFound";
import { useLocalSearchParams } from 'expo-router';

// const CATEGORIES = [
//   { id: "food", name: "Food & Drinks", icon: "fast-food" },
//   { id: "shopping", name: "Shopping", icon: "cart" },
//   { id: "transportation", name: "Transportation", icon: "car" },
//   { id: "entertainment", name: "Entertainment", icon: "film" },
//   { id: "bills", name: "Bills", icon: "receipt" },
//   { id: "income", name: "Income", icon: "cash" },
//   { id: "other", name: "Other", icon: "ellipsis-horizontal" },
// ];

export const transactionlistscreen=({item})=>{
const router=useRouter();
const {user}=useUser();

  // Use the hook to get the parameters object
  const params = useLocalSearchParams();

  // Destructure the values you passed
  const { projectid ,projectName} = params; 

 const { transactions, summary, deleteTransaction,loadTransactionData } = useTransactions(
    user.id,projectid
  );
 const [title, setTitle] = useState("");
  const [address, setAddress] = useState("");
   const [floors, setFloors] = useState("");
  //const [selectedCategory, setSelectedCategory] = useState("");
  const [isExpense, setIsExpense] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTransactionData();
    setRefreshing(false);
  };

    useEffect(() => {
        loadTransactionData();
  }, [projectid]);

  // if (isLoading && !refreshing) return <PageLoader />;
//console.log(summary);
    const handleDelete = (id) => {
    Alert.alert("Delete Transaction", "Are you sure you want to delete this transaction?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteTransaction(id) },
    ]);
  };
  return (
   
    <View style={styles.container}>
        <View style={styles.content}>
          {/* {HEADER} */}
          <View style={styles.header}>
            {/* {LEFT} */}
            <View style={styles.headerLeft}>
              <Image
                source={require("../../assets/images/logo.png")}
                style={styles.headerLogo}
                resizeMode="contain" />
              <View style={styles.welcomeContainer}>
                <Text style={styles.usernameText}>
                  {projectName}
                </Text>
              </View>
            </View>
            {/* RIGHT */}
            <View style={styles.headerRight}>
              <TouchableOpacity style={styles.addButton} 
                  onPress={() => router.push({
                        pathname: "/create",
                        params: { 
                        projectid
                        }
                    })}
                >
                <Ionicons name="add" size={20} color="#FFF" />
                <Text style={styles.addButtonText}>Add</Text>
              </TouchableOpacity>
              <SignOutButton />
            </View>
          </View>

          <BalanceCard summary={summary} />

          <View style={styles.transactionsHeaderContainer}>
            <Text style={styles.sectionTitle}>Recent Transactions</Text>
          </View>
        </View>

        {/* FlatList is a performant way to render long lists in React Native. */}
        {/* it renders items lazily — only those on the screen. */}
        <FlatList
          style={styles.transactionsList}
          contentContainerStyle={styles.transactionsListContent}
          data={transactions}
          renderItem={({ item }) => <TransactionItem item={item} onDelete={handleDelete} />}
          ListEmptyComponent={<NoTransactionsFound />}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing}  onRefresh={onRefresh} />} />
      </View>
  );

}
export default transactionlistscreen;