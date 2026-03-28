import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Image, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Search, MapPin, Star, Clock } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { Salon } from '@/types/database';
import { LinearGradient } from 'expo-linear-gradient';

export default function HomeScreen() {
  const router = useRouter();
  const [salons, setSalons] = useState<Salon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchSalons();
  }, []);

  const fetchSalons = async () => {
    try {
      const { data, error } = await supabase
        .from('salons')
        .select('*')
        .eq('status', 'approved')
        .order('average_rating', { ascending: false })
        .limit(20);

      if (error) throw error;
      setSalons(data || []);
    } catch (error) {
      console.error('Error fetching salons:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredSalons = salons.filter(salon =>
    salon.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    salon.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
    salon.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openSalon = (salon: Salon) => {
    router.push(`/salon/${salon.id}`);
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#8B5CF6', '#6D28D9']}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Book Your Beauty</Text>
        <Text style={styles.headerSubtitle}>Find the perfect salon near you</Text>

        <View style={styles.searchContainer}>
          <Search size={20} color="#9CA3AF" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search salons, services, or location..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top Rated Salons</Text>

          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Loading salons...</Text>
            </View>
          ) : filteredSalons.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No salons found</Text>
            </View>
          ) : (
            <View style={styles.salonGrid}>
              {filteredSalons.map((salon) => (
                <TouchableOpacity
                  key={salon.id}
                  style={styles.salonCard}
                  onPress={() => openSalon(salon)}
                  activeOpacity={0.7}
                >
                  {salon.cover_image ? (
                    <Image
                      source={{ uri: salon.cover_image }}
                      style={styles.salonImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.salonImage} />
                  )}

                  <View style={styles.salonInfo}>
                    <Text style={styles.salonName} numberOfLines={1}>
                      {salon.name}
                    </Text>

                    <View style={styles.locationRow}>
                      <MapPin size={14} color="#6B7280" />
                      <Text style={styles.locationText} numberOfLines={1}>
                        {salon.city}
                      </Text>
                    </View>

                    <View style={styles.ratingRow}>
                      <View style={styles.rating}>
                        <Star size={14} color="#FBBF24" fill="#FBBF24" />
                        <Text style={styles.ratingText}>
                          {salon.average_rating > 0
                            ? salon.average_rating.toFixed(1)
                            : 'New'}
                        </Text>
                      </View>

                      <Text style={styles.reviewCount}>
                        ({salon.total_reviews} reviews)
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#E9D5FF',
    marginBottom: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 50,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
  },
  salonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
  },
  salonCard: {
    width: Platform.OS === 'web' ? '48%' : '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginHorizontal: 8,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  salonImage: {
    width: '100%',
    height: 180,
    backgroundColor: '#E5E7EB',
  },
  salonInfo: {
    padding: 16,
  },
  salonName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
    flex: 1,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 4,
  },
  reviewCount: {
    fontSize: 12,
    color: '#9CA3AF',
  },
});
