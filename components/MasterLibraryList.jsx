import { Alert, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../constants/colors";
import { useRouter } from 'expo-router';
// Note: styles from home.styles is no longer explicitly used, only localstyles.

export const MasterLibraryList = ({ item, onDelete }) => {
    const router = useRouter();

    const handlePress = () => {
        router.push({
            pathname: item.path,
            params: { 
                projectid: item.id, // Assuming this is the Category/Library ID
                projectName: item.name // Assuming this is the Category Name
            }
        });
    };

    return (
        // The main container acts as the table row
        <View style={localstyles.tableRow} key={item.id}>
            
            {/* COLUMN 1: CATEGORY NAME (Clickable) */}
            <TouchableOpacity 
                style={localstyles.column1} 
               
            >
                <Text style={localstyles.categoryTitle} numberOfLines={1}>
                    {item.category || 'N/A'}
                </Text>
            </TouchableOpacity>

            {/* COLUMN 2: TOTAL ITEMS/DETAILS */}
            <View style={localstyles.column2}>
                <Text style={localstyles.itemCount}>
                    {item.categoryitems || 0}
                </Text>
            </View>

            {/* COLUMN 3: ACTION BUTTONS (Delete) */}
            <TouchableOpacity 
                style={localstyles.column3}
                onPress={() => onDelete(item.id)}
            >
                <Ionicons 
                    name="trash-outline" 
                    size={20} 
                    color={COLORS.error || 'red'} // Assuming COLORS.error is available
                />
            </TouchableOpacity>
        </View>
    );
};

export const localstyles = StyleSheet.create({
    tableRow: {
        // Defines the overall row structure
        flexDirection: 'row',
        paddingVertical: 12,
        paddingHorizontal: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
        backgroundColor: '#fff',
        alignItems: 'center',
    },
    // COLUMN 1: Category Name (Wider)
    column1: {
        flex: 3, // Takes the largest share of space (e.g., 50%)
        marginRight: 10,
    },
    categoryTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.text,
    },
    // COLUMN 2: Item Count/Details (Centered)
    column2: {
        flex: 1.5, // Takes a moderate share of space
        alignItems: 'center',
    },
    itemCount: {
        fontSize: 15,
        color: COLORS.gray || '#666',
        fontWeight: '500',
        textAlign: 'center',
    },
    // COLUMN 3: Action Button (Smallest column, aligned right)
    column3: {
        flex: 0.5, // Takes the smallest share of space
        alignItems: 'flex-end',
        paddingLeft: 10,
    },
});