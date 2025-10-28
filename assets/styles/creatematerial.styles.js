// styles/create.styles.js
import { StyleSheet } from "react-native";
import { COLORS } from "../../constants/colors";
import { Platform } from 'react-native';
import { StatusBar } from "expo-status-bar";

export const localStyles = StyleSheet.create({
mainContainer: { 
        flex: 1, 
        backgroundColor: COLORS.background 
    },
    
    // Custom Header to match the image structure (time on left, icons on right)
    customHeader: {
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
        backgroundColor: COLORS.background,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        alignItems: 'center',
        paddingVertical: 12,
        marginBottom: 10,
    },
    
    // Replicating the form fields style as seen in the image
    formField: {
        backgroundColor: COLORS.card,
        paddingHorizontal: 15,
        paddingVertical: Platform.OS === 'ios' ? 15 : 10, // Adjust height for platform
        borderRadius: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
        fontSize: 16,
        color: COLORS.text,
        marginBottom: 20,
    },
    
    // Style for the label text above inputs
    inputLabel: {
        fontSize: 18,
        color: COLORS.text,
        marginBottom: 8,
        fontWeight: '500',
    },

    // Container for Unit and GST fields (side-by-side)
    rowContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 2,
        gap: 15,
    },

    // Style for the fields that act as dropdowns (Unit, GST, Category)
    dropdownButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: COLORS.card,
        paddingHorizontal: 15,
        paddingVertical: 15,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    
    // HSN/SAC button style
    hsnSacButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.card,
        paddingHorizontal: 15,
        paddingVertical: 15,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
        justifyContent: 'flex-start',
    },
    
    hsnSacText: {
        fontSize: 16,
        color: COLORS.text,
        marginLeft: 10,
    },
    
    // Text style for the dropdown values
    dropdownText: {
        fontSize: 16,
        color: COLORS.text,
        fontWeight: '500',
    },

    // Specific style for the Save button based on image/provided styles
    saveButtonWrapper: {
        padding: 20,
        backgroundColor: COLORS.card, // White background under the button
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    saveButton: {
        backgroundColor: COLORS.primary, // Using primary color from constants
        borderRadius: 10,
        paddingVertical: 16,
        alignItems: 'center',
    },
    saveButtonText: {
        color: COLORS.white,
        fontSize: 18,
        fontWeight: '600',
    },
     pickerWrapper: {
        borderWidth: 1,
        borderColor: '#999',
        borderRadius: 8,
        height: 200, 
        overflow: 'hidden',
        //marginBottom: 15,
        //paddingHorizontal: 20,
        zIndex: 1000, // Ensure it's above other elements
        elevation: 1000, // For Android, though good practice for cross-platform
        color:"rgba(5, 5, 5, 1)",

        borderWidth: 1,
        borderBottomLeftRadius: 10,
        backgroundColor:  COLORS.text,
    },
    picker: {
        height: 198,
        width: '100%',
        backgroundColor: '#ffffff',
        color: 'black'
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
        fontSize: 16,
        height: 50, // Standard height
        backgroundColor: '#ffffff', 
         color: 'black'
    },
});