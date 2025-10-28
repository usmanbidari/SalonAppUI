import { SignedIn, SignedOut, useUser } from '@clerk/clerk-expo'
import { Link, useRouter } from 'expo-router'
import { Alert, FlatList, Image, TouchableOpacity, RefreshControl, Text, View } from 'react-native'
import { SignOutButton } from '@/components/SignOutButton'
import { useTransactions } from "../../../../hooks/useTransactions";
import { useEffect, useState } from 'react'
import PageLoader from '@/components/PageLoader';
import { styles } from '../../../../assets/styles/home.styles';
import { Ionicons } from "@expo/vector-icons";
import { BalanceCard } from '@/components/BalanceCard';
import { MaterialTransactions } from "@/components/MaterialTransactions";
import NoTransactionsFound from "@/components/NoTransactionsFound";
import { COLORS } from "../../../../constants/colors";
import useAppState from '../../../../store/useAppState';
import { API_URL } from "../../../../constants/api";

export const materials = ({ item }) => {
  const router = useRouter();
  const { user } = useUser();

  const projectid = useAppState((state) => state.projectid);

  const { materialsummary, materialsummaryData, materiallist, materialTransactionData, isLoading, deletematerialbyid } = useTransactions(
    user.id, projectid
  );

  // 2. Derived State
  const summary = materialsummary;
  // const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await materialTransactionData();
    setRefreshing(false);
  };

  useEffect(() => {
    materialTransactionData();
  }, [projectid]);

  //console.log(summary);
  const handleDelete = (id) => {
    console.log(id);
    Alert.alert("Delete Transaction", "Are you sure you want to delete this transaction?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deletematerialbyid(id) },
    ]);
  };
  return (

    <View style={styles.container}>
      <View style={styles.content}>
        {/* {HEADER} */}
        <View style={styles.header}>
          {/* {LEFT} */}
          <View style={styles.headerLeft}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color={COLORS.text} />
            </TouchableOpacity>
            {/* <View style={styles.welcomeContainer}>
                <Text style={styles.usernameText}>
                  {""}
                </Text>
              </View> */}
          </View>
          {/* RIGHT */}
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.addButton}
              onPress={() => router.push({
                pathname: "/CreateMaterialScreen",
                params: {
                  projectid
                }
              })}
            >
              <Ionicons name="add" size={20} color="#FFF" />
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>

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
        data={materiallist}
        renderItem={({ item }) => <MaterialTransactions item={item} onDelete={handleDelete} />}
        ListEmptyComponent={<NoTransactionsFound />}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} />
    </View>
  );

}
export default materials;