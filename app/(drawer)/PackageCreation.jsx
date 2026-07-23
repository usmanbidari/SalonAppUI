import { useRouter } from 'expo-router';
import { Alert, FlatList, Modal, ScrollView, Text, TextInput, TouchableOpacity, View, StatusBar, Platform } from 'react-native';
import { useCallback, useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import SearchBar from '@/components/SearchBar';
import { API_URL } from '@/constants/api';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { styles } from '../../assets/styles/home.styles';
import { COLORS } from '../../constants/colors';

export default function Packages() {
  const router = useRouter();
  const insets = useSafeAreaInsets(); // Pull safe area insets for precise padding
  const [packages, setPackages] = useState([]);
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [editingPackageId, setEditingPackageId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [packagePrice, setPackagePrice] = useState('');
  const [selectedServiceIds, setSelectedServiceIds] = useState([]);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [pkgRes, srvRes] = await Promise.all([
        fetch(`${API_URL}/package`),
        fetch(`${API_URL}/services`) 
      ]);
      const pkgData = await pkgRes.json();
      const srvData = await srvRes.json();
      
      setPackages(Array.isArray(pkgData.packages) ? pkgData.packages : []);
      const servicesList = Array.isArray(srvData.services) ? srvData.services : (Array.isArray(srvData) ? srvData : []);
      setServices(servicesList);
    } catch (error) {
      console.error('Fetch error:', error);
      Alert.alert('Error', 'Unable to load configuration data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingPackageId(null);
    setName('');
    setDescription('');
    setPackagePrice('');
    setSelectedServiceIds([]);
    setIsModalVisible(true);
  };

  const openEditModal = (pkg) => {
    setModalMode('edit');
    setEditingPackageId(pkg.id);
    setName(pkg.name || '');
    setDescription(pkg.description || '');
    setPackagePrice(pkg.packageprice?.toString() || '');
    const itemIds = pkg.items ? pkg.items.map(i => i.service_id) : [];
    setSelectedServiceIds(itemIds);
    setIsModalVisible(true);
  };

  const toggleServiceSelection = (serviceId) => {
    if (selectedServiceIds.includes(serviceId)) {
      setSelectedServiceIds(selectedServiceIds.filter(id => id !== serviceId));
    } else {
      setSelectedServiceIds([...selectedServiceIds, serviceId]);
    }
  };

  // Live calculation of original services price sum
  const calculatedOriginalPrice = selectedServiceIds.reduce((sum, sId) => {
    const s = services.find(item => item.id === sId);
    return sum + (s ? Number(s.price) : 0);
  }, 0);

  const handleSavePackage = async () => {
    if (!name.trim() || isNaN(Number(packagePrice)) || selectedServiceIds.length === 0) {
      Alert.alert('Validation', 'Name, valid package price, and at least one service are required.');
      return;
    }
    try {
      const payload = { 
        name: name.trim(), 
        description: description.trim(),
        packagePrice: Number(packagePrice),
        isActive: true,
        serviceIds: selectedServiceIds
      };
      
      const url = modalMode === 'edit' ? `${API_URL}/package/${editingPackageId}` : `${API_URL}/package`;
      const response = await fetch(url, {
        method: modalMode === 'edit' ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      
      if (!response.ok) throw new Error('Failed to save package bundle.');
      await fetchData();
      setIsModalVisible(false);
      Alert.alert('Success', 'Package saved successfully.');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const handleDeletePackage = (id) => {
    Alert.alert('Confirm Delete', 'Are you sure you want to delete this package?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await fetch(`${API_URL}/package/${id}`, { method: 'DELETE' });
            if (!response.ok) throw new Error('Failed to delete package.');
            await fetchData();
            Alert.alert('Success', 'Package deleted successfully.');
          } catch (error) {
            Alert.alert('Error', error.message);
          }
        }
      }
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.header} edges={['top']}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Packages & Bundles</Text>
        <View style={{ width: 32 }} />
      </SafeAreaView>

      <SearchBar searchQuery={searchQuery} onSearch={setSearchQuery} placeholder="Search packages..." />

      <TouchableOpacity style={styles.addButton} onPress={openCreateModal}>
        <Ionicons name="add" size={20} color={COLORS.white} />
        <Text style={styles.addButtonText}>New Package</Text>
      </TouchableOpacity>

      <FlatList
        style={styles.transactionsList}
        contentContainerStyle={styles.transactionsListContent}
        data={packages.filter((p) => p.name?.toLowerCase().includes(searchQuery.toLowerCase()))}
        keyExtractor={(item, index) => item.id ? `pkg_${item.id}` : `pkg_index_${index}`}
        renderItem={({ item }) => (
          <View style={styles.transactionCard}>
            <View style={styles.transactionContent}>
              <View style={styles.categoryIconContainer}>
                <Ionicons name="gift-outline" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.transactionLeft}>
                <Text style={styles.transactionTitle}>{item.name}</Text>
                {item.description ? <Text style={styles.transactionSubtitle}>{item.description}</Text> : null}
                <Text style={styles.transactionCategory}>
                  Includes: {item.items && item.items.length > 0 ? item.items.map(i => i.name).join(', ') : 'No services attached'}
                </Text>
                <Text style={styles.transactionDate}>Total Duration: {item.totalduration || 0} mins</Text>
              </View>
              <View style={styles.transactionRight}>
                <Text style={[styles.transactionAmount, { color: COLORS.primary }]}>₹{Number(item.packageprice).toFixed(2)}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.deleteButton} onPress={() => openEditModal(item)}>
              <Ionicons name="pencil" size={18} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteButton} onPress={() => handleDeletePackage(item.id)}>
              <Ionicons name="trash-outline" size={18} color="#e53e3e" />
            </TouchableOpacity>
          </View>
        )}
      />

      <Modal visible={isModalVisible} animationType="slide" statusBarTranslucent={true}>
        {/* Switched SafeAreaView to View and applied dynamic padding fix */}
        <View style={[
          styles.container, 
          { 
            flex: 1, 
            paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : Math.max(insets.top, 20) 
          }
        ]}>
          <View style={[styles.header, { paddingHorizontal: 20, paddingTop: 10 }]}>
            <TouchableOpacity onPress={() => setIsModalVisible(false)}>
              <Ionicons name="close" size={28} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{modalMode === 'edit' ? 'Edit Package' : 'New Package'}</Text>
            <View style={{ width: 28 }} />
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}>
            <Text style={styles.sectionTitle}>Package Name</Text>
            <TextInput style={[styles.balanceCard, { padding: 14, color: COLORS.text }]} value={name} onChangeText={setName} placeholder="e.g. Weekend Glow Combo" placeholderTextColor={COLORS.textLight} />
            
            <Text style={styles.sectionTitle}>Description</Text>
            <TextInput style={[styles.balanceCard, { padding: 14, height: 80, color: COLORS.text, textAlignVertical: 'top' }]} multiline value={description} onChangeText={setDescription} placeholder="Brief package description..." placeholderTextColor={COLORS.textLight} />

            <Text style={styles.sectionTitle}>Select Services (Multi-Select)</Text>
            {services
              .filter((srv, index, self) => index === self.findIndex((s) => s.id === srv.id)) // Prevents duplicate IDs from crashing React
              .map((srv, index) => {
                const isSelected = selectedServiceIds.includes(srv.id);
                return (
                  <TouchableOpacity 
                    key={`srv_${srv.id}_${index}`} 
                    style={[styles.serviceCard, isSelected && styles.serviceCardSelected, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', aspectRatio: undefined, height: 60, paddingHorizontal: 15 }]}
                    onPress={() => toggleServiceSelection(srv.id)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.transactionTitle, isSelected && { color: COLORS.primary }]}>{srv.name}</Text>
                      <Text style={styles.transactionSubtitle}>₹{srv.price} | {srv.duration}m</Text>
                    </View>
                    <Ionicons name={isSelected ? "checkbox" : "square-outline"} size={22} color={isSelected ? COLORS.primary : COLORS.textLight} />
                  </TouchableOpacity>
                );
              })}

            <View style={[styles.balanceCard, { marginTop: 15, padding: 15 }]}>
              <Text style={styles.balanceTitle}>Sum of Original Services Price</Text>
              <Text style={[styles.balanceAmount, { fontSize: 24, marginBottom: 0 }]}>₹{calculatedOriginalPrice.toFixed(2)}</Text>
            </View>

            <Text style={styles.sectionTitle}>Discounted Package Price (₹)</Text>
            <TextInput style={[styles.balanceCard, { padding: 14, color: COLORS.text }]} value={packagePrice} onChangeText={setPackagePrice} keyboardType="numeric" placeholder="80.00" placeholderTextColor={COLORS.textLight} />
          </ScrollView>

          <View style={styles.fixedBottomButton}>
            <TouchableOpacity style={styles.nextButton} onPress={handleSavePackage}>
              <Text style={styles.nextButtonText}>Save Package</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}