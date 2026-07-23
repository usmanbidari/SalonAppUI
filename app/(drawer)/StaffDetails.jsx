import { useRouter } from 'expo-router';
import { Alert, FlatList, Modal, RefreshControl, ScrollView, Text, TextInput, TouchableOpacity, View, StyleSheet, Platform, StatusBar } from 'react-native';
import { useCallback, useEffect, useState } from 'react';
import { styles } from '../../assets/styles/create.styles';
import { COLORS } from '@/constants/colors';
import { Ionicons } from '@expo/vector-icons';
import NoTransactionsFound from '@/components/NoTransactionsFound';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import SearchBar from '@/components/SearchBar';
import { API_URL } from '@/constants/api';

export default function StaffDetails() {
  const router = useRouter();
  const insets = useSafeAreaInsets(); // Pull safe area insets for precise padding
  const [staffList, setStaffList] = useState([]);
  const [servicesList, setServicesList] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [editingStaffId, setEditingStaffId] = useState(null);
  
  // Form states
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedServiceIds, setSelectedServiceIds] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  // Helper function to mask phone number limiting to last 4 digits visible
  const maskPhoneNumber = (phoneNumber) => {
    if (!phoneNumber) return 'No phone';
    const cleaned = phoneNumber.replace(/\D/g, '').slice(-10);
    if (cleaned.length <= 4) return cleaned;
    const lastFour = cleaned.slice(-4);
    const maskedPart = '*'.repeat(cleaned.length - 4);
    return `${maskedPart}${lastFour}`;
  };

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [staffRes, servicesRes] = await Promise.all([
        fetch(`${API_URL}/staff`),
        fetch(`${API_URL}/services`).catch(() => null)
      ]);

      const staffData = await staffRes.json();
      setStaffList(Array.isArray(staffData.staff) ? staffData.staff : []);

      if (servicesRes && servicesRes.ok) {
        const servicesData = await servicesRes.json();
        setServicesList(Array.isArray(servicesData.services) ? servicesData.services : []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', 'Unable to load staff and services.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingStaffId(null);
    setFullName('');
    setPhone('');
    setEmail('');
    setSelectedServiceIds([]);
    setIsModalVisible(true);
  };

  const openEditModal = (staff) => {
    const staffId = staff.id ?? staff.ID;
    setModalMode('edit');
    setEditingStaffId(staffId);
    setFullName(staff.fullname || staff.FullName || '');
    setPhone(staff.phone || staff.Phone || '');
    setEmail(staff.email || staff.Email || '');
    
    const rawServices = staff.services || [];
    const normalizedServiceIds = rawServices.map(s => Number(s.id ?? s.ID ?? s));
    setSelectedServiceIds(normalizedServiceIds);

    setIsModalVisible(true);
  };

  const handlePhoneChange = (text) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 10);
    setPhone(cleaned);
  };

  const toggleServiceSelection = (serviceId) => {
    const numericId = Number(serviceId);
    setSelectedServiceIds(prev => 
      prev.includes(numericId) ? prev.filter(id => id !== numericId) : [...prev, numericId]
    );
  };

  const handleSaveStaff = async () => {
    if (!fullName.trim() || !phone.trim()) {
      Alert.alert('Validation', 'Full name and phone are required.');
      return;
    }

    if (phone.trim().length !== 10) {
      Alert.alert('Validation', 'Phone number must be exactly 10 digits.');
      return;
    }

    setIsSaving(true);

    const payload = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim() || null,
      services: selectedServiceIds
    };

    try {
      const method = modalMode === 'edit' ? 'PUT' : 'POST';
      const url = modalMode === 'edit' ? `${API_URL}/staff/${editingStaffId}` : `${API_URL}/staff`;
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const responseData = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(responseData?.error || 'Failed to save staff member.');
      }

      await fetchData();
      setIsModalVisible(false);
      Alert.alert('Success', modalMode === 'edit' ? 'Staff updated successfully.' : 'Staff created successfully.');
    } catch (error) {
      console.error('Error saving staff:', error);
      Alert.alert('Error', error.message || 'Unable to save staff.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteStaff = async (id) => {
    Alert.alert('Delete Staff', 'Are you sure you want to delete this staff member?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await fetch(`${API_URL}/staff/${id}`, { method: 'DELETE' });
            const responseData = await response.json().catch(() => null);

            if (!response.ok) {
              throw new Error(responseData?.error || 'Failed to delete staff member.');
            }
            await fetchData();
            Alert.alert('Deleted', 'Staff member deleted successfully.');
          } catch (error) {
            console.error('Error deleting staff:', error);
            Alert.alert('Error', error.message || 'Unable to delete staff.');
          }
        },
      },
    ]);
  };

  const filteredStaff = staffList.filter((staff) => {
    const q = searchQuery.toLowerCase();
    const name = staff.fullname || staff.FullName || '';
    const ph = staff.phone || staff.Phone || '';
    const em = staff.email || staff.Email || '';
    return name.toLowerCase().includes(q) || ph.toLowerCase().includes(q) || em.toLowerCase().includes(q);
  });

  // Group services by category name
  const groupedServices = servicesList.reduce((acc, srv) => {
    const categoryName = srv.categoryname || srv.CategoryName || srv.category || srv.Category || 'General Services';
    if (!acc[categoryName]) {
      acc[categoryName] = [];
    }
    acc[categoryName].push(srv);
    return acc;
  }, {});

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Staff Details</Text>
        <View style={{ width: 32 }} />
      </SafeAreaView>

      <SearchBar searchQuery={searchQuery} onSearch={setSearchQuery} placeholder="Search staff..." />

      <View style={styles.header}>
        <View />
        <TouchableOpacity style={[styles.saveButtonContainer, styles.newCategoryButtonContainer]} onPress={openCreateModal}>
          <Text style={styles.saveButton}>+ New Staff</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        style={styles.transactionsList}
        contentContainerStyle={[styles.transactionsListContent, { paddingBottom: 40 }]}
        data={filteredStaff}
        keyExtractor={(item) => (item.id ?? item.ID)?.toString() ?? item.email ?? Math.random().toString()}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<NoTransactionsFound />}
        renderItem={({ item }) => {
          const staffId = item.id ?? item.ID;
          const staffName = item.fullname || item.FullName || 'Unnamed Staff';
          const rawPhone = item.phone || item.Phone || '';
          const staffPhone = maskPhoneNumber(rawPhone);

          return (
            <View style={staffStyles.card}>
              <View style={staffStyles.details}>
                <Text style={staffStyles.name}>{staffName}</Text>
                <Text style={staffStyles.info}>{staffPhone}</Text>
              </View>
              <View style={staffStyles.actions}>
                <TouchableOpacity style={staffStyles.actionButton} onPress={() => openEditModal(item)}>
                  <Ionicons name="pencil" size={20} color={COLORS.primary} />
                </TouchableOpacity>
                <TouchableOpacity style={staffStyles.actionButton} onPress={() => handleDeleteStaff(staffId)}>
                  <Ionicons name="trash" size={20} color={COLORS.expense || '#E74C3C'} />
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
        showsVerticalScrollIndicator={false}
      />

      <Modal animationType="slide" transparent={false} visible={isModalVisible} onRequestClose={() => setIsModalVisible(false)}>
        {/* Switched SafeAreaView to standard View and mapped dynamic padding for universal fit */}
        <View style={[
          modalStyles.container, 
          { paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : Math.max(insets.top, 20) }
        ]}>
          <View style={modalStyles.header}>
            <TouchableOpacity style={modalStyles.closeButton} onPress={() => setIsModalVisible(false)}>
              <Ionicons name="close" size={28} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={modalStyles.title}>{modalMode === 'edit' ? 'Edit Staff' : 'New Staff'}</Text>
            <View style={{ width: 28 }} />
          </View>

          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 40) }} showsVerticalScrollIndicator={false}>
            <Text style={modalStyles.label}>Full Name</Text>
            <TextInput style={modalStyles.input} placeholder="John Doe" placeholderTextColor={COLORS.textLight} value={fullName} onChangeText={setFullName} />

            <Text style={modalStyles.label}>Phone (10 Digits)</Text>
            <TextInput 
              style={modalStyles.input} 
              placeholder="9876543210" 
              placeholderTextColor={COLORS.textLight} 
              value={phone} 
              onChangeText={handlePhoneChange} 
              keyboardType="phone-pad" 
              maxLength={10} 
            />

            <Text style={modalStyles.label}>Email</Text>
            <TextInput style={modalStyles.input} placeholder="jane@example.com" placeholderTextColor={COLORS.textLight} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

            <Text style={modalStyles.label}>Assigned Services (Certifications)</Text>
            <Text style={modalStyles.subLabel}>Select services categorized below:</Text>
            
            {Object.keys(groupedServices).length > 0 ? (
              Object.entries(groupedServices).map(([categoryName, srvArray]) => (
                <View key={categoryName} style={modalStyles.categoryGroup}>
                  <Text style={modalStyles.categoryHeader}>{categoryName}</Text>
                  <View style={modalStyles.servicesGrid}>
                    {srvArray.map(srv => {
                      const srvId = Number(srv.id ?? srv.ID);
                      const srvName = srv.name ?? srv.Name;
                      const isSelected = selectedServiceIds.includes(srvId);
                      return (
                        <TouchableOpacity 
                          key={srvId} 
                          style={[modalStyles.serviceChip, isSelected && modalStyles.serviceChipSelected]}
                          onPress={() => toggleServiceSelection(srvId)}
                        >
                          <Ionicons name={isSelected ? "checkbox" : "square-outline"} size={18} color={isSelected ? COLORS.primary : COLORS.textLight} />
                          <Text style={[modalStyles.serviceChipText, isSelected && modalStyles.serviceChipTextSelected]}>{srvName}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))
            ) : (
              <Text style={modalStyles.noServicesText}>No services available to assign.</Text>
            )}

            <TouchableOpacity style={[modalStyles.saveButton, { opacity: isSaving ? 0.7 : 1 }]} onPress={handleSaveStaff} disabled={isSaving}>
              <Text style={modalStyles.saveButtonText}>{isSaving ? 'Saving...' : modalMode === 'edit' ? 'Update Staff' : 'Save Staff'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const staffStyles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    marginHorizontal: 15,
    marginBottom: 12,
    padding: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  details: { flex: 1, paddingRight: 12 },
  name: { color: COLORS.text, fontSize: 16, fontWeight: '700', marginBottom: 6 },
  info: { color: COLORS.textLight, fontSize: 14, marginBottom: 4 },
  actions: { flexDirection: 'row', gap: 12 },
  actionButton: { width: 36, height: 36, borderRadius: 12, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' },
});

const modalStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background }, // Removed hardcoded universal padding
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, paddingHorizontal: 20 },
  closeButton: { padding: 5, marginLeft: -5 }, // Offset to visually align the X nicely
  title: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  label: { fontSize: 16, fontWeight: '500', marginTop: 16, marginBottom: 4, color: COLORS.text },
  subLabel: { fontSize: 12, color: COLORS.textLight, marginBottom: 10 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 14, backgroundColor: COLORS.white, color: COLORS.text },
  
  categoryGroup: { marginTop: 12, backgroundColor: '#FAFAFA', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#EEE' },
  categoryHeader: { fontSize: 13, fontWeight: 'bold', color: COLORS.primary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  servicesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  serviceChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white },
  serviceChipSelected: { borderColor: COLORS.primary, backgroundColor: '#F5F7FF' },
  serviceChipText: { fontSize: 12, color: COLORS.text, fontWeight: '500' },
  serviceChipTextSelected: { color: COLORS.primary, fontWeight: 'bold' },
  noServicesText: { fontSize: 13, color: COLORS.textLight, fontStyle: 'italic', marginTop: 8 },

  saveButton: { marginTop: 30, backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 15, alignItems: 'center' },
  saveButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
});