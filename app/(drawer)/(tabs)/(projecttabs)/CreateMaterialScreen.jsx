import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, Platform, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from '../../../../assets/styles/create.styles';
import { localStyles } from '../../../../assets/styles/creatematerial.styles';
import { COLORS } from "../../../../constants/colors";
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { API_URL } from "../../../../constants/api";
import { useRouter } from "expo-router";
import { useUser } from "@clerk/clerk-expo";
import { format } from 'date-fns'; // Recommended for date formatting
import { Picker } from '@react-native-picker/picker';
import { UNIT_DATA } from "../../../../constants/dropdownData";
import { useTransactions } from "../../../../hooks/useTransactions";
import CustomDropdown from '../../../../components/CustomDropdown';
import useAppState from '../../../../store/useAppState';

export default function CreateMaterialScreen() {
    const [materialName, setMaterialName] = useState(null);
    const [quantity, setQuantity] = useState('');
    const [stage, setStage] = useState(null);
    const [unit, setUnit] = useState(null);
    const [amount, setAmount] = useState("");
    const [floors, setfloors] = useState(null);
    const [isExpense, setIsExpense] = useState(true);
    const [date, setDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();
    const { user } = useUser();
    const [results, setResults] = useState({}); // Stores results keyed by parameter
    const API_URL = "https://siteestimatorapi.onrender.com/api";

    const projectid = useAppState((state) => state.projectid);

    const MaterialhandleSelect = (item) => {
        setMaterialName(item);
    };

    const UnithandleSelect = (item) => {
        setUnit(item);
    };

    const StagehandleSelect = (item) => {
        setStage(item);
    };

    // Define the list of different parameters you need
    const paramsToFetch = ['Construction_Material', 'Stage'];

    useEffect(() => {
        // 1. Create an array of Promises, one for each API call
        const fetchPromises = paramsToFetch.map(param => fetchData(param));

        // 2. Use Promise.all to run all promises concurrently
        Promise.all(fetchPromises)
            .then(allResults => {
                // 3. Process the results array into a structured object
                const newResults = allResults.reduce((acc, result) => {
                    acc[result.param] = result.data || result.error;
                    return acc;
                }, {});
                setResults(newResults);
            })
            .catch(e => {
                // This catch block handles errors only if ALL promises fail
                console.error("Promise.all failed:", e);
            })
            .finally(() => {
                setIsLoading(false);
            });
    }, []);

    // Your core API fetching function
    const fetchData = async (paramValue) => {
        try {
            const response = await fetch(`${API_URL}/transactions/masterlibrary/${user.id}/category/${paramValue}`);
            if (!response.ok) {
                throw new Error(`Request failed for param: ${paramValue}`);
            }
            const data = await response.json();
            return { param: paramValue, data: data }; // Return both param and data for identification
        } catch (error) {
            console.error('API Error:', error);
            return { param: paramValue, error: error.message };
        }
    };

    // Function to handle the date selection/change
    const handleDateChange = (event, selectedDate) => {
        const currentDate = selectedDate || date;
        if (event.type === 'dismissed' || Platform.OS !== 'ios') {
            setShowDatePicker(false);
        }
        // Update the date state
        if (selectedDate !== undefined) {
            setDate(currentDate);
        }
    };

    // Function to simply open the picker
    const openDatePicker = () => {
        setShowDatePicker(true);
    };

    const handleSave = async () => {
        // Required Fields: Material, Quantity, Amount, Unit, Stage, and Floors (using quantity state for floors)
        const requiredFields = [
            { value: materialName, name: 'Material' },
            { value: quantity, name: 'Quantity' },
            { value: amount, name: 'Amount' },
            { value: unit, name: 'Unit' },
            { value: date, name: 'Transaction Date' }
        ];

        const missingFields = requiredFields.filter(field => !field.value || String(field.value).trim() === '');

        if (missingFields.length > 0) {
            const missingNames = missingFields.map(field => field.name).join(', ');
            Alert.alert(
                'Missing Required Fields',
                `Please fill in the following fields: ${missingNames}.`,
                [{ text: "OK" }]
            );
            return;
        }

        if (projectid == 0 || projectid == null) {
            Alert.alert(
                'Project not selected',
                `Please select the project`,
                [{ text: "OK" }]
            );
            return;
        }
        try {
            const formattedAmount = isExpense ? -Math.abs(parseFloat(amount)) : Math.abs(parseFloat(amount));
            const response = await fetch(`${API_URL}/transactions/materials`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    unit: unit.label,
                    quantity: quantity,
                    material: materialName.label,
                    floors: floors,
                    floorlevel: stage.label,
                    user_id: user.id,
                    amount: formattedAmount,
                    transaction_date: date,
                    project_id: projectid
                }),
            });
            if (!response.ok) {
                const errorData = await response.json();
                console.log(errorData);
                throw new Error(errorData.error || "Failed to create materials");
            }
            else {
                setIsLoading(true);
                setTimeout(() => {
                    setMaterialName(null);
                    setQuantity('');
                    setStage(null);
                    setUnit(null);
                    setAmount("");
                    setfloors(null);
                    setIsExpense(true); // Reset to default type
                    setDate(new Date()); // Reset date to current date
                    setIsLoading(false);
                    Alert.alert('Success', 'Material saved successfully!', [
                        { text: "OK", onPress: () => router.push("/materials") }
                    ]);
                }, 1000);
            }
        }
        catch (error) {
            Alert.alert("Error", error.message || "Failed to create materials");
        }

    };

    return (
        <View style={localStyles.mainContainer}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.push("/materials")}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>New Material</Text>
                <TouchableOpacity
                    style={[styles.saveButtonContainer, isLoading && styles.saveButtonDisabled]}
                    onPress={handleSave}
                    disabled={isLoading}
                >
                    <Text style={styles.saveButton}>{isLoading ? "Saving..." : "Save"}</Text>
                    {!isLoading && <Ionicons name="checkmark" size={18} color={COLORS.primary} />}
                </TouchableOpacity>
            </View>

            {/* <ScrollView contentContainerStyle={{ padding: 20 }} showsVerticalScrollIndicator={false}>
         
         */}
            <KeyboardAwareScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ flexGrow: 1, padding: 20 }}
                enableOnAndroid={true}
                enableAutomaticScroll={true}
            >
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

                {/* Material Dropdown */}
                <View style={{ marginBottom: 20 }}>
                    <Text style={localStyles.inputLabel}>Material</Text>
                    {Platform.OS === "ios" ? (
                        <View style={appStyles.dropdownContainer}>
                            <View style={{ width: '100%' }}>
                                <CustomDropdown
                                    label="Choose Material"
                                    data={results.Construction_Material}
                                    onSelect={MaterialhandleSelect}
                                    selectedValue={materialName}
                                    width='100%'
                                />
                            </View>
                        </View>
                    ) : (
                        <View style={localStyles.androidpickerWrapper}>
                            <Picker
                                key={`material-picker-${materialName ? materialName.label : 'null'}`}
                                // 1. Set the current value
                               selectedValue={materialName?.label}
                                // 2. Function to update the state on selection
                                onValueChange={(itemValue, itemIndex) => {
                                    if (itemValue) {
                                        setMaterialName({ label: itemValue });
                                    } else {
                                        setMaterialName(null);
                                    }
                                }
                                }
                                // Styling for the Android button/text
                                style={localStyles.androidpicker}
                                // Optional: Set the mode to show a dialog or standard dropdown (Android only)
                                mode="dropdown"
                            >
                                {/* Map over the data to create options */}
                                <Picker.Item key="placeholder-material" label="-- Select Material --" value={null} />
                                {(results.Construction_Material || []).map((item, index) => (
                                    <Picker.Item
                                        key={index}
                                        label={item.label}
                                        value={item.label}
                                    />
                                ))}
                            </Picker>
                        </View>
                    )}
                </View>

                {/* Unit and Quantity Row */}
                <View style={localStyles.rowContainer}>
                    {/* Unit Dropdown (Flex: 1) */}
                    <View style={{ flex: 1 }}>
                        <Text style={localStyles.inputLabel}>
                            Unit <Text style={{ color: COLORS.primary }}>*</Text>
                        </Text>
                        {Platform.OS === "ios" ? (
                            <View style={appStyles.dropdownContainer}>
                                <View style={{ width: '100%' }}>
                                    <CustomDropdown
                                        label="Choose Unit"
                                        data={UNIT_DATA}
                                        onSelect={UnithandleSelect}
                                        selectedValue={unit}
                                        width='100%'
                                    />
                                </View>
                            </View>
                        ) : (
                            <View style={localStyles.androidpickerWrapper}>
                                <Picker
                                    key={`unit-picker-${unit ? unit.label : 'null'}`}
                                    // 1. Set the current value
                                    selectedValue={unit?.label}
                                    // 2. Function to update the state on selection
                                    onValueChange={(itemValue, itemIndex) => {
                                        if (itemValue) {
                                            setUnit({ label: itemValue });
                                        } else {
                                            setUnit(null);
                                        }
                                    }
                                    }
                                    // Styling for the Android button/text
                                    style={localStyles.androidpicker}
                                    // Optional: Set the mode to show a dialog or standard dropdown (Android only)
                                    mode="dropdown"
                                >
                                    {/* Map over the data to create options */}
                                    {(UNIT_DATA || []).map((item, index) => (
                                        <Picker.Item
                                            key={index}
                                            label={item.label}
                                            value={item.value}
                                        />
                                    ))}
                                </Picker>
                            </View>
                        )}
                    </View>

                    {/* Quantity(Flex: 1) */}
                    <View style={{ flex: 1 }}>
                        <Text style={localStyles.inputLabel}>Quantity</Text>
                        <TextInput
                            style={localStyles.formField}
                            placeholder="Quantity"
                            placeholderTextColor={COLORS.text}
                            value={quantity}
                            onChangeText={setQuantity}
                            keyboardType="numeric"
                        />
                    </View>
                </View>
                {/* Floors and Floor Level Row */}
                <View style={localStyles.rowContainer}>
                    {/* Unit Dropdown (Flex: 1) */}
                    <View style={{ flex: 1 }}>
                        <Text style={localStyles.inputLabel}>
                            Floors <Text style={{ color: COLORS.primary }}>*</Text>
                        </Text>
                        <TextInput
                            style={localStyles.formField}
                            placeholder="Floors"
                            placeholderTextColor={COLORS.text}
                            value={floors}
                            onChangeText={setfloors}
                            keyboardType="numeric"
                        />
                    </View>

                    {/* Fllor Level Dropdown (Flex: 1) */}
                    <View style={{ flex: 1 }}>
                        <Text style={localStyles.inputLabel}>Stage</Text>
                        {Platform.OS === "ios" ? (
                            <View style={appStyles.dropdownContainer}>
                                <View style={{ width: '100%' }}>
                                    <CustomDropdown
                                        label="Choose Stage"
                                        data={results.Stage}
                                        onSelect={StagehandleSelect}
                                        selectedValue={stage}
                                        width='100%'
                                    />
                                </View>
                            </View>
                        ) : (
                            <View style={localStyles.androidpickerWrapper}>
                                <Picker
                                key={`stage-picker-${stage ? stage.label : 'null'}`}
                                    // 1. Set the current value
                                    selectedValue={stage?.label}
                                    // 2. Function to update the state on selection
                                    onValueChange={(itemValue, itemIndex) => {
                                        // Convert the string value back into the expected object structure
                                        if (itemValue) {
                                            setStage({ label: itemValue });
                                        } else {
                                            setStage(null);
                                        }
                                    }}
                                    // Styling for the Android button/text
                                    style={localStyles.androidpicker}
                                    // Optional: Set the mode to show a dialog or standard dropdown (Android only)
                                    mode="dropdown"
                                >
                                    {/* Map over the data to create options */}
                                    <Picker.Item key="placeholder-Stage" label="-- Select Stage --" value={null} />
                                    {(results.Stage || []).map((item, index) => (
                                        <Picker.Item
                                            key={index}
                                            label={item.label}
                                            value={item.label}
                                        />
                                    ))}
                                </Picker>
                            </View>
                        )}
                    </View>
                </View>
                {/* Date Picker Field */}
                <View style={{ marginBottom: 20 }}>
                    <Text style={localStyles.inputLabel}>Transaction Date</Text>

                    {/* 1. TouchableOpacity: Tap this to OPEN the picker */}
                    <TouchableOpacity
                        style={localStyles.dropdownButton}
                        onPress={openDatePicker}
                    >
                        <Text style={localStyles.dropdownText}>
                            {format(date, 'MMM dd, yyyy')}
                        </Text>
                        <Ionicons name="calendar-outline" size={20} color={COLORS.text} />
                    </TouchableOpacity>

                    {/* 2. DateTimePicker: Only rendered when showDatePicker is true */}
                    {showDatePicker && (
                        <DateTimePicker
                            testID="dateTimePicker"
                            value={date}
                            mode={'date'}
                            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                            onChange={handleDateChange} // Date selection handler
                            style={[styles.inputBackground, { width: '100%', backgroundColor: COLORS.text }]}
                            textColor="white"
                        />
                    )}
                </View>

                {/* </ScrollView> */}
            </KeyboardAwareScrollView>

        </View>
    );
}

const appStyles = StyleSheet.create({

    dropdownContainer: {
        // Add a wrapper to control the width/margin
        // width: '90%', 
        alignSelf: 'center',
        marginBottom: 10,
    }
});

