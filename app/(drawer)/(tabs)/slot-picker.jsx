import { useLocalSearchParams, useRouter } from 'expo-router';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, Alert, Platform, TextInput, BackHandler } from 'react-native';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '@/constants/api';
import { COLORS } from '@/constants/colors';
import PageLoader from '@/components/PageLoader';

// Configure foreground push notification presentation
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Helper function to trigger immediate local push notification for the customer
async function triggerLocalCustomerNotification(appointmentId, date, timeStr) {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    let finalStatus = status;

    if (status !== 'granted') {
      const { status: newStatus } = await Notifications.requestPermissionsAsync();
      finalStatus = newStatus;
    }

    if (finalStatus === 'granted') {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🎉 Appointment Placed!',
          body: `Booking #${appointmentId} set for ${date} at ${timeStr}.`,
          sound: 'default',
        },
        trigger: null, // Display immediately
      });
    }
  } catch (error) {
    console.error('Local notification error:', error);
  }
}

function parseTimeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const str = timeStr.trim();

  const match12 = str.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const period = match12[3].toUpperCase();
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }

  const match24 = str.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    return parseInt(match24[1], 10) * 60 + parseInt(match24[2], 10);
  }

  return 0;
}

function formatMinutesToTime(totalMins) {
  const hour24 = Math.floor(totalMins / 60);
  const minute = totalMins % 60;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const paddedMinute = minute < 10 ? `0${minute}` : minute;
  return `${hour12}:${paddedMinute} ${period}`;
}

function evaluateSlotsWithOvertime(slotsList, isTodaySelected, totalDurationMins, shiftEndTimeStr = "8:00 PM") {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const shiftEndMins = parseTimeToMinutes(shiftEndTimeStr) || 1200;

  let rawList = Array.isArray(slotsList) ? [...slotsList] : [];

  if (isTodaySelected && rawList.length === 0) {
    const roundedCurrentMins = Math.ceil(currentMinutes / 30) * 30;
    if (roundedCurrentMins < shiftEndMins + 60) {
      rawList.push(`${formatMinutesToTime(roundedCurrentMins)} - ${formatMinutesToTime(roundedCurrentMins + totalDurationMins)}`);
    }
  }

  return rawList.map((slotRange, idx) => {
    if (typeof slotRange !== 'string') return null;

    const startTimeStr = slotRange.split(' - ')[0];
    const slotStartMins = parseTimeToMinutes(startTimeStr);
    const estimatedCompletionMins = slotStartMins + totalDurationMins;

    const isPast = isTodaySelected && (slotStartMins <= currentMinutes);
    const overflowMins = Math.max(0, estimatedCompletionMins - shiftEndMins);

    const isStandard = overflowMins === 0;
    const isOvertimeAllowed = overflowMins > 0 && overflowMins <= 60;
    const isExceededMax = overflowMins > 60;

    return {
      id: idx,
      slotRange,
      startTimeOnly: startTimeStr,
      isPast,
      isStandard,
      isOvertimeAllowed,
      isExceededMax,
      overtimeFee: isOvertimeAllowed ? 200 : 0,
      isValid: !isPast && !isExceededMax
    };
  }).filter(s => s && s.isValid);
}

function NoSlotsExplanation({ isTodaySelected, totalDurationMins, shiftEndTimeStr = "8:00 PM" }) {
  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const currentTimeStr = formatMinutesToTime(currentMins);

  const shiftEndMins = parseTimeToMinutes(shiftEndTimeStr) || 1200;
  const estimatedCompletionMins = currentMins + (totalDurationMins || 60);
  const estimatedCompletionStr = formatMinutesToTime(estimatedCompletionMins);
  const overflowMins = Math.max(0, estimatedCompletionMins - shiftEndMins);

  if (isTodaySelected) {
    return (
      <View style={styles.explanationBox}>
        <Ionicons name="time-outline" size={22} color="#D97706" style={{ marginTop: 2 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.explanationTitle}>Shift End Exceeded</Text>
          <Text style={styles.explanationSub}>
            • <Text style={{ fontWeight: '700' }}>Current Time:</Text> {currentTimeStr}{'\n'}
            • <Text style={{ fontWeight: '700' }}>Duration Needed:</Text> {totalDurationMins} mins{'\n'}
            • <Text style={{ fontWeight: '700' }}>Shift End Time:</Text> {shiftEndTimeStr}{'\n\n'}
            A {totalDurationMins}-min appointment would finish at <Text style={{ fontWeight: '700' }}>{estimatedCompletionStr}</Text> ({overflowMins} mins past shift end). Overtime is capped at 60 mins maximum. Please choose a date below.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.explanationBox}>
      <Ionicons name="calendar-outline" size={20} color="#6B7280" />
      <View style={{ flex: 1 }}>
        <Text style={styles.explanationTitle}>Fully Booked</Text>
        <Text style={styles.explanationSub}>
          No continuous {totalDurationMins}-minute window available on this date.
        </Text>
      </View>
    </View>
  );
}

function SalonHolidayCard({ reason }) {
  return (
    <View style={styles.holidayCardBox}>
      <Ionicons name="storefront-outline" size={32} color="#DC2626" />
      <Text style={styles.holidayTitle}>Salon Closed</Text>
      <Text style={styles.holidaySub}>
        The salon is closed on this date ({reason || 'Salon Holiday'}). Please select another date from the bar above.
      </Text>
    </View>
  );
}

function FavoriteStaffCard({ fav, selectedDate, isTodaySelected, totalDurationMins, selectedSlotObj, onSelectSlot, defaultExpanded }) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  useEffect(() => {
    setIsExpanded(defaultExpanded);
  }, [defaultExpanded]);

  const processedSlots = useMemo(() => {
    return evaluateSlotsWithOvertime(fav.slots, isTodaySelected, totalDurationMins);
  }, [fav.slots, isTodaySelected, totalDurationMins]);

  return (
    <View style={styles.cardBox}>
      <TouchableOpacity 
        style={styles.collapsibleHeader} 
        onPress={() => setIsExpanded(prev => !prev)}
        activeOpacity={0.7}
      >
        <View style={styles.collapsibleHeaderLeft}>
          <Ionicons name="person-circle" size={24} color={COLORS.primary} />
          <Text style={styles.staffNameText}>{fav.staffName}</Text>
        </View>
        <View style={styles.collapsibleHeaderRight}>
          <Text style={styles.slotCountBadge}>
            {processedSlots.length} slots
          </Text>
          <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={20} color="#666" />
        </View>
      </TouchableOpacity>

      {isExpanded && (
        <View style={styles.expandedContent}>
          <Text style={styles.slotSubHeading}>Available Start Times ({selectedDate}):</Text>
          {processedSlots.length > 0 ? (
            <View style={styles.slotsWrap}>
              {processedSlots.map((item, idx) => {
                const uniqueId = `fav_${fav.id}_${item.slotRange}`;
                const isSelected = selectedSlotObj?.id === uniqueId;
                return (
                  <TouchableOpacity 
                    key={`fav_slot_${idx}`}
                    style={[
                      styles.slotCardChip, 
                      isSelected && styles.slotCardChipSelected,
                      item.isOvertimeAllowed && styles.slotCardChipOvertime
                    ]}
                    onPress={() => onSelectSlot({ 
                      id: uniqueId, 
                      time: item.slotRange, 
                      staff: fav.staffName,
                      isOvertime: item.isOvertimeAllowed,
                      extraFee: item.overtimeFee
                    })}
                  >
                    <Ionicons 
                      name={isSelected ? "time" : "time-outline"} 
                      size={16} 
                      color={item.isOvertimeAllowed ? '#D97706' : (isSelected ? COLORS.primary : '#666')} 
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.slotMainTime, isSelected && styles.slotMainTimeSelected]}>
                        {item.startTimeOnly}
                      </Text>
                      {item.isOvertimeAllowed ? (
                        <Text style={styles.overtimeBadgeText}>Overtime Request (+₹200)</Text>
                      ) : (
                        <Text style={[styles.slotSubDuration, isSelected && styles.slotSubDurationSelected]}>
                          Standard Slot
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <NoSlotsExplanation isTodaySelected={isTodaySelected} totalDurationMins={totalDurationMins} />
          )}
        </View>
      )}
    </View>
  );
}

export default function SlotPickerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();

  // Primitive strings to prevent unnecessary re-render loops
  const pkgStr = typeof params.selectedPackages === 'string' ? params.selectedPackages : '';
  const srvStr = typeof params.selectedServices === 'string' ? params.selectedServices : '';

  const selectedPackages = useMemo(() => {
    if (!pkgStr) return [];
    try { return JSON.parse(pkgStr); } catch (e) { return []; }
  }, [pkgStr]);

  const selectedServices = useMemo(() => {
    if (!srvStr) return [];
    try { return JSON.parse(srvStr); } catch (e) { return []; }
  }, [srvStr]);

  const totalDurationMins = useMemo(() => {
    let dur = 0;
    selectedPackages.forEach(p => { dur += Number(p.totalduration || p.duration || 0); });
    selectedServices.forEach(s => { dur += Number(s.duration || 0); });
    return dur || 60;
  }, [selectedPackages, selectedServices]);

  const availableDates = useMemo(() => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      dates.push(`${year}-${month}-${day}`);
    }
    return dates;
  }, []);

  const todayStr = availableDates[0];

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [activeTab, setActiveTab] = useState('single'); 
  
  const [singleStaffData, setSingleStaffData] = useState(null);
  const [favoriteStaffList, setFavoriteStaffList] = useState([]);
  const [autoAssigned, setAutoAssigned] = useState([]);
  const [isSalonClosed, setIsSalonClosed] = useState(false);
  const [closureReason, setClosureReason] = useState('');

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedSlotObj, setSelectedSlotObj] = useState(null);

  const [address, setAddress] = useState('');
  const [coords, setCoordinates] = useState({ latitude: null, longitude: null });

  const isTodaySelected = selectedDate === todayStr;

  const handleBackPress = useCallback(() => {
    router.push({
      pathname: '/(drawer)/(tabs)/schedule',
      params: {
        selectedPackages: pkgStr,
        selectedServices: srvStr,
      }
    });
  }, [router, pkgStr, srvStr]);

  // Handle hardware back button for Android
  useEffect(() => {
    const onBackPress = () => {
      handleBackPress();
      return true;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backHandler.remove();
  }, [handleBackPress]);

  const handleFetchCurrentLocation = async () => {
    setIsFetchingLocation(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please grant location permissions to use GPS positioning.');
        return;
      }

      let location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude, longitude } = location.coords;
      setCoordinates({ latitude, longitude });

      let geocode = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (geocode && geocode.length > 0) {
        const item = geocode[0];
        const formattedAddress = [
          item.name || item.street,
          item.district || item.subregion,
          item.city,
          item.postalCode
        ].filter(Boolean).join(', ');
        setAddress(formattedAddress);
      }
    } catch (error) {
      Alert.alert('Location Error', 'Failed to retrieve current device coordinates.');
    } finally {
      setIsFetchingLocation(false);
    }
  };

  const loadSlots = useCallback(async () => {
    try {
      const packageIds = selectedPackages.map(p => p.id || p.ID).filter(Boolean);
      const serviceIds = selectedServices.map(s => s.id || s.ID).filter(Boolean);

      const payload = { packageIds, serviceIds, date: selectedDate };

      const response = await fetch(`${API_URL}/booking/advanced-slots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) return;

      const data = await response.json();

      if (data.isSalonClosed) {
        setIsSalonClosed(true);
        setClosureReason(data.closureReason || 'Salon Holiday');
        setSingleStaffData(null);
        setFavoriteStaffList([]);
        setAutoAssigned([]);
      } else {
        setIsSalonClosed(false);
        setClosureReason('');
        setSingleStaffData(data.singleStaff || null);
        
        const rawFavs = data.favoriteStaffs || data.favoriteStaffList || [];
        const formattedFavs = rawFavs.map((f, idx) => ({
          id: String(f.id ?? f.ID ?? f.staffId ?? `staff_${idx}`),
          staffName: f.staffName || f.fullname || f.FullName || 'Specialist',
          slots: Array.isArray(f.slots) ? f.slots : []
        }));
        setFavoriteStaffList(formattedFavs);

        setAutoAssigned(data.autoAssigned || []);
      }
    } catch (error) {
      console.error('Slots load error:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate, pkgStr, srvStr]);

  useEffect(() => {
    let isMounted = true;
    if (isMounted) {
      loadSlots();
    }
    return () => { isMounted = false; };
  }, [loadSlots]);

const handleConfirmBooking = async () => {
    if (!selectedSlotObj) {
      Alert.alert('Selection Required', 'Please select a convenient time slot.');
      return;
    }

    if (!address.trim()) {
      Alert.alert('Address Required', 'Please enter or fetch your service address before confirming.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Retrieve stored session to pull the client's ID
      const session = await AsyncStorage.getItem('user_session');
      const user = session ? JSON.parse(session) : null;
      const clientId = user?.id || user?.ID || null;

      const isOvertimeRequest = !!selectedSlotObj.isOvertime;

      // Format service IDs as comma-separated string (e.g. "1,3,5")
      const serviceIdsArray = selectedServices.map(s => s.id || s.ID).filter(Boolean);
      const serviceIdsString = serviceIdsArray.join(',');

      const payload = {
        clientId: clientId, 
        packageIds: selectedPackages.map(p => p.id || p.ID),
        serviceIds: serviceIdsString, // Send comma-separated string format
        allocationType: activeTab,
        date: selectedDate,
        selection: {
          staff: selectedSlotObj.staff || 'Specialist',
          time: selectedSlotObj.time || selectedSlotObj.slotRange || '',
          isOvertime: isOvertimeRequest,
          extraFee: selectedSlotObj.extraFee || 0
        },
        bookingStatus: isOvertimeRequest ? 'Requested (Pending Staff Approval)' : 'Confirmed',
        requiresOvertimeApproval: isOvertimeRequest,
        overtimeFee: isOvertimeRequest ? 200 : 0,
        address: address.trim(),
        latitude: coords.latitude,
        longitude: coords.longitude
      };

      const response = await fetch(`${API_URL}/booking/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const text = await response.text();
      let data = {};
      try { data = JSON.parse(text); } catch (e) { data = { success: false, error: text }; }

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to secure booking appointment.');
      }

      // 🔔 1. TRIGGER LOCAL PUSH NOTIFICATION ON 200 OK RESPONSE
      await triggerLocalCustomerNotification(
        data.appointmentId || 'Confirmed',
        selectedDate,
        selectedSlotObj.time || selectedSlotObj.slotRange || ''
      );

      // 🧹 Helper function to clear all local states
   const clearFormAndNavigate = () => {
        setSelectedSlotObj(null);
        setAddress('');
        setCoordinates({ latitude: null, longitude: null });
        setActiveTab('single');
        
        // Send a reset signal back to the Home screen
        router.replace({
          pathname: '/(drawer)',
          params: { resetCatalog: 'true' }
        }); 
      };
      
      // 🔔 2. DISPLAY CONFIRMATION ALERT & CLEAR FORM
      if (isOvertimeRequest) {
        Alert.alert(
          'Overtime Request Sent',
          `Your request for an overtime slot with ${selectedSlotObj.staff} (+₹200 fee) has been submitted.\n\nStatus: Requested (Pending Staff Approval).`,
          [{ text: 'OK', onPress: clearFormAndNavigate }]
        );
      } else {
        Alert.alert(
          'Booking Confirmed',
          `Appointment booked successfully! ID: ${data.appointmentId || 'Confirmed'}`,
          [{ text: 'OK', onPress: clearFormAndNavigate }]
        );
      }
    } catch (error) {
      Alert.alert('Booking Error', error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const processedSingleStaffSlots = useMemo(() => {
    return evaluateSlotsWithOvertime(singleStaffData?.slots, isTodaySelected, totalDurationMins);
  }, [singleStaffData?.slots, isTodaySelected, totalDurationMins]);

  if (isLoading) return <PageLoader />;

  // Dynamic Top Space Computation
  const headerTopPadding = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? 12 : 8);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" transparent={true} />
      
      {/* UNIVERSAL DYNAMIC HEADER */}
      <View style={[styles.header, { paddingTop: headerTopPadding }]}>
        <TouchableOpacity style={styles.backButton} onPress={handleBackPress} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={24} color="#4A3728" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>Select Allocation Method</Text>
        <View style={{ width: 32 }} />
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'single' && styles.activeTabButton]}
          onPress={() => { setActiveTab('single'); setSelectedSlotObj(null); }}
        >
          <Text style={[styles.tabText, activeTab === 'single' && styles.activeTabText]}>Single Staff</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'favorite' && styles.activeTabButton]}
          onPress={() => { setActiveTab('favorite'); setSelectedSlotObj(null); }}
        >
          <Text style={[styles.tabText, activeTab === 'favorite' && styles.activeTabText]}>Favorite Staff</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'auto' && styles.activeTabButton]}
          onPress={() => { setActiveTab('auto'); setSelectedSlotObj(null); }}
        >
          <Text style={[styles.tabText, activeTab === 'auto' && styles.activeTabText]}>Auto-Assign</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 130 }]} 
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.dateSelectorContainer}>
          <Text style={styles.dateSelectorTitle}>Select Date:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {availableDates.map((d) => {
              const isDateSelected = selectedDate === d;
              return (
                <TouchableOpacity 
                  key={d} 
                  style={[styles.dateChip, isDateSelected && styles.dateChipSelected]}
                  onPress={() => { setSelectedDate(d); setSelectedSlotObj(null); }}
                >
                  <Text style={[styles.dateChipText, isDateSelected && styles.dateChipTextSelected]}>
                    {d === todayStr ? `Today (${d})` : d}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.locationContainer}>
          <View style={styles.locationHeaderRow}>
            <Ionicons name="location-outline" size={20} color={COLORS.primary} />
            <Text style={styles.locationTitle}>Service Address</Text>
            <TouchableOpacity 
              style={styles.gpsButton} 
              onPress={handleFetchCurrentLocation}
              disabled={isFetchingLocation}
            >
              <Ionicons name="navigate-outline" size={14} color={COLORS.primary} />
              <Text style={styles.gpsButtonText}>{isFetchingLocation ? 'Locating...' : 'Use GPS'}</Text>
            </TouchableOpacity>
          </View>
          <TextInput
            style={styles.addressInput}
            placeholder="Enter house no, street, locality..."
            placeholderTextColor="#999"
            multiline
            numberOfLines={2}
            value={address}
            onChangeText={setAddress}
          />
          {coords.latitude && (
            <Text style={styles.coordsText}>
              GPS Coordinates: {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
            </Text>
          )}
        </View>

        {isSalonClosed ? (
          <SalonHolidayCard reason={closureReason} />
        ) : (
          <>
            {activeTab === 'single' && (
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeaderBox}>
                  <Ionicons name="person-circle-outline" size={22} color={COLORS.primary} />
                  <Text style={styles.sectionTitle}>Certified Qualified Staff</Text>
                </View>
                <Text style={styles.sectionSub}>One expert staff member certified to perform all services in your package seamlessly.</Text>

                {singleStaffData && (singleStaffData.staffName || singleStaffData.fullName || singleStaffData.FullName || singleStaffData.name) ? (
                  <View style={styles.cardBox} key={`single_card_${selectedDate}`}>
                    <Text style={styles.staffNameText}>
                      {singleStaffData.staffName || singleStaffData.fullName || singleStaffData.FullName || singleStaffData.name}
                    </Text>
                    <Text style={styles.coverageText}>
                      {singleStaffData.serviceCoverage || singleStaffData.service_coverage || 'Certified in all selected package & service items'}
                    </Text>

                    <Text style={styles.slotSubHeading}>Available Start Times ({selectedDate}):</Text>
                    {processedSingleStaffSlots.length > 0 ? (
                      <View style={styles.slotsWrap}>
                        {processedSingleStaffSlots.map((item, idx) => {
                          const uniqueId = `single_${item.slotRange}`;
                          const isSelected = selectedSlotObj?.id === uniqueId;
                          const staffLabel = singleStaffData.staffName || singleStaffData.fullName || singleStaffData.FullName || singleStaffData.name;
                          return (
                            <TouchableOpacity 
                              key={`single_slot_${idx}`}
                              style={[
                                styles.slotCardChip, 
                                isSelected && styles.slotCardChipSelected,
                                item.isOvertimeAllowed && styles.slotCardChipOvertime
                              ]}
                              onPress={() => setSelectedSlotObj({ 
                                id: uniqueId, 
                                time: item.slotRange, 
                                staff: staffLabel,
                                isOvertime: item.isOvertimeAllowed,
                                extraFee: item.overtimeFee
                              })}
                            >
                              <Ionicons 
                                name={isSelected ? "time" : "time-outline"} 
                                size={16} 
                                color={item.isOvertimeAllowed ? '#D97706' : (isSelected ? COLORS.primary : '#666')} 
                              />
                              <View style={{ flex: 1 }}>
                                <Text style={[styles.slotMainTime, isSelected && styles.slotMainTimeSelected]}>{item.startTimeOnly}</Text>
                                {item.isOvertimeAllowed ? (
                                  <Text style={styles.overtimeBadgeText}>Overtime Request (+₹200)</Text>
                                ) : (
                                  <Text style={[styles.slotSubDuration, isSelected && styles.slotSubDurationSelected]}>Standard Slot</Text>
                                )}
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    ) : (
                      <NoSlotsExplanation isTodaySelected={isTodaySelected} totalDurationMins={totalDurationMins} />
                    )}
                  </View>
                ) : (
                  <View style={styles.emptyContainer}>
                    <Ionicons name="calendar-outline" size={40} color="#CCC" />
                    <Text style={styles.noDataText}>No single staff certified for all selected services on this date.</Text>
                  </View>
                )}
              </View>
            )}

            {activeTab === 'favorite' && (
              <View style={styles.sectionContainer} key={`fav_sec_${selectedDate}`}>
                <View style={styles.sectionHeaderBox}>
                  <Ionicons name="heart-outline" size={22} color={COLORS.primary} />
                  <Text style={styles.sectionTitle}>Your Favorite Staff Members</Text>
                </View>
                <Text style={styles.sectionSub}>Pick your preferred specialist and choose from their available schedule slots.</Text>

                {favoriteStaffList.length > 0 ? (
                  favoriteStaffList.map((fav, index) => (
                    <FavoriteStaffCard
                      key={`fav_card_${fav.id}_${index}`}
                      fav={fav}
                      selectedDate={selectedDate}
                      isTodaySelected={isTodaySelected}
                      totalDurationMins={totalDurationMins}
                      selectedSlotObj={selectedSlotObj}
                      onSelectSlot={setSelectedSlotObj}
                      defaultExpanded={index === 0}
                    />
                  ))
                ) : (
                  <View style={styles.emptyContainer}>
                    <Ionicons name="heart-dislike-outline" size={40} color="#CCC" />
                    <Text style={styles.noDataText}>No favorite staff available for this date.</Text>
                  </View>
                )}
              </View>
            )}

            {activeTab === 'auto' && (
              <View style={styles.sectionContainer} key={`auto_sec_${selectedDate}`}>
                <View style={styles.sectionHeaderBox}>
                  <Ionicons name="flash-outline" size={22} color={COLORS.primary} />
                  <Text style={styles.sectionTitle}>System Auto-Assign Engine</Text>
                </View>
                <Text style={styles.sectionSub}>Our smart engine automatically optimizes contiguous back-to-back or staggered multi-staff scheduling.</Text>
                
                {autoAssigned && autoAssigned.length > 0 ? (
                  <View style={{ gap: 10 }}>
                    {autoAssigned.map((option, idx) => {
                      const uniqueId = `auto_${option.id || idx}`;
                      const isSelected = selectedSlotObj?.id === uniqueId;

                      return (
                        <TouchableOpacity
                          key={`auto_opt_${idx}`}
                          style={[
                            styles.cardBox,
                            isSelected && { borderColor: COLORS.primary, backgroundColor: '#F5F7FF' }
                          ]}
                          onPress={() => setSelectedSlotObj({
                            id: uniqueId,
                            time: option.time,
                            staff: option.staffing || 'Auto-Assigned Specialist',
                            isOvertime: false,
                            extraFee: 0
                          })}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.text }}>
                              {option.routeLabel || 'Auto-Optimized Slot'}
                            </Text>
                            <Ionicons
                              name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                              size={20}
                              color={isSelected ? COLORS.primary : "#999"}
                            />
                          </View>

                          <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.primary, marginBottom: 4 }}>
                            Time: {option.time}
                          </Text>

                          <Text style={{ fontSize: 12, color: '#555', marginBottom: 2 }}>
                            Staffing: {option.staffing}
                          </Text>

                          {option.details && (
                            <Text style={{ fontSize: 11, color: '#888', fontStyle: 'italic' }}>
                              {option.details}
                            </Text>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : (
                  <NoSlotsExplanation isTodaySelected={isTodaySelected} totalDurationMins={totalDurationMins} />
                )}
              </View>
            )}
          </>
        )}

      </ScrollView>

      {/* FOOTER ACTION */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {selectedSlotObj?.isOvertime && (
          <View style={styles.overtimeNoticeBanner}>
            <Ionicons name="alert-circle" size={16} color="#B45309" />
            <Text style={styles.overtimeNoticeText}>
              Overtime Slot Selected (+₹200 fee). Status will be Requested (Pending Staff Approval).
            </Text>
          </View>
        )}
        <TouchableOpacity 
          style={[styles.confirmButton, { backgroundColor: (selectedSlotObj && address.trim()) && !isSubmitting ? COLORS.primary : '#D1D5DB' }]}
          disabled={!selectedSlotObj || !address.trim() || isSubmitting}
          onPress={handleConfirmBooking}
          activeOpacity={0.85}
        >
          <Text style={styles.confirmButtonText}>
            {isSubmitting 
              ? 'Booking...' 
              : selectedSlotObj?.isOvertime 
                ? 'Request Overtime Appointment (+₹200)' 
                : 'Confirm & Book Appointment'}
          </Text>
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
    paddingBottom: 10,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE'
  },
  backButton: { width: 32, height: 32, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#4A3728', textAlign: 'center', flex: 1 },
  tabContainer: { flexDirection: 'row', backgroundColor: '#F0ECE6', padding: 4, marginHorizontal: 20, marginTop: 8, borderRadius: 12 },
  tabButton: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 10 },
  activeTabButton: { backgroundColor: '#FFF', elevation: 2 },
  tabText: { fontSize: 12, fontWeight: '600', color: '#777' },
  activeTabText: { color: COLORS.primary, fontWeight: 'bold' },
  scrollContent: { padding: 20 },
  dateSelectorContainer: { marginBottom: 16 },
  dateSelectorTitle: { fontSize: 14, fontWeight: '700', color: '#4A3728', marginBottom: 8 },
  dateChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#DDD', backgroundColor: '#FFF' },
  dateChipSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  dateChipText: { fontSize: 12, color: '#555', fontWeight: '600' },
  dateChipTextSelected: { color: '#FFF' },

  locationContainer: { backgroundColor: '#FFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#EEE', marginBottom: 16 },
  locationHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  locationTitle: { fontSize: 14, fontWeight: '700', color: '#4A3728', flex: 1 },
  gpsButton: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F0ECE6', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  gpsButtonText: { fontSize: 11, fontWeight: '600', color: COLORS.primary },
  addressInput: { borderWidth: 1, borderColor: '#DDD', borderRadius: 8, padding: 10, fontSize: 13, color: '#333', textAlignVertical: 'top', backgroundColor: '#FAFAFA' },
  coordsText: { fontSize: 10, color: '#888', marginTop: 6 },

  sectionContainer: { marginBottom: 15 },
  sectionHeaderBox: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#4A3728' },
  sectionSub: { fontSize: 12, color: '#666', marginBottom: 15, lineHeight: 16 },
  cardBox: { backgroundColor: '#FFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#EEE', marginBottom: 12 },
  collapsibleHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  collapsibleHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  collapsibleHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  slotCountBadge: { fontSize: 11, fontWeight: '600', color: COLORS.primary, backgroundColor: '#F5F7FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  expandedContent: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F0F0F0' },
  staffNameText: { fontSize: 15, fontWeight: 'bold', color: COLORS.text },
  coverageText: { fontSize: 11, color: '#666', marginBottom: 10 },
  slotSubHeading: { fontSize: 12, fontWeight: '600', color: '#4A3728', marginBottom: 8, marginTop: 4 },
  slotsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotCardChip: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#FAFAFA', marginBottom: 4 },
  slotCardChipSelected: { borderColor: COLORS.primary, backgroundColor: '#F5F7FF' },
  slotCardChipOvertime: { borderColor: '#F59E0B', backgroundColor: '#FEF3C7' },
  overtimeBadgeText: { fontSize: 10, fontWeight: '700', color: '#B45309' },
  slotMainTime: { fontSize: 14, color: '#1F2937', fontWeight: 'bold' },
  slotMainTimeSelected: { color: COLORS.primary },
  slotSubDuration: { fontSize: 10, color: '#6B7280' },
  slotSubDurationSelected: { color: COLORS.primary, opacity: 0.8 },
  explanationBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: '#FEF3C7', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#FDE68A', marginTop: 6 },
  explanationTitle: { fontSize: 13, fontWeight: '700', color: '#92400E', marginBottom: 4 },
  explanationSub: { fontSize: 11, color: '#B45309', lineHeight: 16 },
  holidayCardBox: { alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#FEF2F2', borderRadius: 14, borderWidth: 1, borderColor: '#FCA5A5', marginTop: 10 },
  holidayTitle: { fontSize: 18, fontWeight: '700', color: '#991B1B', marginTop: 8 },
  holidaySub: { fontSize: 13, color: '#B91C1C', textAlign: 'center', marginTop: 6, lineHeight: 18 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1, borderColor: '#EEE' },
  noDataText: { fontSize: 13, color: '#888', fontStyle: 'italic', textAlign: 'center', marginTop: 8 },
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
  overtimeNoticeBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FEF3C7', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, marginBottom: 10 },
  overtimeNoticeText: { fontSize: 11, fontWeight: '600', color: '#92400E', flex: 1 },
  confirmButton: { paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  confirmButtonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' }
});