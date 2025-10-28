import React from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors'; // Assuming you have a COLORS constant

const SearchBar = ({ searchQuery, onSearch, placeholder = "Search for materials..." }) => {
  return (
    <View style={styles.searchContainer}>
      <Ionicons 
        name="search" 
        size={20} 
        color={COLORS.gray} // Use a gray color for the icon
        style={styles.searchIcon} 
      />
      <TextInput
        style={styles.searchInput}
        placeholder={placeholder}
        value={searchQuery}
        onChangeText={onSearch} // Function passed from parent to update state
        clearButtonMode="while-editing" // iOS only: adds a clear button
        placeholderTextColor={COLORS.gray}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0', // Light gray background for the bar
    borderRadius: 10,
    marginHorizontal: 15,
    marginVertical: 10,
    paddingHorizontal: 10,
    height: 45,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1, // Ensures the input takes up the remaining space
    fontSize: 16,
    color: COLORS.text,
  },
});

export default SearchBar;