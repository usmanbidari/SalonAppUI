import { View, Text } from "react-native";
import { styles } from "../assets/styles/home.styles";

export const StaffListItem = ({ staff }) => {
  return (
    <View style={styles.transactionCard}>
      <View style={styles.transactionContent}>
        <View style={styles.transactionLeft}>
          <Text style={styles.transactionTitle}>{staff.fullname || "Unnamed"}</Text>
        </View>
      </View>
    </View>
  );
};