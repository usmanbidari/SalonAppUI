import {
  View,
  Text,
  Alert,
  TouchableOpacity,
  TextInput,
  ActivityIndicatorBase,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useUser } from "@clerk/clerk-expo";
import { useState } from "react";
import { API_URL } from "../../constants/api";
import { styles } from "../../assets/styles/create.styles";
import { COLORS } from "../../constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { Label } from "@react-navigation/elements";

const CATEGORIES = [
  { id: "food", name: "Food & Drinks", icon: "fast-food" },
  { id: "shopping", name: "Shopping", icon: "cart" },
  { id: "transportation", name: "Transportation", icon: "car" },
  { id: "entertainment", name: "Entertainment", icon: "film" },
  { id: "bills", name: "Bills", icon: "receipt" },
  { id: "income", name: "Income", icon: "cash" },
  { id: "other", name: "Other", icon: "ellipsis-horizontal" },
];

const createprojectscreen=()=>{
const router=useRouter();
const {user}=useUser();

 const [title, setTitle] = useState("");
  const [address, setAddress] = useState("");
   const [floors, setFloors] = useState("");
  //const [selectedCategory, setSelectedCategory] = useState("");
  const [isExpense, setIsExpense] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

   const handleCreate = async () => {
    // validations
    if (!title.trim()) return Alert.alert("Error", "Please enter a project title");
    // if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
    //   Alert.alert("Error", "Please enter a valid amount");
    //   return;
    // }


    setIsLoading(true);
    try {
      // Format the amount (negative for expenses, positive for income)
console.log(JSON.stringify({
          user_id: user.id,
          name:title,
          address,
          floors,          
        }));
      const response = await fetch(`${API_URL}/transactions/project`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: user.id,
          name:title,
          address,
          floors,          
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.log(errorData);
        throw new Error(errorData.error || "Failed to create project");
      }

      Alert.alert("Success", "Project created successfully");
      router.back();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to create project");
      console.error("Error creating project:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
     <KeyboardAwareScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ flexGrow: 1 }}
      enableOnAndroid={true}
      enableAutomaticScroll={true}
    >
        <View style={styles.container}>
                {/* HEADER */}
                <View style={styles.header}>
                  <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.text} />
                  </TouchableOpacity>
                  <Text style={styles.headerTitle}>New Transaction</Text>
                  <TouchableOpacity
                    style={[styles.saveButtonContainer, isLoading && styles.saveButtonDisabled]}
                    onPress={handleCreate}
                    disabled={isLoading}
                  >
                    <Text style={styles.saveButton}>{isLoading ? "Saving..." : "Save"}</Text>
                    {!isLoading && <Ionicons name="checkmark" size={18} color={COLORS.primary} />}
                  </TouchableOpacity>
                </View>
        
                <View style={styles.card}>
                  <View style={styles.typeSelector}>
                   
        
                    
                  </View>
        
                  {/* INPUT CONTAINER */}
                  <View style={styles.inputContainer}>
                    <Ionicons
                      name="create-outline"
                      size={22}
                      color={COLORS.textLight}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Project Title"
                      placeholderTextColor={COLORS.textLight}
                      value={title}
                      onChangeText={setTitle}
                    />
                  </View>

                   {/* INPUT CONTAINER */}
                  <View style={styles.inputContainer}>
                    <Ionicons
                      name="create-outline"
                      size={22}
                      color={COLORS.textLight}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Address"
                      placeholderTextColor={COLORS.textLight}
                      value={address}
                      onChangeText={setAddress}
                    />
                  </View>

                   {/* INPUT CONTAINER */}
                  <View style={styles.inputContainer}>
                    <Ionicons
                      name="create-outline"
                      size={22}
                      color={COLORS.textLight}
                      style={styles.inputIcon}
                    />
                    
                    <TextInput
                      style={styles.input}
                      placeholder="Floors"
                      placeholderTextColor={COLORS.textLight}
                      value={floors}
                      onChangeText={setFloors}
                    />
                  </View>
        
                 
                </View>
        
                {isLoading && (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                  </View>
                )}
              </View>
    </KeyboardAwareScrollView>
  );

}
export default createprojectscreen;