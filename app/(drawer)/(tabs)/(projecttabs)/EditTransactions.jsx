import { Alert,View, Text, TouchableOpacity, TextInput } from 'react-native';
import { useRouter } from "expo-router";
import { useState, useEffect } from "react"; // Import useEffect
import { useUser } from "@clerk/clerk-expo";
import { API_URL } from "../../../../constants/api";
import { styles } from "../../../../assets/styles/create.styles";
import { COLORS } from "../../../../constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useLocalSearchParams } from 'expo-router';
import { useTransactions } from "../../../../hooks/useTransactions";


const EditTransactionScreen = () => {   
    const router = useRouter();
    const {user}=useUser();
    const [isLoading, setIsLoading] = useState(false);
   
 // Use the hook to get the parameters object
  const params = useLocalSearchParams();

  // Destructure the values you passed
  const { titlename,amountedit,category, id, projectid } = params; 
  
   const { transactions,loadTransactionData } = useTransactions(
        user.id,projectid
      );


  var [isExpense, setIsExpense] = useState(true);
  const [title, setTitle] = useState(titlename);
  const [amount, setAmount] = useState(amountedit);
 
    // Use useEffect to update isExpense when amountedit changes
    useEffect(() => {
      // Ensure amountedit is a number before comparison
      if (amountedit !== undefined) {
        const parsedAmount = parseFloat(amountedit);
        if (!isNaN(parsedAmount)) {
          setIsExpense(parsedAmount <= 0);
        }        
       setAmount(String(Math.abs(parsedAmount))); 
      }
      setTitle(titlename);
    }, [amountedit,titlename]); // This effect runs whenever amountedit changes

    const handleCreate = async () => {

        setIsLoading(true);
        try {

             const parsedAmount = parseFloat(amount);
            if (isNaN(parsedAmount)) {
                Alert.alert("Error", "Please enter a valid amount");
                return;
            }

            const formattedAmount = isExpense ? -Math.abs(parsedAmount) : Math.abs(parsedAmount);

            const response = await fetch(`${API_URL}/transactions/Updatetrans`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                title,
                amount: formattedAmount,
                category: "",
                id:id
              }),
            });

            if (!response.ok) {
              const errorData = await response.json();
              throw new Error(errorData.error || "Failed to create transaction");
            }

            Alert.alert("Success", "Transaction updated successfully");
            router.back();
            loadTransactionData();
        } catch (error) {
            Alert.alert("Error", error.message || "Failed to update transaction");
            console.error("Error updating transaction:", error);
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
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                        <Ionicons name="arrow-back" size={24} color={COLORS.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Edit Transaction</Text>
                    <TouchableOpacity
                        style={[styles.saveButtonContainer, isLoading && styles.saveButtonDisabled]}
                        onPress={handleCreate}
                        disabled={isLoading}
                    >
                        <Text style={styles.saveButton}>{isLoading ? "Updating..." : "Update"}</Text>
                        {!isLoading && <Ionicons name="checkmark" size={18} color={COLORS.primary} />}
                    </TouchableOpacity>
                </View>



                <View style={styles.card}>
                    <View style={styles.typeSelector}>
                        {/* EXPENSE SELECTOR */}
                        <TouchableOpacity
                            style={[styles.typeButton, isExpense && styles.typeButtonActive]}
                            onPress={() => setIsExpense(true)}
                        >
                            <Ionicons
                                name="arrow-down-circle"
                                size={22}
                                color={isExpense ? COLORS.white : COLORS.expense}
                                style={styles.typeIcon}
                            />
                            <Text style={[styles.typeButtonText, isExpense && styles.typeButtonTextActive]}>
                                Expense
                            </Text>
                        </TouchableOpacity>

                        {/* INCOME SELECTOR */}
                        <TouchableOpacity
                            style={[styles.typeButton, !isExpense && styles.typeButtonActive]}
                            onPress={() => setIsExpense(false)}
                        >
                            <Ionicons
                                name="arrow-up-circle"
                                size={22}
                                color={!isExpense ? COLORS.white : COLORS.income}
                                style={styles.typeIcon}
                            />
                            <Text style={[styles.typeButtonText, !isExpense && styles.typeButtonTextActive]}>
                                Income
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* AMOUNT CONTAINER */}
                    <View style={styles.amountContainer}>
                        <Text style={styles.currencySymbol}>₹</Text>
                        <TextInput
                            style={styles.amountInput}
                            placeholder="0.00"
                            placeholderTextColor={COLORS.textLight}
                            value={amount}
                            onChangeText={setAmount}
                            keyboardType="numeric"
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
                            placeholder="Transaction Title"
                            placeholderTextColor={COLORS.textLight}
                            value={title}
                            onChangeText={setTitle}
                        />
                    </View>

                </View>



            </View>
        </KeyboardAwareScrollView>
    )
}

export default EditTransactionScreen;