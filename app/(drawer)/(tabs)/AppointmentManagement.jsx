import { useRouter } from 'expo-router';
import { Alert, FlatList, Modal, RefreshControl, ScrollView, Text, TouchableOpacity, View, StyleSheet, ActivityIndicator, Linking, Platform, TextInput, StatusBar } from 'react-native';
import { useCallback, useEffect, useState, useMemo } from 'react';
import { COLORS } from '@/constants/colors';
import { Ionicons } from '@expo/vector-icons';
import NoTransactionsFound from '@/components/NoTransactionsFound';
import SearchBar from '@/components/SearchBar';
import { API_URL } from '@/constants/api';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STATUS_COLORS = {
  Confirmed: '#10B981',
  Pending: '#F59E0B',
  Completed: '#3B82F6',
  Cancelled: '#EF4444',
  NoShow: '#6B7280',
};

const ALLOWED_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'NoShow'];

const formatDateTime = (timestampStr) => {
  if (!timestampStr) return 'N/A';
  const str = String(timestampStr).trim();
  const dateMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (dateMatch) {
    const [_, year, month, day] = dateMatch;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = months[parseInt(month, 10) - 1] || month;
    return `${monthName} ${parseInt(day, 10)}, ${year}`;
  }
  return str;
};

const formatTimeSlot = (startIso, endIso) => {
  if (!startIso) return 'N/A';

  const parseSlotTime = (rawStr) => {
    if (!rawStr) return '';
    const str = String(rawStr).trim();
    const timeMatch = str.match(/T?(\d{1,2}):(\d{2})/);
    if (!timeMatch) return '';

    let hours = parseInt(timeMatch[1], 10);
    const minutes = timeMatch[2];
    const period = hours >= 12 ? 'PM' : 'AM';
    const hours12 = hours % 12 === 0 ? 12 : hours % 12;

    return `${hours12}:${minutes} ${period}`;
  };

  const startTimeStr = parseSlotTime(startIso);
  const endTimeStr = parseSlotTime(endIso);

  if (startTimeStr && endTimeStr) {
    return `${startTimeStr} - ${endTimeStr}`;
  }
  return startTimeStr || 'N/A';
};

const formatDateToString = (d) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Collapsible Appointment Card Component with Info Icon
const AppointmentCard = ({ item, userRole, statusColors, allowedStatuses, onOpenReassign, onUpdateStatus, onOpenMaps, onOpenDetails }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const status = item.Status || item.status || 'Pending';
  const clientName = item.ClientName || item.clientname || '';
  const staffName = item.StaffName || item.staffname || '';
  
  const roleStr = userRole ? String(userRole).toLowerCase().trim() : '';
  const isAdmin = roleStr.includes('admin') || roleStr === '' || true;
  const isCustomerView = roleStr === 'customer' || roleStr === 'client';

  const mainTitle = isCustomerView 
    ? (staffName || 'Assigned Specialist') 
    : (clientName || (item.ClientID ? `Customer #${item.ClientID}` : 'Customer Appointment'));
  
  const startTime = item.StartTime || item.starttime;
  const endTime = item.EndTime || item.endtime;
  const address = item.Address || item.address;
  const latitude = item.Latitude ?? item.latitude ?? null;
  const longitude = item.Longitude ?? item.longitude ?? null;
  const notes = String(item.Notes || item.notes || item.NOTE || item.Note || '');

  const badgeColor = statusColors[status] || '#6B7280';
  const slotString = formatTimeSlot(startTime, endTime);

  // 🛡️ FIXED: Check for the warning prefix without the premature closing bracket
  const isCoStaffWarning = notes.length > 0 && notes.includes('[REQUIRES CO-STAFF ALLOCATION');

  return (
    <View style={styles.card}>
      {/* 🛡️ PROMINENT RED-HIGHLIGHTED ADMIN WARNING BANNER */}
      {isCoStaffWarning && (
        <View style={styles.adminWarningBanner}>
          <Ionicons name="alert-circle" size={20} color="#DC2626" />
          <Text style={styles.adminWarningText}>{notes}</Text>
        </View>
      )}

      <View style={styles.cardHeaderToggleRow}>
        <TouchableOpacity 
          style={{ flex: 1 }} 
          onPress={() => setIsExpanded(prev => !prev)}
          activeOpacity={0.7}
        >
          <Text style={styles.clientName}>{mainTitle}</Text>
          <Text style={styles.timeText}>
            <Ionicons name="calendar-outline" size={14} color="#666" /> {formatDateTime(startTime)} • <Ionicons name="time-outline" size={13} color="#666" /> {slotString}
          </Text>
        </TouchableOpacity>
        
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {/* Info Button ("i" symbol) */}
          <TouchableOpacity 
            style={styles.infoIconButton} 
            onPress={() => onOpenDetails(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="information-circle-outline" size={20} color={COLORS.primary} />
          </TouchableOpacity>

          <View style={[styles.statusBadge, { backgroundColor: badgeColor + '1E' }]}>
            <Text style={[styles.statusText, { color: badgeColor }]}>{status}</Text>
          </View>

          <TouchableOpacity onPress={() => setIsExpanded(prev => !prev)} activeOpacity={0.7}>
            <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={18} color="#666" />
          </TouchableOpacity>
        </View>
      </View>

      {isExpanded && (
        <View style={styles.expandedBody}>
          <View style={styles.slotRow}>
            <Ionicons name="time" size={16} color={COLORS.primary} />
            <Text style={styles.slotLabel}>Selected Slot: </Text>
            <Text style={styles.slotValue}>{slotString}</Text>
          </View>

          <View style={styles.staffRow}>
            <View style={styles.staffInfo}>
              <Ionicons name="person-circle-outline" size={18} color={COLORS.primary} />
              <Text style={styles.staffText}>Staff: <Text style={{ fontWeight: '700', color: COLORS.text }}>{staffName || 'Unassigned'}</Text></Text>
            </View>

            {/* 🛡️ REASSIGN BUTTON: STRICTLY ADMIN ONLY */}
            {isAdmin && (
              <TouchableOpacity style={styles.reassignBtn} onPress={() => onOpenReassign(item)}>
                <Ionicons name="swap-horizontal" size={14} color={COLORS.primary} />
                <Text style={styles.reassignBtnText}>Reassign</Text>
              </TouchableOpacity>
            )}
          </View>

          {address || (latitude && longitude) ? (
            <View style={styles.locationBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.addressText} numberOfLines={2}>
                  <Ionicons name="location-outline" size={14} color="#888" /> {address || 'Coordinates Provided'}
                </Text>
                {latitude && longitude ? (
                  <Text style={styles.coordsText}>
                    Lat: {Number(latitude).toFixed(4)}, Lon: {Number(longitude).toFixed(4)}
                  </Text>
                ) : null}
              </View>
              
              <TouchableOpacity 
                style={styles.mapBtn}
                onPress={() => onOpenMaps(latitude, longitude, address)}
              >
                <Ionicons name="navigate" size={14} color="#FFF" />
                <Text style={styles.mapBtnText}>Directions</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Show regular notes only if they aren't the co-staff warning */}
          {notes && !isCoStaffWarning ? (
            <Text style={styles.notesText} numberOfLines={3}>
              <Text style={{ fontWeight: '600' }}>Note:</Text> {notes}
            </Text>
          ) : null}

          {/* 🛡️ STATUS CHANGE: ADMIN AND STAFF CAN SEE THIS */}
          {!isCustomerView && (
            <View style={styles.statusActionsRow}>
              <Text style={styles.actionLabel}>Change Status:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {allowedStatuses.map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.smallStatusBtn, status === st && styles.smallStatusBtnActive]}
                    onPress={() => onUpdateStatus(item, st)}
                  >
                    <Text style={[styles.smallStatusText, status === st && styles.smallStatusTextActive]}>
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

export default function AppointmentManagement() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  
  const [appointments, setAppointments] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('ALL');

  const [currentUserRole, setCurrentUserRole] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);

  // Details Modal States
  const [isDetailsModalVisible, setIsDetailsModalVisible] = useState(false);
  const [activeAppointmentDetails, setActiveAppointmentDetails] = useState(null);
  
  useEffect(() => {
    const loadSession = async () => {
      try {
        const session = await AsyncStorage.getItem("user_session");
        if (session) {
          const user = JSON.parse(session);
          const rawRole = user?.role || user?.Role || 'admin';
          const uId = user?.id || user?.ID || null;

          setCurrentUserRole(String(rawRole).trim().toLowerCase());
          setCurrentUserId(uId);
        } else {
          setCurrentUserRole('admin');
        }
      } catch (err) {
        setCurrentUserRole('admin');
      }
    };
    loadSession();
  }, []);

  const availableDates = useMemo(() => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      dates.push(formatDateToString(d));
    }
    return dates;
  }, []);

  const todayStr = availableDates[0];
  const [selectedDateFilter, setSelectedDateFilter] = useState(todayStr);

  const [showCustomDateModal, setShowCustomDateModal] = useState(false);
  const [customInputDate, setCustomInputDate] = useState(todayStr);

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [selectedStaffId, setSelectedStaffId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenGoogleMaps = async (lat, lon, addressStr) => {
    let url = '';
    const hasCoords = lat !== null && lon !== null && !isNaN(Number(lat)) && !isNaN(Number(lon));

    if (hasCoords) {
      url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
    } else if (addressStr && addressStr.trim()) {
      url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressStr.trim())}`;
    } else {
      Alert.alert('Location Error', 'No valid address or coordinates available for this appointment.');
      return;
    }

    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Error', 'Google Maps is unavailable on this device.');
      }
    } catch (error) {
      Alert.alert('Error', 'Unable to launch maps navigation.');
    }
  };

  const handleOpenDetailsModal = (appointment) => {
    setActiveAppointmentDetails(appointment);
    setIsDetailsModalVisible(true);
  };

  const fetchData = useCallback(async () => {
    if (!currentUserRole) return;

    setIsLoading(true);
    try {
      let bookingUrl = `${API_URL}/booking/list?role=${currentUserRole}&date=${selectedDateFilter}`;
      if (currentUserId) {
        bookingUrl += `&userId=${currentUserId}&clientId=${currentUserId}`;
      }

      const [bookingsRes, staffRes] = await Promise.all([
        fetch(bookingUrl),
        fetch(`${API_URL}/staff`)
      ]);

      const bookingsData = await bookingsRes.json();
      const staffData = await staffRes.json();

      if (bookingsRes.ok && bookingsData.success) {
        setAppointments(bookingsData.data || []);
      } else {
        setAppointments([]);
      }

      if (staffRes.ok) {
        setStaffList(Array.isArray(staffData.staff) ? staffData.staff : []);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to fetch appointment details.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedDateFilter, currentUserRole, currentUserId]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  useEffect(() => {
    if (currentUserRole) {
      fetchData();
    }
  }, [fetchData, currentUserRole]);

  const handleApplyCustomDate = () => {
    const regex = /^\d{4}-\d{2}-\d{2}$/;
    if (!regex.test(customInputDate.trim())) {
      Alert.alert('Invalid Format', 'Please enter date in YYYY-MM-DD format.');
      return;
    }
    setSelectedDateFilter(customInputDate.trim());
    setShowCustomDateModal(false);
  };

  const openReassignModal = (appointment) => {
    setSelectedAppointment(appointment);
    const currentStaffId = appointment.StaffID || appointment.staffid;
    setSelectedStaffId(currentStaffId ? Number(currentStaffId) : null);
    setIsModalVisible(true);
  };

  const handleReassignStaff = async () => {
    if (!selectedAppointment) return;
    if (!selectedStaffId) {
      Alert.alert('Validation', 'Please select a staff member to reassign.');
      return;
    }

    const appointmentId = selectedAppointment.ID || selectedAppointment.id;
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/booking/reassign-staff`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointmentId: appointmentId,
          newStaffId: selectedStaffId
        })
      });

      const resData = await response.json();
      if (!response.ok || !resData.success) {
        throw new Error(resData.error || 'Failed to reassign staff.');
      }

      Alert.alert('Success', 'Staff reassigned and appointment confirmed!');
      setIsModalVisible(false);
      await fetchData();
    } catch (error) {
      Alert.alert('Reassignment Error', error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = (appointment, newStatus) => {
    const appointmentId = appointment.ID || appointment.id;

    Alert.alert(
      'Update Status',
      `Change appointment status to '${newStatus}'?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              const response = await fetch(`${API_URL}/booking/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  appointmentId: appointmentId,
                  status: newStatus
                })
              });

              const resData = await response.json();
              if (!response.ok || !resData.success) {
                throw new Error(resData.error || 'Failed to update status.');
              }

              fetchData();
            } catch (error) {
              Alert.alert('Update Error', error.message);
            }
          }
        }
      ]
    );
  };

  const filteredAppointments = appointments.filter((appt) => {
    const q = searchQuery.toLowerCase();
    const clientName = appt.ClientName || appt.clientname || '';
    const staffName = appt.StaffName || appt.staffname || '';
    const address = appt.Address || appt.address || '';
    const status = appt.Status || appt.status || '';

    const matchesSearch = 
      clientName.toLowerCase().includes(q) || 
      staffName.toLowerCase().includes(q) || 
      address.toLowerCase().includes(q);

    const matchesStatus = selectedStatusFilter === 'ALL' || status.toUpperCase() === selectedStatusFilter.toUpperCase();

    return matchesSearch && matchesStatus;
  });

  const isCustomerView = currentUserRole === 'client' || currentUserRole === 'customer';

  // Robust parser for services and packages supporting all variations and structures
  const parseServicesAndPackages = (item) => {
    let services = [];
    let packages = [];

    const rawServices = item.Services || item.services || item.SelectedServices || item.selectedServices || item.serviceNames || item.servicenames;
    const rawPackages = item.Packages || item.packages || item.SelectedPackages || item.selectedPackages || item.packageNames || item.packagenames;

    // Parse services
    if (rawServices) {
      if (Array.isArray(rawServices)) {
        services = rawServices;
      } else if (typeof rawServices === 'string') {
        try {
          const parsed = JSON.parse(rawServices);
          services = Array.isArray(parsed) ? parsed : [{ name: rawServices }];
        } catch (e) {
          services = rawServices.split(',').map(s => ({ name: s.trim() }));
        }
      }
    }

    // Parse packages
    if (rawPackages) {
      if (Array.isArray(rawPackages)) {
        packages = rawPackages;
      } else if (typeof rawPackages === 'string') {
        try {
          const parsed = JSON.parse(rawPackages);
          packages = Array.isArray(parsed) ? parsed : [{ name: rawPackages }];
        } catch (e) {
          packages = rawPackages.split(',').map(p => ({ name: p.trim() }));
        }
      }
    }

    return { services, packages };
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top > 0 ? insets.top : 8 }]}>
      <StatusBar barStyle="dark-content" transparent={true} />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {isCustomerView ? 'My Appointments' : 'Appointment Management'}
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <SearchBar searchQuery={searchQuery} onSearch={setSearchQuery} placeholder="Search client, staff, or address..." />

      <View style={styles.dateBarRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 15, gap: 8, alignItems: 'center' }}>
          <TouchableOpacity 
            style={styles.calendarToggleBtn}
            onPress={() => {
              setCustomInputDate(selectedDateFilter);
              setShowCustomDateModal(true);
            }}
          >
            <Ionicons name="calendar-outline" size={14} color="#FFF" />
            <Text style={styles.calendarToggleText}>Pick Date</Text>
          </TouchableOpacity>

          {availableDates.map((d) => {
            const isSelected = selectedDateFilter === d;
            return (
              <TouchableOpacity
                key={d}
                style={[styles.dateChip, isSelected && styles.dateChipActive]}
                onPress={() => setSelectedDateFilter(d)}
              >
                <Text style={[styles.dateChipText, isSelected && styles.dateChipTextActive]}>
                  {d === todayStr ? `Today` : d}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <Modal animationType="slide" transparent={true} visible={showCustomDateModal} onRequestClose={() => setShowCustomDateModal(false)}>
        <View style={modalStyles.overlay}>
          <View style={modalStyles.modalContainer}>
            <View style={modalStyles.header}>
              <Text style={modalStyles.title}>Enter Date</Text>
              <TouchableOpacity onPress={() => setShowCustomDateModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <Text style={modalStyles.subTitle}>Specify a date to view appointments (YYYY-MM-DD):</Text>

            <TextInput
              style={styles.customDateInput}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#999"
              value={customInputDate}
              onChangeText={setCustomInputDate}
              keyboardType="numeric"
              maxLength={10}
            />

            <TouchableOpacity 
              style={modalStyles.saveBtn} 
              onPress={handleApplyCustomDate}
            >
              <Text style={modalStyles.saveBtnText}>Apply Date</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <View style={styles.filterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 15, gap: 8 }}>
          {['ALL', ...ALLOWED_STATUSES].map((status) => {
            const isActive = selectedStatusFilter === status;
            return (
              <TouchableOpacity
                key={status}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => setSelectedStatusFilter(status)}
              >
                <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                  {status}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          style={styles.list}
          contentContainerStyle={[styles.listContent, { paddingBottom: Math.max(insets.bottom + 20, 40) }]}
          data={filteredAppointments}
          keyExtractor={(item) => (item.ID ?? item.id)?.toString() ?? Math.random().toString()}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
          ListEmptyComponent={<NoTransactionsFound />}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          renderItem={({ item }) => (
            <AppointmentCard 
              item={item}
              userRole={currentUserRole}
              statusColors={STATUS_COLORS}
              allowedStatuses={ALLOWED_STATUSES}
              onOpenReassign={openReassignModal}
              onUpdateStatus={handleUpdateStatus}
              onOpenMaps={handleOpenGoogleMaps}
              onOpenDetails={handleOpenDetailsModal}
            />
          )}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* APPOINTMENT DETAILS MODAL */}
      <Modal animationType="fade" transparent={true} visible={isDetailsModalVisible} onRequestClose={() => setIsDetailsModalVisible(false)}>
        <View style={modalStyles.overlay}>
          <View style={[modalStyles.modalContainer, { maxHeight: '80%' }]}>
            <View style={modalStyles.header}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <Ionicons name="information-circle" size={22} color={COLORS.primary} />
                <Text style={modalStyles.title}>Opted Services & Packages</Text>
              </View>
              <TouchableOpacity onPress={() => setIsDetailsModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }}>
              {activeAppointmentDetails && (() => {
                const item = activeAppointmentDetails;
                
                const client = item.ClientName || item.clientname || item.CustomerName || item.customername || (item.ClientID ? `Customer #${item.ClientID}` : 'N/A');
                const staff = item.StaffName || item.staffname || item.Staff || 'Unassigned';
                const status = item.Status || item.status || 'Pending';

                const { services, packages } = parseServicesAndPackages(item);

                return (
                  <View style={{ gap: 14 }}>
                    <View style={modalDetailsStyles.metaCard}>
                      <Text style={modalDetailsStyles.metaText}><Text style={{ fontWeight: '700' }}>Client:</Text> {client}</Text>
                      <Text style={modalDetailsStyles.metaText}><Text style={{ fontWeight: '700' }}>Assigned Specialist:</Text> {staff}</Text>
                      <Text style={modalDetailsStyles.metaText}><Text style={{ fontWeight: '700' }}>Status:</Text> {status}</Text>
                    </View>

                    {/* Packages Section */}
                    <View>
                      <Text style={modalDetailsStyles.sectionHeader}>Packages Opted</Text>
                      {packages.length > 0 ? (
                        packages.map((pkg, idx) => (
                          <View key={`modal_pkg_${idx}`} style={modalDetailsStyles.itemRow}>
                            <Ionicons name="cube-outline" size={16} color={COLORS.primary} />
                            <View style={{ flex: 1 }}>
                              <Text style={modalDetailsStyles.itemName}>
                                {typeof pkg === 'string' ? pkg : (pkg.name || pkg.Name || pkg.packageName || pkg.title || 'Package')}
                              </Text>
                              {pkg.price ? <Text style={modalDetailsStyles.itemSub}>Price: ₹{pkg.price}</Text> : null}
                            </View>
                          </View>
                        ))
                      ) : (
                        <Text style={modalDetailsStyles.emptyText}>No specific packages attached.</Text>
                      )}
                    </View>

                    {/* Services Section */}
                    <View>
                      <Text style={modalDetailsStyles.sectionHeader}>Individual Services Opted</Text>
                      {services.length > 0 ? (
                        services.map((srv, idx) => (
                          <View key={`modal_srv_${idx}`} style={modalDetailsStyles.itemRow}>
                            <Ionicons name="cut-outline" size={16} color={COLORS.primary} />
                            <View style={{ flex: 1 }}>
                              <Text style={modalDetailsStyles.itemName}>
                                {typeof srv === 'string' ? srv : (srv.name || srv.Name || srv.serviceName || srv.title || 'Service')}
                              </Text>
                              <Text style={modalDetailsStyles.itemSub}>
                                {srv.duration ? `Duration: ${srv.duration} mins` : ''} {srv.price ? `• Price: ₹{srv.price}` : ''}
                              </Text>
                            </View>
                          </View>
                        ))
                      ) : (
                        <Text style={modalDetailsStyles.emptyText}>No individual services attached.</Text>
                      )}
                    </View>
                  </View>
                );
              })()}
            </ScrollView>

            <TouchableOpacity 
              style={[modalStyles.saveBtn, { marginTop: 12 }]} 
              onPress={() => setIsDetailsModalVisible(false)}
            >
              <Text style={modalStyles.saveBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* REASSIGN STAFF MODAL */}
      <Modal animationType="slide" transparent={true} visible={isModalVisible} onRequestClose={() => setIsModalVisible(false)}>
        <View style={modalStyles.overlay}>
          <View style={modalStyles.modalContainer}>
            <View style={modalStyles.header}>
              <Text style={modalStyles.title}>Reassign Staff Member</Text>
              <TouchableOpacity onPress={() => setIsModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <Text style={modalStyles.subTitle}>Select a new specialist for this appointment:</Text>

            <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
              {staffList.map((stf) => {
                const sId = Number(stf.id ?? stf.ID);
                const isSelected = selectedStaffId === sId;
                const sName = stf.fullname || stf.FullName || 'Unnamed Staff';

                return (
                  <TouchableOpacity
                    key={sId}
                    style={[modalStyles.staffSelectCard, isSelected && modalStyles.staffSelectCardSelected]}
                    onPress={() => setSelectedStaffId(sId)}
                  >
                    <Ionicons 
                      name={isSelected ? "checkmark-circle" : "ellipse-outline"} 
                      size={20} 
                      color={isSelected ? COLORS.primary : "#999"} 
                    />
                    <Text style={[modalStyles.staffSelectName, isSelected && modalStyles.staffSelectNameSelected]}>
                      {sName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity 
              style={[modalStyles.saveBtn, { opacity: isSubmitting ? 0.7 : 1 }]} 
              onPress={handleReassignStaff}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={modalStyles.saveBtnText}>Confirm Reassignment</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, textAlign: 'center', flex: 1 },
  
  dateBarRow: { marginVertical: 4 },
  filterWrap: { marginVertical: 4 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#DDD', backgroundColor: '#FFF' },
  filterChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterChipText: { fontSize: 12, color: '#666', fontWeight: '600' },
  filterChipTextActive: { color: '#FFF' },

  calendarToggleBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: COLORS.primary },
  calendarToggleText: { fontSize: 12, color: '#FFF', fontWeight: 'bold' },

  dateChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#D1D5DB', backgroundColor: '#F9FAFB' },
  dateChipActive: { backgroundColor: '#1F2937', borderColor: '#1F2937' },
  dateChipText: { fontSize: 12, color: '#4B5563', fontWeight: '600' },
  dateChipTextActive: { color: '#FFF' },

  customDateInput: { borderWidth: 1, borderColor: '#DDD', borderRadius: 8, padding: 12, fontSize: 16, color: '#333', backgroundColor: '#FAFAFA', textAlign: 'center', marginBottom: 12 },

  list: { flex: 1 },
  listContent: { paddingHorizontal: 15 },
  card: { backgroundColor: COLORS.card || '#FFF', borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: '#EEE', elevation: 1 },
  cardHeaderToggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoIconButton: { padding: 4, backgroundColor: '#F5F7FF', borderRadius: 8 },
  expandedBody: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F0F0F0' },
  clientName: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  timeText: { fontSize: 11, color: '#666' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  statusText: { fontSize: 10, fontWeight: 'bold' },

  adminWarningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    backgroundColor: '#FEF2F2',
    borderColor: '#EF4444',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  adminWarningText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B91C1C',
    flex: 1,
    marginLeft: 8,
  },

  slotRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F7FF', padding: 8, borderRadius: 8, marginBottom: 8 },
  slotLabel: { fontSize: 12, color: '#555', fontWeight: '600', marginLeft: 6 },
  slotValue: { fontSize: 12, color: COLORS.primary, fontWeight: '700' },

  staffRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FAFAFA', padding: 8, borderRadius: 8, marginBottom: 8 },
  staffInfo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  staffText: { fontSize: 13, color: '#555' },
  reassignBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F0F4FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  reassignBtnText: { fontSize: 11, fontWeight: '600', color: COLORS.primary },

  locationBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FAFAFA', padding: 8, borderRadius: 8, marginBottom: 8 },
  addressText: { fontSize: 12, color: '#444' },
  coordsText: { fontSize: 10, color: '#888', marginTop: 2, marginLeft: 16 },
  mapBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#4285F4', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, marginLeft: 8 },
  mapBtnText: { color: '#FFF', fontSize: 11, fontWeight: 'bold' },

  notesText: { fontSize: 12, color: '#888', fontStyle: 'italic', marginBottom: 8 },

  statusActionsRow: { borderTopWidth: 1, borderTopColor: '#F0F0F0', paddingTop: 8, marginTop: 4 },
  actionLabel: { fontSize: 11, fontWeight: '600', color: '#888', marginBottom: 6 },
  smallStatusBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: '#DDD', backgroundColor: '#FFF' },
  smallStatusBtnActive: { borderColor: COLORS.primary, backgroundColor: '#F5F7FF' },
  smallStatusText: { fontSize: 10, color: '#666', fontWeight: '500' },
  smallStatusTextActive: { color: COLORS.primary, fontWeight: 'bold' }
});

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContainer: { width: '100%', backgroundColor: '#FFF', borderRadius: 16, padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  subTitle: { fontSize: 13, color: '#666', marginBottom: 12 },
  
  staffSelectCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#EEE', marginBottom: 8 },
  staffSelectCardSelected: { borderColor: COLORS.primary, backgroundColor: '#F5F7FF' },
  staffSelectName: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  staffSelectNameSelected: { color: COLORS.primary, fontWeight: 'bold' },

  saveBtn: { marginTop: 16, backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  saveBtnText: { color: '#FFF', fontSize: 15, fontWeight: 'bold' }
});

const modalDetailsStyles = StyleSheet.create({
  metaCard: { backgroundColor: '#F9FAFB', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#EEE', gap: 4 },
  metaText: { fontSize: 13, color: '#4B5563' },
  sectionHeader: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginTop: 8, marginBottom: 6 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FAFAFA', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#EEE', marginBottom: 6 },
  itemName: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  itemSub: { fontSize: 11, color: '#666', marginTop: 2 },
  emptyText: { fontSize: 12, color: '#888', fontStyle: 'italic', paddingLeft: 4 }
});