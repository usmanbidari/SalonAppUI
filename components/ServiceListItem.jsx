import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';

export const ServiceListItem = ({ service, isSelected, onPress }) => {
  return (
    <TouchableOpacity 
      style={[styles.card, isSelected && styles.cardSelected]} 
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.contentWrapper}>
        <Text style={styles.serviceName}>{service.name}</Text>
        <Text style={styles.servicePrice}>₹{Number(service.price).toFixed(2)}</Text>
      </View>

      {/* Circle Selection Indicator */}
      <View style={[styles.circle, isSelected && styles.circleSelected]}>
        {isSelected && <View style={styles.circleInner} />}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    margin: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    // Matches the soft shadow from your screenshot
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    height: 100, // Fixed height to maintain square-like aesthetic
    justifyContent: 'space-between'
  },
  cardSelected: {
    borderColor: '#A68975', // Matching the brown theme
    backgroundColor: '#FFFBF8',
  },
  contentWrapper: {
    flex: 1,
  },
  serviceName: { 
    fontSize: 16, 
    fontWeight: '600', 
    color: '#4A3728',
    marginBottom: 4,
  },
  servicePrice: { 
    fontSize: 14, 
    color: '#71717A',
  },
  circle: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleSelected: {
    borderColor: '#A68975',
  },
  circleInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#A68975',
  }
});