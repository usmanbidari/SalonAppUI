import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { styles } from "../assets/styles/home.styles";
import { COLORS } from "../constants/colors";
import { formatDate } from "../lib/utils";
import { MaterialscreenformatDate } from "../lib/utils";
import { useRouter } from 'expo-router';


export const MaterialTransactions = ({ item, onDelete }) => {
  const isIncome = parseFloat(item.amount) > 0;
 // const iconName = CATEGORY_ICONS[item.category] || "pricetag-outline";
  const router = useRouter();
  return (
    <View style={styles.transactionCard} key={item.id}>
      <TouchableOpacity style={styles.transactionContent}
        onPress={() => router.push({
            pathname: "/EditMaterialScreen",
            params: { 
                    editunit: item.unit,
                    editquantity: item.quantity,
                    editmaterial: item.material,
                    editfloors: item.floors,
                    editfloorlevel: item.floorlevel,
                    edituser_id: item.user_id,
                    editamount: item.amount,
                    edittransaction_date: item.transaction_date,
                    editproject_id: item.project_id,
                    editid: item.id
            }
          })}
        >
        {/* <View style={styles.categoryIconContainer}>
          <Ionicons name={iconName} size={22} color={isIncome ? COLORS.income : COLORS.expense} />
        </View> */}
        <View style={styles.floorStageContainer}>
          <Text style={styles.transactionSubtitle}>Floor: {item.floors}</Text>
          <Text style={styles.transactionSubtitle}>Stage: {item.floorlevel}</Text>
        </View>
        <View style={styles.materialQuantityContainer}>
          <Text style={styles.transactionTitle}>{item.material}</Text>
          <Text style={styles.transactionTitle}>{item.quantity} {item.unit}</Text>
        </View>
        <View style={styles.transactionRight}>
          <Text
            style={[styles.transactionAmount, { color: isIncome }]}
          >
           ₹{Math.abs(parseFloat(item.amount)).toFixed(2)}
          </Text>
          <Text style={styles.transactionDate}>{MaterialscreenformatDate(item.transaction_date)}</Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity style={styles.deleteButton} onPress={() => onDelete(item.id)}>
        <Ionicons name="trash-outline" size={20} color={COLORS.expense} />
      </TouchableOpacity>
    </View>
  );
};