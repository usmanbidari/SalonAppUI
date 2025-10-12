import {Alert, View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { styles } from "../assets/styles/home.styles";
import { COLORS } from "../constants/colors";
import { formatDate } from "../lib/utils";
import { useRouter } from 'expo-router';


export const ProjectListItems = ({ item, onDelete }) => {
  const isIncome = parseFloat(item.income) > 0;
  const isexpense = parseFloat(item.expenses) > 0;
 // const iconName = CATEGORY_ICONS[item.category] || "pricetag-outline";
  const router = useRouter();
  return (
    <View style={styles.transactionCard} key={item.id}>
      <TouchableOpacity style={styles.transactionContent}
      onPress={() => router.push({
            pathname: "/TransactionList",
            params: { 
              projectid: item.id,
              projectName:item.name
            }
          })}
        >
        {/* <View style={styles.categoryIconContainer}>
          <Ionicons name={iconName} size={22} color={isIncome ? COLORS.income : COLORS.expense} />
        </View> */}
        <View style={styles.transactionLeft}>
          <Text style={styles.transactionTitle}>{item.name}</Text>
          <Text style={styles.transactionCategory}>{item.address}</Text>
        </View>
        <View style={styles.transactionRight}>
          <Text
            style={[styles.transactionAmount, { color: isIncome ? COLORS.income : COLORS.income }]}
          >
            {isIncome ? "+" : "-"}₹{Math.abs(parseFloat(item.income)).toFixed(2)}
          </Text>
           <Text
            style={[styles.transactionAmount, { color: isexpense ? COLORS.expense : COLORS.expense }]}
          >
            {isexpense ? "+" : "-"}₹{Math.abs(parseFloat(item.expenses)).toFixed(2)}
          </Text>
        </View>
      </TouchableOpacity>
      {/* <TouchableOpacity style={styles.deleteButton} onPress={() => onDelete(item.id)}>
        <Ionicons name="trash-outline" size={20} color={COLORS.expense} />
      </TouchableOpacity> */}
    </View>
  );
};