import { useRouter, Redirect, useLocalSearchParams } from 'expo-router';
import { TouchableOpacity, Text, View, StyleSheet, ScrollView, Image, StatusBar, Modal, RefreshControl } from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '@/constants/api';
import PageLoader from '@/components/PageLoader';
import { COLORS } from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Dynamic fallback icons based on service/package names
const getFallbackIcon = (title = '') => {
  const name = title.toLowerCase();
  if (name.includes('hair') || name.includes('trim') || name.includes('cut') || name.includes('style')) {
    return 'cut-outline';
  }
  if (name.includes('body') || name.includes('polish') || name.includes('massage') || name.includes('spa')) {
    return 'body-outline';
  }
  if (name.includes('face') || name.includes('facial') || name.includes('glow') || name.includes('skin')) {
    return 'sparkles-outline';
  }
  if (name.includes('combo') || name.includes('package') || name.includes('bundle')) {
    return 'gift-outline';
  }
  return 'color-wand-outline';
};

export default function Page() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [userData, setUserData] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [categoriesList, setCategoriesList] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('ALL');
  const [sections, setSections] = useState([]);
  const [packages, setPackages] = useState([]);
  const [allServices, setAllServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedServiceIds, setSelectedServiceIds] = useState([]);
  const [selectedPackageIds, setSelectedPackageIds] = useState([]);
  const navigation = useNavigation();

  // Package Details Modal State
  const [isDetailsModalVisible, setIsDetailsModalVisible] = useState(false);
  const [selectedPackageDetails, setSelectedPackageDetails] = useState(null);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const session = await AsyncStorage.getItem('user_session');
        if (session) {
          const parsed = JSON.parse(session);
          setUserData(parsed);
          const rawRole = parsed?.role || parsed?.Role || 'customer';
          setUserRole(String(rawRole).trim().toLowerCase());
        }
      } catch (error) {
        console.error('Failed to load user session', error);
      }
    };
    fetchSession();
  }, []);

  const fetchAndGroupData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    try {
      const [svcRes, catRes, pkgRes] = await Promise.all([
        fetch(`${API_URL}/services`),
        fetch(`${API_URL}/services/categories`),
        fetch(`${API_URL}/package`)
      ]);
      const svcData = await svcRes.json();
      const catData = await catRes.json();
      const pkgData = await pkgRes.json();
      
      const services = Array.isArray(svcData.services) ? svcData.services : [];
      const categories = Array.isArray(catData.categories) ? catData.categories : [];
      
      setAllServices(services);
      setCategoriesList(categories);
      setPackages(Array.isArray(pkgData.packages) ? pkgData.packages : []);

      const grouped = categories.map(cat => ({
        id: cat.id,
        title: cat.name,
        data: services.filter(svc => svc.categoryid === cat.id)
      })).filter(section => section.data.length > 0);
      
      setSections(grouped);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchAndGroupData(); }, [fetchAndGroupData]);

  // 👇 NEW LISTENER: Clears checkboxes when a booking finishes and sends the reset signal
  useEffect(() => {
    if (params.resetCatalog === 'true') {
      setSelectedServiceIds([]);
      setSelectedPackageIds([]);
      
      // Clear the signal so it doesn't get stuck in a loop
      router.setParams({ resetCatalog: '' });
    }
  }, [params.resetCatalog]);

  const onRefresh = () => {
    fetchAndGroupData(true);
  };

  const openDetailsModal = (pkg) => {
    setSelectedPackageDetails(pkg);
    setIsDetailsModalVisible(true);
  };

  const toggleServiceSelection = (serviceId) => {
    if (selectedServiceIds.includes(serviceId)) {
      setSelectedServiceIds(selectedServiceIds.filter(id => id !== serviceId));
    } else {
      setSelectedServiceIds([...selectedServiceIds, serviceId]);
    }
  };

  const togglePackageSelection = (pkgId) => {
    if (selectedPackageIds.includes(pkgId)) {
      setSelectedPackageIds(selectedPackageIds.filter(id => id !== pkgId));
    } else {
      setSelectedPackageIds([...selectedPackageIds, pkgId]);
    }
  };

  const handleNextPress = () => {
    const selectedPackagesData = packages.filter(p => selectedPackageIds.includes(p.id));
    const selectedServicesData = allServices.filter(s => selectedServiceIds.includes(s.id));

    router.push({
      pathname: '/schedule',
      params: {
        selectedPackages: JSON.stringify(selectedPackagesData),
        selectedServices: JSON.stringify(selectedServicesData)
      }
    });
  };

  // 🛡️ STAFF ROUTE GUARD: Redirect Staff directly to Appointment Management
  if (userRole === 'staff') {
    return <Redirect href="/(drawer)/(tabs)/AppointmentManagement" />;
  }

  if (isLoading) return <PageLoader />;

  const totalSelectionsCount = selectedServiceIds.length + selectedPackageIds.length;
  const displayName = userData?.fullname || userData?.FullName || (userData?.email ? userData.email.split("@")[0] : "User");

  const headerHeight = 52;
  const totalHeaderTopSpace = insets.top > 0 ? insets.top : 10;

  const filteredSections = selectedCategoryId === 'ALL'
    ? sections
    : sections.filter(sec => sec.id === selectedCategoryId);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" transparent={true} />

      {/* HEADER */}
      <View style={[styles.header, { paddingTop: totalHeaderTopSpace, height: headerHeight + totalHeaderTopSpace }]}>
        <TouchableOpacity onPress={() => navigation.toggleDrawer()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="menu" size={24} color="#4A3728" />
        </TouchableOpacity>
        <Image source={require("../../../assets/images/logo.png")} style={styles.logo} resizeMode="contain" />
        <View style={styles.welcomeContainer}>
          <Text style={styles.welcomeText}>Welcome,</Text>
          <Text style={styles.usernameText} numberOfLines={1}>{displayName}</Text>
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: headerHeight + totalHeaderTopSpace + 8, paddingBottom: 100 }
        ]}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* DISTINCT HIGH-CONTRAST CATEGORY PILLS BAR */}
        <View style={styles.categoryBarWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScrollContainer}>
            <TouchableOpacity 
              style={[styles.categoryCard, selectedCategoryId === 'ALL' && styles.categoryCardActive]}
              onPress={() => setSelectedCategoryId('ALL')}
              activeOpacity={0.8}
            >
              <Ionicons 
                name="grid-outline" 
                size={14} 
                color={selectedCategoryId === 'ALL' ? '#FFF' : '#2D4836'} 
              />
              <Text style={[styles.categoryCardText, selectedCategoryId === 'ALL' && styles.categoryCardTextActive]}>
                All
              </Text>
            </TouchableOpacity>

            {categoriesList.map((cat) => {
              const isActive = selectedCategoryId === cat.id;
              return (
                <TouchableOpacity 
                  key={cat.id}
                  style={[styles.categoryCard, isActive && styles.categoryCardActive]}
                  onPress={() => setSelectedCategoryId(cat.id)}
                  activeOpacity={0.8}
                >
                  <Ionicons 
                    name={getFallbackIcon(cat.name)} 
                    size={14} 
                    color={isActive ? '#FFF' : '#2D4836'} 
                  />
                  <Text style={[styles.categoryCardText, isActive && styles.categoryCardTextActive]} numberOfLines={1}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* PACKAGES SECTION BLOCK */}
        {(selectedCategoryId === 'ALL' && packages.length > 0) && (
          <View style={styles.sectionBlockCard}>
            <View style={styles.categoryHeaderBanner}>
              <View style={styles.categoryHeaderTitleWrap}>
                <Ionicons name="gift-outline" size={18} color="#4A3728" />
                <Text style={styles.categoryHeaderTitle}>Packages & Bundles</Text>
              </View>
              <View style={styles.categoryBadgeCount}>
                <Text style={styles.categoryBadgeCountText}>{packages.length}</Text>
              </View>
            </View>

            <View style={styles.gridContainer}>
              {packages.map((pkg, pIdx) => {
                const isSelected = selectedPackageIds.includes(pkg.id);
                const pkgOriginalPrice = pkg.items ? pkg.items.reduce((sum, i) => sum + Number(i.price || 0), 0) : 0;
                const pkgDiscountPrice = Number(pkg.packageprice || 0);
                const savings = pkgOriginalPrice > pkgDiscountPrice ? pkgOriginalPrice - pkgDiscountPrice : 0;
                
                const imageUrl = pkg.image_url || pkg.image || pkg.imageUrl;
                const imageSource = imageUrl ? { uri: imageUrl } : null;

                return (
                  <View key={pkg.id ? `pkg_${pkg.id}_${pIdx}` : `pkg_idx_${pIdx}`} style={styles.gridItem}>
                    <TouchableOpacity 
                      style={[styles.compactCard, isSelected && styles.compactCardSelected]}
                      onPress={() => togglePackageSelection(pkg.id)}
                      activeOpacity={0.85}
                    >
                      <View style={styles.compactImageContainer}>
                        {imageSource ? (
                          <Image source={imageSource} style={styles.compactImage} resizeMode="cover" />
                        ) : (
                          <View style={styles.compactImagePlaceholder}>
                            <Ionicons name={getFallbackIcon(pkg.name)} size={18} color={COLORS.primary || '#4A3728'} />
                          </View>
                        )}
                        
                        <TouchableOpacity 
                          onPress={() => openDetailsModal(pkg)} 
                          style={styles.compactInfoBtn}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        >
                          <Ionicons name="information-circle" size={14} color="#FFF" />
                        </TouchableOpacity>

                        <View style={styles.compactCheckBadge}>
                          <Ionicons 
                            name={isSelected ? "checkmark-circle" : "ellipse-outline"} 
                            size={16} 
                            color={isSelected ? COLORS.primary || "#4A3728" : "#999"} 
                          />
                        </View>

                        {savings > 0 && (
                          <View style={styles.compactSavingsTag}>
                            <Text style={styles.compactSavingsText}>SAVE ₹{savings.toFixed(0)}</Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.compactBody}>
                        <Text style={styles.compactTitle} numberOfLines={1}>{pkg.name}</Text>
                        <Text style={styles.compactSubtitle} numberOfLines={1}>
                          Includes: {pkg.items && pkg.items.length > 0 ? pkg.items.map(i => i.name).join(', ') : 'No services'}
                        </Text>
                      </View>

                      <View style={styles.compactFooter}>
                        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
                          <Text style={styles.compactPriceAmount}>₹{pkgDiscountPrice.toFixed(0)}</Text>
                          {pkgOriginalPrice > pkgDiscountPrice && (
                            <Text style={styles.compactStrikePrice}>₹{pkgOriginalPrice.toFixed(0)}</Text>
                          )}
                        </View>
                      </View>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* SERVICE CATEGORY BLOCKS */}
        {filteredSections.map((section, sIndex) => (
          <View key={sIndex} style={styles.sectionBlockCard}>
            <View style={styles.categoryHeaderBanner}>
              <View style={styles.categoryHeaderTitleWrap}>
                <Ionicons name={getFallbackIcon(section.title)} size={18} color="#4A3728" />
                <Text style={styles.categoryHeaderTitle}>{section.title}</Text>
              </View>
              <View style={styles.categoryBadgeCount}>
                <Text style={styles.categoryBadgeCountText}>{section.data.length}</Text>
              </View>
            </View>

            <View style={styles.gridContainer}>
              {section.data.map((item) => {
                const isSelected = selectedServiceIds.includes(item.id);
                
                const imageUrl = item.image_url || item.image || item.imageUrl;
                const svcImage = imageUrl ? { uri: imageUrl } : null;

                return (
                  <View key={item.id} style={styles.gridItem}>
                    <TouchableOpacity 
                      style={[styles.compactCard, isSelected && styles.compactCardSelected]}
                      onPress={() => toggleServiceSelection(item.id)}
                      activeOpacity={0.85}
                    >
                      <View style={styles.compactImageContainer}>
                        {svcImage ? (
                          <Image source={svcImage} style={styles.compactImage} resizeMode="cover" />
                        ) : (
                          <View style={styles.compactImagePlaceholder}>
                            <Ionicons name={getFallbackIcon(item.name)} size={18} color={COLORS.primary || '#4A3728'} />
                          </View>
                        )}

                        <View style={styles.compactCheckBadge}>
                          <Ionicons 
                            name={isSelected ? "checkmark-circle" : "ellipse-outline"} 
                            size={16} 
                            color={isSelected ? COLORS.primary || "#4A3728" : "#999"} 
                          />
                        </View>

                        {item.duration ? (
                          <View style={styles.compactDurationTag}>
                            <Ionicons name="time-outline" size={7.5} color="#FFF" />
                            <Text style={styles.compactDurationText}>{item.duration}m</Text>
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.compactBody}>
                        <Text style={styles.compactTitle} numberOfLines={1}>{item.name}</Text>
                        {item.description ? (
                          <Text style={styles.compactSubtitle} numberOfLines={1}>{item.description}</Text>
                        ) : null}
                      </View>

                      <View style={styles.compactFooter}>
                        <Text style={styles.compactPriceAmount}>₹{Number(item.price || 0).toFixed(0)}</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* FLOATING ACTION BUTTON BAR */}
      <View style={[styles.bottomContainer, { paddingBottom: 8 }]}>
        <TouchableOpacity 
          style={[
            styles.nextButton, 
            { backgroundColor: totalSelectionsCount > 0 ? '#4A3728' : '#D1D5DB' }
          ]}
          disabled={totalSelectionsCount === 0}
          onPress={handleNextPress}
          activeOpacity={0.85}
        >
          <Text style={styles.nextButtonText}>Next ({totalSelectionsCount})</Text>
          {totalSelectionsCount > 0 && (
            <Ionicons name="arrow-forward" size={16} color="#FFF" style={{ marginLeft: 4 }} />
          )}
        </TouchableOpacity>
      </View>

      {/* PACKAGE DETAILS MODAL */}
      <Modal visible={isDetailsModalVisible} animationType="fade" transparent={true} statusBarTranslucent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.detailsModalContent}>
            <View style={styles.detailsModalHeader}>
              <Text style={styles.detailsModalTitle}>{selectedPackageDetails?.name}</Text>
              <TouchableOpacity onPress={() => setIsDetailsModalVisible(false)}>
                <Ionicons name="close" size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {selectedPackageDetails?.description ? (
              <Text style={styles.detailsModalDesc}>{selectedPackageDetails.description}</Text>
            ) : null}

            <Text style={styles.detailsSectionTitle}>Included Services & Duration:</Text>
            
            <ScrollView style={{ maxHeight: 200 }} showsVerticalScrollIndicator={false}>
              {selectedPackageDetails?.items?.map((item, idx) => (
                <View key={`detail_item_${idx}`} style={styles.packageDetailRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailItemName}>• {item.name}</Text>
                    <Text style={styles.detailItemDuration}>{item.duration} mins</Text>
                  </View>
                  <Text style={styles.detailItemPrice}>₹{Number(item.price).toFixed(2)}</Text>
                </View>
              ))}
            </ScrollView>

            {(() => {
              const modalOriginalPrice = selectedPackageDetails?.items ? selectedPackageDetails.items.reduce((sum, i) => sum + Number(i.price || 0), 0) : 0;
              const modalPackagePrice = Number(selectedPackageDetails?.packageprice || 0);
              const modalSavings = modalOriginalPrice - modalPackagePrice;

              return (
                <View style={styles.detailsPriceContainer}>
                  <View style={styles.detailsPriceRow}>
                    <Text style={styles.detailsPriceLabel}>Total Actual Amount:</Text>
                    <Text style={styles.detailsActualPriceValue}>₹{modalOriginalPrice.toFixed(2)}</Text>
                  </View>
                  <View style={styles.detailsPriceRow}>
                    <Text style={styles.detailsPriceLabel}>Package Amount:</Text>
                    <Text style={styles.detailsPackagePriceValue}>₹{modalPackagePrice.toFixed(2)}</Text>
                  </View>
                  {modalSavings > 0 && (
                    <View style={styles.detailsPriceRow}>
                      <Text style={styles.detailsSavingsLabel}>You Save:</Text>
                      <Text style={styles.detailsSavingsValue}>₹{modalSavings.toFixed(2)}</Text>
                    </View>
                  )}
                  <View style={[styles.detailsPriceRow, { marginTop: 4 }]}>
                    <Text style={styles.detailsTotalDuration}>Total Duration: {selectedPackageDetails?.totalduration || 0} mins</Text>
                  </View>
                </View>
              );
            })()}

            <TouchableOpacity 
              style={[styles.nextButton, { marginTop: 12, paddingVertical: 10, backgroundColor: COLORS.primary }]} 
              onPress={() => {
                if (selectedPackageDetails) {
                  togglePackageSelection(selectedPackageDetails.id);
                }
                setIsDetailsModalVisible(false);
              }}
            >
              <Text style={styles.nextButtonText}>
                {selectedPackageIds.includes(selectedPackageDetails?.id) ? 'Deselect Package' : 'Select Package'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FAF8F5' },
  header: { 
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#FAF8F5',
    borderBottomWidth: 0.5,
    borderBottomColor: '#E8E1D9',
    zIndex: 999
  },
  logo: { width: 34, height: 34, marginHorizontal: 6 },
  welcomeContainer: { flex: 1 },
  welcomeText: { fontSize: 10.5, color: '#8C827A' },
  usernameText: { fontSize: 14, fontWeight: '700', color: '#4A3728' },
  
  scrollContent: { paddingHorizontal: 10 },
  
  // HIGH-CONTRAST SAGE / FOREST CATEGORY PILLS BAR
  categoryBarWrapper: { marginTop: 6, marginBottom: 10 },
  categoryScrollContainer: { gap: 8, paddingHorizontal: 2 },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E3EEDD',     // Distinct Sage Green shade
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1.5,
    borderColor: '#9EC2A8',         // Visible green accent border
  },
  categoryCardActive: {
    backgroundColor: '#2D4836',     // Deep Forest Green active state
    borderColor: '#2D4836',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3
  },
  categoryCardText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2D4836'                 // High contrast dark forest text
  },
  categoryCardTextActive: {
    color: '#FFFFFF'                 // Pure white active text
  },

  // DISTINCT SECTION BLOCK CARD
  sectionBlockCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 8,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#EAE3DA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2
  },

  categoryHeaderBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 6,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F3EDE6'
  },
  categoryHeaderTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  categoryHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#4A3728'
  },
  categoryBadgeCount: {
    backgroundColor: '#EFE7E0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10
  },
  categoryBadgeCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4A3728'
  },

  gridContainer: { flexDirection: 'row', flexWrap: 'wrap' },
  gridItem: { width: '50%', padding: 3 },
  
  compactCard: {
    backgroundColor: '#FAF8F5',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EAE3DA',
    minHeight: 110,
    justifyContent: 'space-between'
  },
  compactCardSelected: {
    borderColor: COLORS.primary || '#4A3728',
    borderWidth: 1.5,
    backgroundColor: '#F3EDE6'
  },

  compactImageContainer: {
    height: 48,
    width: '100%',
    backgroundColor: '#EAE3DA',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center'
  },
  compactImage: { width: '100%', height: '100%' },
  compactImagePlaceholder: { width: '100%', height: '100%', backgroundColor: '#EAE3DA', justifyContent: 'center', alignItems: 'center' },

  compactInfoBtn: {
    position: 'absolute',
    top: 3,
    left: 3,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 8,
    padding: 1.5
  },
  compactCheckBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 8,
    padding: 1
  },

  compactSavingsTag: {
    position: 'absolute',
    bottom: 3,
    left: 3,
    backgroundColor: '#27AE60',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3
  },
  compactSavingsText: { color: '#FFF', fontSize: 7.5, fontWeight: '800' },

  compactDurationTag: {
    position: 'absolute',
    bottom: 3,
    left: 3,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1.5
  },
  compactDurationText: { color: '#FFF', fontSize: 7.5, fontWeight: '600' },

  // CARD BODY & TEXT
  compactBody: { paddingHorizontal: 6, paddingTop: 4, paddingBottom: 2, flex: 1 },
  compactTitle: { fontSize: 11.5, fontWeight: '700', color: '#4A3728', marginBottom: 1 },
  compactSubtitle: { fontSize: 9, color: '#777', lineHeight: 11.5 },

  compactFooter: { paddingHorizontal: 6, paddingBottom: 5, paddingTop: 1 },
  compactPriceAmount: { fontSize: 12.5, fontWeight: '800', color: COLORS.primary || '#4A3728' },
  compactStrikePrice: { fontSize: 8.5, color: '#A3A3A3', textDecorationLine: 'line-through' },

  // FLOATING BOTTOM CONTAINER
  bottomContainer: { 
    paddingHorizontal: 16, 
    paddingTop: 4, 
    backgroundColor: 'transparent'
  },
  nextButton: { 
    paddingVertical: 10, 
    paddingHorizontal: 18, 
    borderRadius: 10, 
    flexDirection: 'row',
    alignItems: 'center', 
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2.5
  },
  nextButtonText: { color: '#FFF', fontWeight: '700', fontSize: 14 },

  // Details Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  detailsModalContent: { backgroundColor: '#FFF', borderRadius: 14, padding: 16, width: '100%', maxWidth: 380, elevation: 4 },
  detailsModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  detailsModalTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.text, flex: 1, marginRight: 8 },
  detailsModalDesc: { fontSize: 12, color: COLORS.textLight, marginBottom: 10 },
  detailsSectionTitle: { fontSize: 12.5, fontWeight: '600', color: COLORS.text, marginBottom: 6, marginTop: 2 },
  packageDetailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  detailItemName: { fontSize: 12, fontWeight: '500', color: COLORS.text },
  detailItemDuration: { fontSize: 10.5, color: COLORS.textLight, marginTop: 1 },
  detailItemPrice: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  
  detailsPriceContainer: { marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#EEE' },
  detailsPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 1.5 },
  detailsPriceLabel: { fontSize: 11.5, color: COLORS.textLight },
  detailsActualPriceValue: { fontSize: 11.5, color: '#888', textDecorationLine: 'line-through' },
  detailsPackagePriceValue: { fontSize: 14, fontWeight: 'bold', color: COLORS.primary },
  detailsSavingsLabel: { fontSize: 11.5, fontWeight: '600', color: '#27ae60' },
  detailsSavingsValue: { fontSize: 11.5, fontWeight: '600', color: '#27ae60' },
  detailsTotalDuration: { fontSize: 11, color: COLORS.textLight }
});