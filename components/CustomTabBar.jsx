// CustomTabBar.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet,Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors'; // Adjust path

// Define a mirror/glossy gradient for the active tab
const GLOSSY_GRADIENT_COLORS = [
    '#ffffff', // Highlight (top edge of the mirror)
    '#f0f0f0', // Mid-tone
    COLORS.primary + '33', // Slight color tint with transparency
    '#aaaaaa', // Darker reflection (bottom edge)
];
const INACTIVE_COLOR = '#333'; // Dark text color for inactive tabs

const TabItem = ({ name, title, iconName, isFocused, onPress }) => {
    // 1. Determine the icon component
    const IconComponent = ({ color, size }) => (
        <Ionicons name={iconName} color={color} size={size} />
    );

    return (
        <TouchableOpacity 
            onPress={onPress} 
            style={styles.tabButton}
            activeOpacity={0.8}
        >
            {isFocused ? (
                // 2. ACTIVE TAB: Apply the Glossy Gradient
                <LinearGradient
                    colors={GLOSSY_GRADIENT_COLORS}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={styles.activeContainer}
                >
                    <IconComponent color={COLORS.primary} size={24} />
                    <Text style={[styles.tabLabel, { color: COLORS.primary }]}>
                        {title}
                    </Text>
                </LinearGradient>
            ) : (
                // 3. INACTIVE TAB: Standard Look
                <View style={styles.inactiveContainer}>
                    <IconComponent color={INACTIVE_COLOR} size={24} />
                    <Text style={[styles.tabLabel, { color: INACTIVE_COLOR }]}>
                        {title}
                    </Text>
                </View>
            )}
        </TouchableOpacity>
    );
};

export function CustomTabBar({ state, descriptors, navigation }) {
    const activeRouteNames = ['TransactionList', 'materials']; // Only visible tabs
    
    return (
        <View style={styles.tabBar}>
            {state.routes.map((route, index) => {
                if (!activeRouteNames.includes(route.name)) return null;

                const { options } = descriptors[route.key];
                const isFocused = state.index === index;
                const title = options.title !== undefined ? options.title : route.name;
                const iconName = options.tabBarIcon ? options.tabBarIcon({ color: COLORS.text, size: 24 }).props.name : 'alert'; // Extract icon name

                const onPress = () => {
                    const event = navigation.emit({
                        type: 'tabPress',
                        target: route.key,
                        canPreventDefault: true,
                    });

                    if (!isFocused && !event.defaultPrevented) {
                        navigation.navigate(route.name, route.params);
                    }
                };

                return (
                    <TabItem
                        key={route.key}
                        name={route.name}
                        title={title}
                        iconName={iconName}
                        isFocused={isFocused}
                        onPress={onPress}
                    />
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    tabBar: {
        flexDirection: 'row',
        height: 80,
        backgroundColor: COLORS.background, // The background of the entire tab bar
        paddingTop: 10,
        justifyContent: 'space-around',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    tabButton: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 5,
        height: 70, // Slightly less than bar height
    },
    // The key style for the "mirror" look
    activeContainer: {
        width: '90%',
        height: 60,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        // Optional: Add a shadow for lift
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 3 },
                shadowOpacity: 0.1,
                shadowRadius: 5,
            },
            android: {
                elevation: 5,
            },
        }),
    },
    inactiveContainer: {
        width: '90%',
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
    },
    tabLabel: {
        fontSize: 12,
        fontWeight: 'bold',
        marginTop: 2,
    },
});