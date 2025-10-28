import { useState, useEffect } from 'react';
import { View, Text, Modal, StyleSheet, TouchableOpacity, TextInput, Alert, Platform } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { COLORS } from '../constants/colors'; // Adjust path as needed
import { Ionicons } from '@expo/vector-icons';
//import { useUser } from '@clerk/clerk-expo'
import { useRouter } from "expo-router";
import { useTransactions } from "@/hooks/useTransactions";
import { API_URL } from "../constants/api";
import CustomDropdown from '../components/CustomDropdown';
import { localStyles } from '../assets/styles/creatematerial.styles';

const router = useRouter();

const NewCategoryModal = ({ visible, onClose, onSave, masterCategoryData, user_id }) => {
    const [categoryName, setCategoryName] = useState('');
    const [parentCategory, setParentCategory] = useState('');
    const [isLoading, setIsLoading] = useState(false);

   const CategoryTypehandleSelect = (item) => {
        setParentCategory(item);
    };
const MasterCategoryType = [
  { label: 'Construction_Material', value: 'Construction_Material' },
  { label: 'Stage', value: 'Stage' },
];
    // Optional: Reset state when the modal opens/closes
    useEffect(() => {
        if (visible) {
            setCategoryName('');
            setParentCategory(''); // Reset to placeholder value
            setIsLoading(false);
        }
    }, [visible]);

    const handleSave = async () => {
        setIsLoading(true);
        try {
           if (!categoryName.trim()) {
                Alert.alert('Error', 'Please enter a category name.');
                return;
            }
            // 3. Check if the placeholder value is selected
            if (!parentCategory) {
                 Alert.alert('Error', 'Please select a Parent Category.');
                 return;
            }
             // 3. Check if the placeholder value is selected
            if (parentCategory=="Select Parent Category") {
                 Alert.alert('Error', 'Please select a Parent Category.');
                 visible=true;
                 return;
            }
      
            const response = await fetch(`${API_URL}/transactions/masterlibrary`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    category: parentCategory.label,
                    categoryitems: categoryName,
                    user_id: user_id,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to create material library");
            }

            Alert.alert("Success", " material library created successfully");
            router.push("/MasterCategoryLibrary");
        } catch (error) {
            Alert.alert("Error", error.message || "Failed to create  material library");
            console.error("Error creating  material library:", error);
        } finally {
            setIsLoading(false);
            // Reset state and close modal
            setCategoryName('');
            setParentCategory('');
            onClose();
        }
    };

    return (
        <Modal
            animationType="slide"
            transparent={false} // Use false for a full-screen slide up effect
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={modalStyles.container}>

                {/* Header */}
                <View style={modalStyles.header}>
                    <TouchableOpacity onPress={onClose} style={modalStyles.closeButton}>
                        <Ionicons name="close" size={28} color={COLORS.text} />
                    </TouchableOpacity>
                    {/* <Text style={modalStyles.title}>Create New Category</Text>
                    <View style={{ width: 28 }} /> Spacer */}
                </View>

                {/* Dropdown (Dynamic Data) */}
                <Text style={modalStyles.label}>Category Type:</Text>
                

                {Platform.OS === "ios" ? (
                        <View style={modalStyles.dropdownContainer}>
                            <View style={{ width: '100%' }}>
                                <CustomDropdown
                                    label="Choose Category Type"
                                    data={MasterCategoryType}
                                    onSelect={CategoryTypehandleSelect}
                                    selectedValue={parentCategory}
                                    width='100%'
                                />
                            </View>
                        </View>
                    ) : (
                        <View style={localStyles.androidpickerWrapper}>
                            <Picker
                                key={`material-picker-${parentCategory ? parentCategory.label : 'null'}`}
                                // 1. Set the current value
                               selectedValue={parentCategory?.label}
                                // 2. Function to update the state on selection
                                onValueChange={(itemValue, itemIndex) => {
                                    if (itemValue) {
                                        setParentCategory({ label: itemValue });
                                    } else {
                                        setParentCategory(null);
                                    }
                                }
                                }
                                // Styling for the Android button/text
                                style={localStyles.androidpicker}
                                // Optional: Set the mode to show a dialog or standard dropdown (Android only)
                                mode="dropdown"
                            >
                                {/* Map over the data to create options */}
                                <Picker.Item key="placeholder-Category Type" label="-- Select Category Type --" value={null} />
                                {(MasterCategoryType || []).map((item, index) => (
                                    <Picker.Item
                                        key={index}
                                        label={item.label}
                                        value={item.label}
                                    />
                                ))}
                            </Picker>
                        </View>
                    )}

                <View>
                    {/* Input Box */}
                    <Text style={modalStyles.label}>Category Name:</Text>
                    <TextInput
                        style={modalStyles.input}
                        placeholder="e.g., HVAC Materials"
                        placeholderTextColor={COLORS.textLight}
                        value={categoryName}
                        onChangeText={setCategoryName}
                    />
                </View>

                {/* Save Button */}
                <TouchableOpacity style={modalStyles.saveButton} onPress={handleSave}>
                    <Text style={modalStyles.saveButtonText}>Save Category</Text>
                </TouchableOpacity>
            </View>
        </Modal>
    );
};

const modalStyles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 50,
        backgroundColor: COLORS.background, // Use your background color
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    closeButton: {
        padding: 5,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    label: {
        fontSize: 16,
        fontWeight: '500',
        marginTop: 20,
        marginBottom: 8,
        color: COLORS.text,
    },
    pickerWrapper: {
        borderWidth: 1,
        borderColor: COLORS.gray,
        borderRadius: 8,
        height: 200,
        overflow: 'hidden',
        //marginBottom: 15,
        //paddingHorizontal: 20,
        zIndex: 1000, // Ensure it's above other elements
        elevation: 1000, // For Android, though good practice for cross-platform
        color: "rgba(5, 5, 5, 1)",

        borderWidth: 1,
        borderColor: "rgba(18, 6, 6, 1)",
        borderBottomLeftRadius: 10,
        backgroundColor: "rgba(2, 2, 2, 1)",
    },
    picker: {
        height: 198,
        width: '100%',
        backgroundColor: COLORS.white,
        color: 'black'
    },
    input: {
        borderWidth: 1,
        borderColor: COLORS.gray,
        borderRadius: 8,
        padding: 10,
        fontSize: 16,
        height: 50,
        color: COLORS.text,
        backgroundColor: '#fff',
    },
    saveButton: {
        backgroundColor: COLORS.primary, // Use your primary color
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 30,
    },
    saveButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    androidpickerWrapper: {
        // Styles the container/border of the dropdown button
        borderWidth: 1,
        borderColor: '#999',
        borderRadius: 5,
        overflow: 'hidden',
        // Note: Height is less critical here than on iOS
    },
    androidpicker: {
        // Sets the text color and font size for the displayed item on the button
        color: '#000000',
        fontSize: 16,
        height: 50, // Standard height
        // Optional: Set background color here if needed
        backgroundColor: '#ffffff',
    },
     dropdownContainer: {
        // Add a wrapper to control the width/margin
        // width: '90%', 
        alignSelf: 'center',
        marginBottom: 10,
    }
});


export default NewCategoryModal;