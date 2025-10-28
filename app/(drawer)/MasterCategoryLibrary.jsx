import { useUser } from '@clerk/clerk-expo'
import { useRouter } from 'expo-router'
import { Alert, FlatList, TextInput, TouchableOpacity, RefreshControl, Text, View } from 'react-native'
import { useEffect, useState } from 'react'
import { styles } from '../../assets/styles/create.styles';
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import NoTransactionsFound from "@/components/NoTransactionsFound";
import { MasterLibraryList } from "@/components/MasterLibraryList";
import { SafeAreaView } from 'react-native-safe-area-context'; // Import SafeAreaView
import SearchBar from '@/components/SearchBar';
import NewCategoryModal from '@/components/NewCategoryModal';
import { useTransactions } from "@/hooks/useTransactions";

export default function MasterCategoryLibrary() {
  const API_URL = "https://siteestimatorapi.onrender.com/api";
  const { user } = useUser()
  const router = useRouter();
  // 🌟 FIX: DECLARE THE MODAL STATE HERE
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [masterCategoryData, setMasterCategoryData] = useState([]);
  const [masterlibraryData, setMasterLibrary] = useState([]);
  const [results, setResults] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { materialibrarylistloadData,masterlibrary,deletemateriallibrarybyid } = useTransactions(
      user.id
    );

  const onRefresh = async () => {
    setRefreshing(true);
    await materialibrarylistloadData();
    setRefreshing(false);
  }; 
   useEffect(() => {
    materialibrarylistloadData(); 
  }, [user.id]); 


  const handleNewCategorySave = (newCategoryData) => {
    console.log('New Category Saved:', newCategoryData);

    Alert.alert("Success", `Category "${newCategoryData.name}" saved! Parent: ${newCategoryData.parent}`);
  };

  const handleDelete = (id) => {
    Alert.alert("Delete Transaction", "Are you sure you want to delete this transaction?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deletemateriallibrarybyid(id) },
    ]);
  };

  // 💡 NEW STATE FOR SEARCH QUERY
  const [searchQuery, setSearchQuery] = useState('');
  const dataToFilter = masterlibrary || [];
  const filteredData = dataToFilter.filter(item =>
    (item.categoryTitle || item.categoryitems || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (

    <View style={styles.container}>
      {/* Wrap your header content with SafeAreaView */}
      <SafeAreaView style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Master Category Library</Text>
        <TouchableOpacity>
        </TouchableOpacity>
        <View style={styles.searchContainer}>

        </View>
      </SafeAreaView>
      <SearchBar
        searchQuery={searchQuery}
        onSearch={setSearchQuery}
      />
      <TouchableOpacity
        style={[styles.saveButtonContainer, styles.newCategoryButtonContainer]}
        onPress={() => setIsModalVisible(true)} // Open the modal
      >
        <Text style={styles.saveButton}> + New Category</Text>
      </TouchableOpacity>
      <NewCategoryModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)} // Function to close the modal
        onSave={handleNewCategorySave}
        masterCategoryData={results.Construction_Material || []}        // Function to handle the saved data
        user_id={user.id}
      ></NewCategoryModal>

      <FlatList
        style={styles.transactionsList}
        contentContainerStyle={styles.transactionsListContent}
        // 💡 Use the filtered data for the list
        data={filteredData}
        keyExtractor={(item, index) => (item?.id?.toString() ?? `fallback-${index}`)}
        renderItem={({ item }) => <MasterLibraryList item={item} onDelete={handleDelete} />}
        ListEmptyComponent={<NoTransactionsFound />}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}  />}
      />
    </View>

  )
}