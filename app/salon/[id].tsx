import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  Linking,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  MapPin,
  Phone,
  Globe,
  Star,
  Clock,
  Calendar,
  Heart,
} from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import {
  Salon,
  Service,
  Staff,
  Package,
  Review,
  SalonGallery,
} from '@/types/database';
import { LinearGradient } from 'expo-linear-gradient';

export default function SalonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [salon, setSalon] = useState<Salon | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [gallery, setGallery] = useState<SalonGallery[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);

  const [selectedTab, setSelectedTab] = useState<'services' | 'packages' | 'staff' | 'gallery' | 'reviews'>('services');

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (id) {
      fetchSalonDetails();
      if (user) {
        checkFavoriteStatus();
      }
    }
  }, [id, user]);

  const fetchSalonDetails = async () => {
    try {
      const [salonResult, servicesResult, staffResult, packagesResult, reviewsResult, galleryResult] = await Promise.all([
        supabase.from('salons').select('*').eq('id', id).maybeSingle(),
        supabase.from('services').select('*').eq('salon_id', id).eq('is_active', true),
        supabase.from('staff').select('*').eq('salon_id', id).eq('is_active', true),
        supabase.from('packages').select('*').eq('salon_id', id).eq('is_active', true),
        supabase
          .from('reviews')
          .select('*, profiles(full_name, avatar_url)')
          .eq('salon_id', id)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('salon_gallery')
          .select('*')
          .eq('salon_id', id)
          .order('order_index', { ascending: true }),
      ]);

      if (salonResult.error) throw salonResult.error;
      if (!salonResult.data) {
        Alert.alert('Error', 'Salon not found');
        router.back();
        return;
      }

      setSalon(salonResult.data);
      setServices(servicesResult.data || []);
      setStaff(staffResult.data || []);
      setPackages(packagesResult.data || []);
      setReviews(reviewsResult.data || []);
      setGallery(galleryResult.data || []);
    } catch (error) {
      console.error('Error fetching salon details:', error);
      Alert.alert('Error', 'Failed to load salon details');
    } finally {
      setLoading(false);
    }
  };

  const checkFavoriteStatus = async () => {
    if (!user) return;

    try {
      const { data } = await supabase
        .from('favorites')
        .select('id')
        .eq('user_id', user.id)
        .eq('salon_id', id)
        .maybeSingle();

      setIsFavorite(!!data);
    } catch (error) {
      console.error('Error checking favorite status:', error);
    }
  };

  const toggleFavorite = async () => {
    if (!user) {
      Alert.alert('Login Required', 'Please log in to add favorites');
      router.push('/auth/login');
      return;
    }

    try {
      if (isFavorite) {
        await supabase.from('favorites').delete().eq('user_id', user.id).eq('salon_id', id);
        setIsFavorite(false);
      } else {
        await supabase.from('favorites').insert({ user_id: user.id, salon_id: id });
        setIsFavorite(true);
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      Alert.alert('Error', 'Failed to update favorites');
    }
  };

  const handleBookService = (service: Service) => {
    if (!user) {
      Alert.alert(
        'Login Required',
        'Please log in to book an appointment',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Login', onPress: () => router.push('/auth/login') },
        ]
      );
      return;
    }

    router.push({
      pathname: '/booking/new',
      params: {
        salonId: id,
        serviceId: service.id,
        serviceName: service.name,
        price: service.price,
        duration: service.duration_minutes,
      },
    });
  };

  const handleBookPackage = (pkg: Package) => {
    if (!user) {
      Alert.alert(
        'Login Required',
        'Please log in to book a package',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Login', onPress: () => router.push('/auth/login') },
        ]
      );
      return;
    }

    router.push({
      pathname: '/booking/new',
      params: {
        salonId: id,
        packageId: pkg.id,
        packageName: pkg.name,
        price: pkg.discounted_price,
        duration: pkg.duration_minutes,
      },
    });
  };

  const openPhone = () => {
    if (salon?.phone) {
      Linking.openURL(`tel:${salon.phone}`);
    }
  };

  const openWebsite = () => {
    if (salon?.website) {
      Linking.openURL(salon.website);
    }
  };

  const handleSubmitReview = async () => {
    if (!user) {
      Alert.alert('Login Required', 'Please log in to submit a review', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Login', onPress: () => router.push('/auth/login') },
      ]);
      return;
    }

    if (!reviewText.trim()) {
      Alert.alert('Error', 'Please write a review');
      return;
    }

    setSubmittingReview(true);

    try {
      const { error } = await supabase.from('reviews').insert([
        {
          salon_id: id,
          customer_id: user.id,
          rating: reviewRating,
          review_text: reviewText,
        },
      ]);

      if (error) throw error;

      Alert.alert('Success', 'Review submitted successfully');
      setShowReviewModal(false);
      setReviewText('');
      setReviewRating(5);

      const { data: updatedReviews } = await supabase
        .from('reviews')
        .select('*, profiles(full_name)')
        .eq('salon_id', id)
        .order('created_at', { ascending: false });

      setReviews(updatedReviews || []);

      const { data: updatedSalon } = await supabase
        .from('salons')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (updatedSalon) setSalon(updatedSalon);
    } catch (error: any) {
      console.error('Error submitting review:', error);
      Alert.alert('Error', error.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const openMaps = () => {
    if (salon?.latitude && salon?.longitude) {
      const url = Platform.select({
        ios: `maps:0,0?q=${salon.latitude},${salon.longitude}`,
        android: `geo:0,0?q=${salon.latitude},${salon.longitude}`,
        default: `https://www.google.com/maps/search/?api=1&query=${salon.latitude},${salon.longitude}`,
      });
      Linking.openURL(url);
    } else if (salon?.address) {
      const query = encodeURIComponent(salon.address);
      const url = Platform.select({
        ios: `maps:0,0?q=${query}`,
        android: `geo:0,0?q=${query}`,
        default: `https://www.google.com/maps/search/?api=1&query=${query}`,
      });
      Linking.openURL(url);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading salon details...</Text>
      </View>
    );
  }

  if (!salon) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Salon not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.imageContainer}>
          {salon.cover_image ? (
            <Image
              source={{ uri: salon.cover_image }}
              style={styles.coverImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.coverImage} />
          )}

          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.favoriteButton} onPress={toggleFavorite}>
            <Heart
              size={24}
              color={isFavorite ? '#EF4444' : '#FFFFFF'}
              fill={isFavorite ? '#EF4444' : 'transparent'}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.headerSection}>
            <Text style={styles.salonName}>{salon.name}</Text>

            <View style={styles.ratingRow}>
              <Star size={20} color="#FBBF24" fill="#FBBF24" />
              <Text style={styles.ratingText}>
                {salon.average_rating > 0 ? salon.average_rating.toFixed(1) : 'New'}
              </Text>
              <Text style={styles.reviewCount}>({salon.total_reviews} reviews)</Text>
            </View>

            {salon.description && (
              <Text style={styles.description}>{salon.description}</Text>
            )}

            <View style={styles.infoRow}>
              <MapPin size={16} color="#6B7280" />
              <Text style={styles.infoText}>{salon.address}, {salon.city}</Text>
            </View>

            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionButton} onPress={openPhone}>
                <Phone size={20} color="#8B5CF6" />
                <Text style={styles.actionText}>Call</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionButton} onPress={openMaps}>
                <MapPin size={20} color="#8B5CF6" />
                <Text style={styles.actionText}>Directions</Text>
              </TouchableOpacity>

              {salon.website && (
                <TouchableOpacity style={styles.actionButton} onPress={openWebsite}>
                  <Globe size={20} color="#8B5CF6" />
                  <Text style={styles.actionText}>Website</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.tabsContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <TouchableOpacity
                style={[styles.tab, selectedTab === 'services' && styles.tabActive]}
                onPress={() => setSelectedTab('services')}
              >
                <Text style={[styles.tabText, selectedTab === 'services' && styles.tabTextActive]}>
                  Services
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tab, selectedTab === 'packages' && styles.tabActive]}
                onPress={() => setSelectedTab('packages')}
              >
                <Text style={[styles.tabText, selectedTab === 'packages' && styles.tabTextActive]}>
                  Packages
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tab, selectedTab === 'staff' && styles.tabActive]}
                onPress={() => setSelectedTab('staff')}
              >
                <Text style={[styles.tabText, selectedTab === 'staff' && styles.tabTextActive]}>
                  Staff
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tab, selectedTab === 'gallery' && styles.tabActive]}
                onPress={() => setSelectedTab('gallery')}
              >
                <Text style={[styles.tabText, selectedTab === 'gallery' && styles.tabTextActive]}>
                  Gallery
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tab, selectedTab === 'reviews' && styles.tabActive]}
                onPress={() => setSelectedTab('reviews')}
              >
                <Text style={[styles.tabText, selectedTab === 'reviews' && styles.tabTextActive]}>
                  Reviews
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          {selectedTab === 'services' && (
            <View style={styles.tabContent}>
              {services.length === 0 ? (
                <Text style={styles.emptyText}>No services available</Text>
              ) : (
                services.map((service) => (
                  <View key={service.id} style={styles.serviceCard}>
                    <View style={styles.serviceInfo}>
                      <Text style={styles.serviceName}>{service.name}</Text>
                      {service.description && (
                        <Text style={styles.serviceDescription}>{service.description}</Text>
                      )}
                      <View style={styles.serviceDetails}>
                        <Text style={styles.servicePrice}>₹{service.price}</Text>
                        <Text style={styles.serviceDuration}>• {service.duration_minutes} min</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.bookButton}
                      onPress={() => handleBookService(service)}
                    >
                      <Text style={styles.bookButtonText}>Book</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
          )}

          {selectedTab === 'packages' && (
            <View style={styles.tabContent}>
              {packages.length === 0 ? (
                <Text style={styles.emptyText}>No packages available</Text>
              ) : (
                packages.map((pkg) => (
                  <View key={pkg.id} style={styles.packageCard}>
                    <Text style={styles.packageName}>{pkg.name}</Text>
                    {pkg.description && (
                      <Text style={styles.packageDescription}>{pkg.description}</Text>
                    )}
                    <View style={styles.packagePricing}>
                      <Text style={styles.originalPrice}>₹{pkg.original_price}</Text>
                      <Text style={styles.discountedPrice}>₹{pkg.discounted_price}</Text>
                      <Text style={styles.packageDuration}>• {pkg.duration_minutes} min</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.packageBookButton}
                      onPress={() => handleBookPackage(pkg)}
                    >
                      <Text style={styles.packageBookButtonText}>Book Package</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
          )}

          {selectedTab === 'staff' && (
            <View style={styles.tabContent}>
              {staff.length === 0 ? (
                <Text style={styles.emptyText}>No staff information available</Text>
              ) : (
                <View style={styles.staffGrid}>
                  {staff.map((member) => (
                    <View key={member.id} style={styles.staffCard}>
                      {member.photo_url ? (
                        <Image
                          source={{ uri: member.photo_url }}
                          style={styles.staffPhoto}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.staffPhoto} />
                      )}
                      <Text style={styles.staffName}>{member.name}</Text>
                      {member.title && (
                        <Text style={styles.staffTitle}>{member.title}</Text>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {selectedTab === 'gallery' && (
            <View style={styles.tabContent}>
              {gallery.length === 0 ? (
                <Text style={styles.emptyText}>No gallery images available</Text>
              ) : (
                <View style={styles.galleryGrid}>
                  {gallery.map((image) => (
                    <Image
                      key={image.id}
                      source={{ uri: image.image_url }}
                      style={styles.galleryImage}
                      resizeMode="cover"
                    />
                  ))}
                </View>
              )}
            </View>
          )}

          {selectedTab === 'reviews' && (
            <View style={styles.tabContent}>
              {user && (
                <TouchableOpacity
                  style={styles.writeReviewButton}
                  onPress={() => setShowReviewModal(true)}
                >
                  <Star size={18} color="#FFFFFF" />
                  <Text style={styles.writeReviewText}>Write a Review</Text>
                </TouchableOpacity>
              )}

              {reviews.length === 0 ? (
                <Text style={styles.emptyText}>No reviews yet. Be the first to review!</Text>
              ) : (
                reviews.map((review: any) => (
                  <View key={review.id} style={styles.reviewCard}>
                    <View style={styles.reviewHeader}>
                      <Text style={styles.reviewerName}>
                        {review.profiles?.full_name || 'Anonymous'}
                      </Text>
                      <View style={styles.reviewRating}>
                        <Star size={14} color="#FBBF24" fill="#FBBF24" />
                        <Text style={styles.reviewRatingText}>{review.rating}</Text>
                      </View>
                    </View>
                    {review.review_text && (
                      <Text style={styles.reviewText}>{review.review_text}</Text>
                    )}
                    <Text style={styles.reviewDate}>
                      {new Date(review.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                ))
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {!user && (
        <View style={styles.loginBanner}>
          <Text style={styles.loginBannerText}>Log in to book appointments</Text>
          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => router.push('/auth/login')}
          >
            <Text style={styles.loginButtonText}>Login</Text>
          </TouchableOpacity>
        </View>
      )}

      <Modal
        visible={showReviewModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowReviewModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowReviewModal(false)}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Write Review</Text>
            <TouchableOpacity onPress={handleSubmitReview} disabled={submittingReview}>
              <Text style={[styles.modalSubmitText, submittingReview && styles.modalSubmitTextDisabled]}>
                {submittingReview ? 'Submitting...' : 'Submit'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.modalLabel}>Rating</Text>
            <View style={styles.ratingSelector}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setReviewRating(star)}
                  style={styles.starButton}
                >
                  <Star
                    size={40}
                    color={star <= reviewRating ? '#FBBF24' : '#D1D5DB'}
                    fill={star <= reviewRating ? '#FBBF24' : 'none'}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Your Review</Text>
            <TextInput
              style={styles.reviewInput}
              value={reviewText}
              onChangeText={setReviewText}
              placeholder="Share your experience..."
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  imageContainer: {
    position: 'relative',
    height: 300,
  },
  coverImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#E5E7EB',
  },
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 30,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  favoriteButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 30,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
  },
  headerSection: {
    padding: 20,
  },
  salonName: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 4,
    marginRight: 4,
  },
  reviewCount: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  description: {
    fontSize: 15,
    color: '#6B7280',
    lineHeight: 22,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
  },
  actionButton: {
    alignItems: 'center',
    padding: 12,
  },
  actionText: {
    fontSize: 12,
    color: '#8B5CF6',
    marginTop: 4,
    fontWeight: '600',
  },
  tabsContainer: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  tab: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#8B5CF6',
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  tabTextActive: {
    color: '#8B5CF6',
  },
  tabContent: {
    padding: 20,
  },
  emptyText: {
    fontSize: 15,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingVertical: 40,
  },
  serviceCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 12,
  },
  serviceInfo: {
    flex: 1,
    marginRight: 12,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  serviceDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  serviceDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  servicePrice: {
    fontSize: 15,
    fontWeight: '700',
    color: '#8B5CF6',
  },
  serviceDuration: {
    fontSize: 13,
    color: '#9CA3AF',
    marginLeft: 8,
  },
  bookButton: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  bookButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  packageCard: {
    padding: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#8B5CF6',
  },
  packageName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  packageDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  packagePricing: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  originalPrice: {
    fontSize: 14,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
    marginRight: 8,
  },
  discountedPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: '#10B981',
    marginRight: 8,
  },
  packageDuration: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  packageBookButton: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  packageBookButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  staffGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
  },
  staffCard: {
    width: Platform.OS === 'web' ? '23%' : '45%',
    margin: 8,
    alignItems: 'center',
  },
  staffPhoto: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E5E7EB',
    marginBottom: 8,
  },
  staffName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
  },
  staffTitle: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  galleryImage: {
    width: Platform.OS === 'web' ? '32%' : '48%',
    height: 150,
    margin: 4,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  reviewCard: {
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 12,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reviewerName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  reviewRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewRatingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 4,
  },
  reviewText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 8,
  },
  reviewDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  loginBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FEF3C7',
    borderTopWidth: 1,
    borderTopColor: '#FCD34D',
  },
  loginBannerText: {
    fontSize: 14,
    color: '#92400E',
    fontWeight: '600',
  },
  loginButton: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  writeReviewButton: {
    backgroundColor: '#8B5CF6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  writeReviewText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 20,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalCancelText: {
    fontSize: 16,
    color: '#6B7280',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  modalSubmitText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8B5CF6',
  },
  modalSubmitTextDisabled: {
    color: '#9CA3AF',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  modalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  ratingSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
    paddingVertical: 16,
  },
  starButton: {
    padding: 4,
  },
  reviewInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
    minHeight: 120,
    textAlignVertical: 'top',
  },
});
