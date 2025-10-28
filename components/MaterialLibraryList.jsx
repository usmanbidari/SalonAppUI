import {Alert, View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { styles } from "../assets/styles/home.styles";
import { COLORS } from "../constants/colors";
import { formatDate } from "../lib/utils";
import { useRouter } from 'expo-router';


export const MaterialLibraryList = ({ item, onDelete }) => {
  
  const router = useRouter();
  return (
    <View style={styles.transactionCard} key={item.id}>
      <TouchableOpacity style={styles.transactionContent}
        onPress={() => router.push({
              pathname: item.path,
              params: { 
                projectid: item.id,
                projectName:item.name
              }
            })}
        >
        <View style={styles.categoryIconContainer}>
          <Ionicons name={item.icon}  size={22} />
        </View>
        <View style={styles.transactionLeft}>
          <Text style={styles.transactionTitle}>{item.name}</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};