import { useLocalSearchParams, useRouter } from 'expo-router';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '@/constants/colors';
import { useMemo } from 'react';

export default function ScheduleScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();

  // Primitive strings to check and parse cleanly
  const pkgStr = typeof params.selectedPackages === 'string' ? params.selectedPackages : '';
  const srvStr = typeof params.selectedServices === 'string' ? params.selectedServices : '';

  // Derive selected packages and services directly from route parameters so they clear instantly when reset
  const selectedPackages = useMemo(() => {
    if (!pkgStr) return [];
    try { return JSON.parse(pkgStr); } catch (e) { return []; }
  }, [pkgStr]);

  const selectedServices = useMemo(() => {
    if (!srvStr) return [];
    try { return JSON.parse(srvStr); } catch (e) { return []; }
  }, [srvStr]);

  // Calculate Total Duration & Itemized Pricing across Packages and Individual Services
  let totalDuration = 0;
  let totalOriginalPrice = 0;
  let totalFinalPrice = 0;

  // Process Packages
  selectedPackages.forEach(pkg => {
    totalDuration += Number(pkg.totalduration || 0);
    const pkgOriginal = pkg.items ? pkg.items.reduce((sum, i) => sum + Number(i.price || 0), 0) : 0;
    const pkgFinal = Number(pkg.packageprice || 0);
    totalOriginalPrice += pkgOriginal;
    totalFinalPrice += pkgFinal;
  });

  // Process Individual Services
  selectedServices.forEach(srv => {
    totalDuration += Number(srv.duration || 0);
    const srvPrice = Number(srv.price || 0);
    totalOriginalPrice += srvPrice;
    totalFinalPrice += srvPrice;
  });

  const totalSavings = totalOriginalPrice - totalFinalPrice;

  // Header dynamic height computation
  const headerTopPadding = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? 12 : 0);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" transparent={true} />
      
      {/* UNIVERSAL DYNAMIC HEADER */}
      <View style={[styles.header, { paddingTop: headerTopPadding }]}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.back()}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color="#4A3728" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>Appointment & Summary</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView 
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 90 }]} 
        showsVerticalScrollIndicator={false}
      >
        {/* Unified Scheduling & Constraint Notice */}
        <View style={styles.infoBox}>
          <Ionicons name="time-outline" size={20} color={COLORS.primary} />
          <Text style={styles.infoText}>
            Packages require contiguous slots or smooth sequential back-to-back staff scheduling. Total session duration is {totalDuration} mins.
          </Text>
        </View>

        {/* Selected Packages Section */}
        {selectedPackages.length > 0 && (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionHeading}>Selected Packages</Text>
            {selectedPackages.map((pkg, idx) => {
              const pkgOriginal = pkg.items ? pkg.items.reduce((sum, i) => sum + Number(i.price || 0), 0) : 0;
              const pkgFinal = Number(pkg.packageprice || 0);
              return (
                <View key={`sched_pkg_${idx}`} style={styles.itemCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{pkg.name}</Text>
                    <Text style={styles.itemSubText}>
                      Includes: {pkg.items?.map(i => i.name).join(', ')}
                    </Text>
                    <Text style={styles.itemDuration}>{pkg.totalduration || 0} mins • Unified Session</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    {pkgOriginal > pkgFinal && (
                      <Text style={styles.crossedPrice}>₹{pkgOriginal.toFixed(2)}</Text>
                    )}
                    <Text style={styles.itemPrice}>₹{pkgFinal.toFixed(2)}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Selected Individual Services Section */}
        {selectedServices.length > 0 && (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionHeading}>Selected Individual Services</Text>
            {selectedServices.map((srv, idx) => (
              <View key={`sched_srv_${idx}`} style={styles.itemCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{srv.name}</Text>
                  <Text style={styles.itemDuration}>{srv.duration} mins</Text>
                </View>
                <Text style={styles.itemPrice}>₹{Number(srv.price).toFixed(2)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Transparent Bill & Proportional Commission Notice */}
        <View style={styles.billSummaryCard}>
          <Text style={styles.billTitle}>Billing & Commission Summary</Text>
          
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Total Actual Services Value</Text>
            <Text style={styles.billValueClean}>₹{totalOriginalPrice.toFixed(2)}</Text>
          </View>

          {totalSavings > 0 && (
            <View style={styles.billRow}>
              <Text style={[styles.billLabel, { color: '#27ae60', fontWeight: '600' }]}>Bundle Discount / Savings</Text>
              <Text style={[styles.billValue, { color: '#27ae60' }]}>-₹{totalSavings.toFixed(2)}</Text>
            </View>
          )}

          <View style={[styles.billRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Final Payable Amount</Text>
            <Text style={styles.totalValue}>₹{totalFinalPrice.toFixed(2)}</Text>
          </View>

          <Text style={styles.commissionNote}>
            * Staff commissions for package components are split proportionally based on their standard individual service rates.
          </Text>
        </View>

      </ScrollView>

      {/* FOOTER ACTION */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TouchableOpacity 
          style={styles.confirmButton} 
          activeOpacity={0.85}
          onPress={() => {
            router.push({
              pathname: '/slot-picker',
              params: {
                selectedPackages: pkgStr,
                selectedServices: srvStr
              }
            });
          }}
        >
          <Text style={styles.confirmButtonText}>Confirm & Assign Slots</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE'
  },
  backButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'flex-start'
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#4A3728', textAlign: 'center', flex: 1 },
  scrollContent: { padding: 16, paddingTop: 16 },
  
  infoBox: { 
    flexDirection: 'row', 
    backgroundColor: '#F5F7FF', 
    padding: 12, 
    borderRadius: 10, 
    alignItems: 'center', 
    gap: 10, 
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#D0D9FF'
  },
  infoText: { flex: 1, fontSize: 12, color: '#333', lineHeight: 16 },

  sectionContainer: { marginBottom: 20 },
  sectionHeading: { fontSize: 16, fontWeight: '700', color: '#4A3728', marginBottom: 10 },
  
  itemCard: { 
    flexDirection: 'row', 
    backgroundColor: '#FFF', 
    padding: 14, 
    borderRadius: 12, 
    marginBottom: 8, 
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEE'
  },
  itemName: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  itemSubText: { fontSize: 11, color: '#666', marginTop: 2 },
  itemDuration: { fontSize: 11, color: COLORS.textLight, marginTop: 3 },
  crossedPrice: { fontSize: 11, color: '#888', textDecorationLine: 'line-through', textAlign: 'right' },
  itemPrice: { fontSize: 15, fontWeight: 'bold', color: COLORS.primary, textAlign: 'right' },

  billSummaryCard: { backgroundColor: '#FFF', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#EEE', marginTop: 10 },
  billTitle: { fontSize: 15, fontWeight: '700', color: '#4A3728', marginBottom: 12 },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  billLabel: { fontSize: 13, color: '#666' },
  billValueClean: { fontSize: 13, color: '#4A3728', fontWeight: '600' },
  billValue: { fontSize: 13, color: COLORS.text },
  totalRow: { borderTopWidth: 1, borderTopColor: '#EEE', marginTop: 8, paddingTop: 12 },
  totalLabel: { fontSize: 15, fontWeight: 'bold', color: '#4A3728' },
  totalValue: { fontSize: 18, fontWeight: 'bold', color: COLORS.primary },
  commissionNote: { fontSize: 10, color: '#888', marginTop: 12, fontStyle: 'italic', lineHeight: 14 },

  footer: { 
    position: 'absolute', 
    bottom: 0, 
    left: 0, 
    right: 0, 
    paddingHorizontal: 16, 
    paddingTop: 10,
    backgroundColor: COLORS.background, 
    borderTopWidth: 1, 
    borderTopColor: '#EEE' 
  },
  confirmButton: { backgroundColor: '#8B6A56', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  confirmButtonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' }
});