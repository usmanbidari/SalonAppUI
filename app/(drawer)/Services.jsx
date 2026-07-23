import { useRouter } from 'expo-router';
import { Alert, FlatList, Modal, ScrollView, Text, TextInput, TouchableOpacity, View, StyleSheet, Platform, StatusBar } from 'react-native';
import { useCallback, useEffect, useState } from 'react';
import { COLORS } from '@/constants/colors';
import { Ionicons } from '@expo/vector-icons';
import SearchBar from '@/components/SearchBar';
import { API_URL } from '@/constants/api';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import CustomDropdown from '@/components/CustomDropdown'; 

export default function Services() {
  const router = useRouter();
  const insets = useSafeAreaInsets(); // Pull safe area insets for exact modal padding
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [name, setName] = useState('');
  const [duration, setDuration] = useState('');
  const [bufferTime, setBufferTime] = useState('');
  const [price, setPrice] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [svcRes, catRes] = await Promise.all([
        fetch(`${API_URL}/services`),
        fetch(`${API_URL}/services/categories`) 
      ]);
      const servicesData = await svcRes.json();
      const categoriesData = await catRes.json();
      setServices(Array.isArray(servicesData.services) ? servicesData.services : []);
      setCategories(Array.isArray(categoriesData.categories) ? categoriesData.categories : []);
    } catch (error) {
      console.error('Fetch error:', error);
      Alert.alert('Error', 'Unable to load data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingServiceId(null);
    setName(''); setDuration(''); setBufferTime(''); setPrice('');
    setSelectedCategoryId('');
    setIsModalVisible(true);
  };

  const openEditModal = (service) => {
    setModalMode('edit');
    setEditingServiceId(service.id);
    setName(service.name || '');
    setDuration(service.duration?.toString() || '');
    setBufferTime(service.buffertime?.toString() || '');
    setPrice(service.price?.toString() || '');
    setSelectedCategoryId(service.categoryid || ''); 
    setIsModalVisible(true);
  };

  const handleSaveService = async () => {
    if (!name.trim() || isNaN(Number(duration)) || isNaN(Number(price))) {
      Alert.alert('Validation', 'Name, duration, and price are required.');
      return;
    }
    try {
      const payload = { 
        name: name.trim(), 
        duration: Number(duration), 
        bufferTime: Number(bufferTime || 0), 
        price: Number(price),
        categoryId: selectedCategoryId || null 
      };
      const url = modalMode === 'edit' ? `${API_URL}/services/${editingServiceId}` : `${API_URL}/services`;
      const response = await fetch(url, {
        method: modalMode === 'edit' ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Failed to save service.');
      await fetchData();
      setIsModalVisible(false);
      Alert.alert('Success', 'Service saved successfully.');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const dropdownCategories = categories.map(cat => ({ label: cat.name, value: cat.id }));
  const currentCategory = dropdownCategories.find(c => c.value === selectedCategoryId) || null;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.header} edges={['top']}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Services</Text>
        <View style={{ width: 32 }} />
      </SafeAreaView>

      <SearchBar searchQuery={searchQuery} onSearch={setSearchQuery} placeholder="Search services..." />

      <TouchableOpacity style={styles.saveButtonContainer} onPress={openCreateModal}>
        <Text style={styles.saveButtonText}>+ New Service</Text>
      </TouchableOpacity>

      <FlatList
        data={services.filter((s) => s.name?.toLowerCase().includes(searchQuery.toLowerCase()))}
        keyExtractor={(item) => item.id?.toString()}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.details}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.info}>Price: ₹{Number(item.price).toFixed(2)} | {item.categoryname || 'No Category'}</Text>
            </View>
            <TouchableOpacity style={styles.actionButton} onPress={() => openEditModal(item)}>
              <Ionicons name="pencil" size={20} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        )}
      />

      <Modal visible={isModalVisible} animationType="slide" statusBarTranslucent={true}>
        {/* Replaced SafeAreaView with dynamic padded View for universal fix */}
        <View style={[
          styles.modalWrapper, 
          { paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : Math.max(insets.top, 20) }
        ]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setIsModalVisible(false)}>
              <Ionicons name="close" size={28} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{modalMode === 'edit' ? 'Edit Service' : 'New Service'}</Text>
            <View style={{ width: 28 }} />
          </View>

          <ScrollView 
            showsVerticalScrollIndicator={false} 
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 40) }}
          >
            <Text style={styles.label}>Category</Text>
            {Platform.OS === "ios" ? (
              <View style={{ marginBottom: 16 }}>
                <CustomDropdown label="Choose Category" data={dropdownCategories} onSelect={(item) => setSelectedCategoryId(item.value)} selectedValue={currentCategory} width='100%' />
              </View>
            ) : (
              <View style={styles.androidpickerWrapper}>
                <Picker selectedValue={selectedCategoryId} onValueChange={(val) => setSelectedCategoryId(val)} style={{ height: 50 }}>
                  <Picker.Item label="-- Select Category --" value="" />
                  {categories.map((c) => <Picker.Item key={c.id} label={c.name} value={c.id} />)}
                </Picker>
              </View>
            )}

            <Text style={styles.label}>Service Name</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} />
            
            <Text style={styles.label}>Duration (min)</Text>
            <TextInput style={styles.input} value={duration} onChangeText={setDuration} keyboardType="numeric" />

            <Text style={styles.label}>Buffer Time (min)</Text>
            <TextInput style={styles.input} value={bufferTime} onChangeText={setBufferTime} keyboardType="numeric" />

            <Text style={styles.label}>Price</Text>
            <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="numeric" />

            <TouchableOpacity style={styles.modalSaveButton} onPress={handleSaveService}>
              <Text style={styles.modalSaveButtonText}>Save Service</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF9F6' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingBottom: 10, backgroundColor: '#FAF9F6' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  saveButtonContainer: { margin: 15, backgroundColor: COLORS.primary, borderRadius: 10, padding: 15, alignItems: 'center' },
  saveButtonText: { color: COLORS.white, fontWeight: '700' },
  card: { backgroundColor: COLORS.white, borderRadius: 16, marginHorizontal: 15, marginBottom: 12, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  details: { flex: 1 },
  name: { color: COLORS.text, fontSize: 16, fontWeight: '700' },
  info: { color: COLORS.textLight, fontSize: 14 },
  actionButton: { padding: 8 },
  // Modal Styles
  modalWrapper: { flex: 1, backgroundColor: '#FAF9F6' }, // Removed SafeAreaView behavior, relies on dynamic padding now
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  label: { fontSize: 16, fontWeight: '500', marginTop: 12, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 14, backgroundColor: COLORS.white },
  modalSaveButton: { marginTop: 30, backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 15, alignItems: 'center' },
  modalSaveButtonText: { color: COLORS.white, fontWeight: '700' },
  androidpickerWrapper: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, backgroundColor: COLORS.white, marginBottom: 16 }
});