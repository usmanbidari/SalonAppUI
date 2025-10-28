import { useUser } from '@clerk/clerk-expo'
import { useRouter } from 'expo-router'
import { Alert, FlatList, Image, TouchableOpacity, RefreshControl, Text, View } from 'react-native'
import { SignOutButton } from '@/components/SignOutButton'
import { useTransactions } from "../../hooks/useTransactions";
import { useEffect, useState } from 'react'
import { styles } from '../../assets/styles/create.styles';
import { COLORS } from "../../constants/colors";
import { Ionicons } from "@expo/vector-icons";
import NoTransactionsFound from "@/components/NoTransactionsFound";
import { ProjectListItems } from "@/components/ProjectListItems";
import { MaterialLibraryList } from "@/components/MaterialLibraryList";
import { SafeAreaView } from 'react-native-safe-area-context'; // Import SafeAreaView

// --- Static Data for the FlatList ---
const STATIC_PROJECT_DATA = [
  { id: '1', name: 'Material Library', icon: "library", path:"" },
  { id: '2', name: 'Material Category Library', icon: "book", path:"/MasterCategoryLibrary" },
];

export default function MasterLibrary() {
  const { user } = useUser()
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const { transactions, summary, isLoading, loadData, deleteTransaction, projectlist } = useTransactions(
    user.id
  );

  const handleDelete = (id) => {
    Alert.alert("Delete Transaction", "Are you sure you want to delete this transaction?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteTransaction(id) },
    ]);
  };

  const onRefresh = () => {
    setRefreshing(true);
    // Simulate a network request delay for refresh
    setTimeout(() => {
      console.log('Static data refreshed!');
      setRefreshing(false);
    }, 1500);
  };

  return (

    <View style={styles.container}>
         {/* Wrap your header content with SafeAreaView */}
      <SafeAreaView style={styles.header}>
           <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Library Management</Text>
          <TouchableOpacity>
          </TouchableOpacity>
      </SafeAreaView>
    <FlatList
        style={styles.transactionsList}
        contentContainerStyle={styles.transactionsListContent}
        data={STATIC_PROJECT_DATA} // Use the static array
        keyExtractor={(item) => item.id} // Added keyExtractor for performance
        renderItem={({ item }) => <MaterialLibraryList item={item} onDelete={handleDelete} />}
        ListEmptyComponent={<NoTransactionsFound />} // Will only show if STATIC_PROJECT_DATA is empty
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      />
  
    </View>

  )
}