import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Calendar as CalendarIcon, Clock, User, CircleCheck as CheckCircle, Circle as XCircle } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

export default function CalendarScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<any[]>([]);
  const [pendingBookings, setPendingBookings] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  const [salon, setSalon] = useState<any>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingBooking, setRejectingBooking] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    loadSalonAndBookings();
  }, []);

  const loadSalonAndBookings = async () => {
    if (!user) return;

    try {
      const { data: salonData } = await supabase
        .from('salons')
        .select('*')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (salonData) {
        setSalon(salonData);
        await loadBookings(salonData.id);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadBookings = async (salonId: string) => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          services (name),
          packages (name),
          staff (name, title),
          profiles (full_name, email)
        `)
        .eq('salon_id', salonId)
        .order('booking_date', { ascending: true });

      if (error) throw error;

      const pending = data?.filter(b => b.status === 'pending') || [];
      const confirmed = data?.filter(b => b.status === 'confirmed') || [];

      setPendingBookings(pending);
      setBookings(confirmed);
    } catch (error) {
      console.error('Error loading bookings:', error);
    }
  };

  const handleApprove = async (booking: any) => {
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'confirmed' })
        .eq('id', booking.id);

      if (error) throw error;

      Alert.alert('Success', 'Booking approved successfully');
      loadBookings(salon.id);
    } catch (error) {
      console.error('Error approving booking:', error);
      Alert.alert('Error', 'Failed to approve booking');
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      Alert.alert('Error', 'Please provide a rejection reason');
      return;
    }

    try {
      const { error } = await supabase
        .from('bookings')
        .update({
          status: 'cancelled',
          rejection_reason: rejectionReason,
        })
        .eq('id', rejectingBooking.id);

      if (error) throw error;

      Alert.alert('Success', 'Booking rejected');
      setShowRejectModal(false);
      setRejectingBooking(null);
      setRejectionReason('');
      loadBookings(salon.id);
    } catch (error) {
      console.error('Error rejecting booking:', error);
      Alert.alert('Error', 'Failed to reject booking');
    }
  };

  const openRejectModal = (booking: any) => {
    setRejectingBooking(booking);
    setShowRejectModal(true);
  };

  const getWeekDates = () => {
    const startOfWeek = new Date(selectedDate);
    startOfWeek.setDate(selectedDate.getDate() - selectedDate.getDay());

    const dates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      dates.push(date);
    }
    return dates;
  };

  const getBookingsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return bookings.filter(b => b.booking_date.startsWith(dateStr));
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8B5CF6" />
      </View>
    );
  }

  if (!salon) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Please set up your salon first</Text>
      </View>
    );
  }

  const weekDates = getWeekDates();

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Calendar</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[styles.toggleButton, viewMode === 'week' && styles.toggleButtonActive]}
            onPress={() => setViewMode('week')}
          >
            <Text style={[styles.toggleText, viewMode === 'week' && styles.toggleTextActive]}>
              Week
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleButton, viewMode === 'month' && styles.toggleButtonActive]}
            onPress={() => setViewMode('month')}
          >
            <Text style={[styles.toggleText, viewMode === 'month' && styles.toggleTextActive]}>
              Month
            </Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {pendingBookings.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pending Approval ({pendingBookings.length})</Text>
            {pendingBookings.map(booking => (
              <View key={booking.id} style={styles.pendingCard}>
                <View style={styles.bookingHeader}>
                  <Text style={styles.clientName}>
                    {booking.profiles?.full_name || 'Guest'}
                  </Text>
                  <Text style={styles.pendingBadge}>PENDING</Text>
                </View>

                <View style={styles.bookingDetail}>
                  <CalendarIcon size={14} color="#6B7280" />
                  <Text style={styles.detailText}>
                    {new Date(booking.booking_date).toLocaleDateString()}
                  </Text>
                </View>

                <View style={styles.bookingDetail}>
                  <Clock size={14} color="#6B7280" />
                  <Text style={styles.detailText}>
                    {booking.booking_time} ({booking.duration_minutes} min)
                  </Text>
                </View>

                <View style={styles.bookingDetail}>
                  <User size={14} color="#6B7280" />
                  <Text style={styles.detailText}>
                    {booking.services?.name || booking.packages?.name}
                  </Text>
                </View>

                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={styles.approveButton}
                    onPress={() => handleApprove(booking)}
                  >
                    <CheckCircle size={16} color="#FFFFFF" />
                    <Text style={styles.approveButtonText}>Approve</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.rejectButton}
                    onPress={() => openRejectModal(booking)}
                  >
                    <XCircle size={16} color="#EF4444" />
                    <Text style={styles.rejectButtonText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {viewMode === 'week' ? 'This Week' : 'This Month'}
          </Text>

          {viewMode === 'week' && (
            <View style={styles.weekView}>
              {weekDates.map(date => {
                const dayBookings = getBookingsForDate(date);
                const isToday = date.toDateString() === new Date().toDateString();

                return (
                  <View key={date.toISOString()} style={styles.dayColumn}>
                    <View style={[styles.dayHeader, isToday && styles.dayHeaderToday]}>
                      <Text style={[styles.dayName, isToday && styles.dayNameToday]}>
                        {date.toLocaleDateString('en-US', { weekday: 'short' })}
                      </Text>
                      <Text style={[styles.dayNumber, isToday && styles.dayNumberToday]}>
                        {date.getDate()}
                      </Text>
                    </View>

                    {dayBookings.map(booking => (
                      <View key={booking.id} style={styles.bookingSlot}>
                        <Text style={styles.slotTime}>{booking.booking_time}</Text>
                        <Text style={styles.slotClient} numberOfLines={1}>
                          {booking.profiles?.full_name || 'Guest'}
                        </Text>
                        {booking.staff && (
                          <Text style={styles.slotStaff} numberOfLines={1}>
                            {booking.staff.name}
                          </Text>
                        )}
                      </View>
                    ))}
                  </View>
                );
              })}
            </View>
          )}

          {viewMode === 'month' && (
            <View style={styles.monthView}>
              {bookings.map(booking => (
                <View key={booking.id} style={styles.monthBookingCard}>
                  <Text style={styles.monthDate}>
                    {new Date(booking.booking_date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </Text>
                  <Text style={styles.monthTime}>{booking.booking_time}</Text>
                  <Text style={styles.monthClient}>
                    {booking.profiles?.full_name || 'Guest'}
                  </Text>
                  <Text style={styles.monthService}>
                    {booking.services?.name || booking.packages?.name}
                  </Text>
                  {booking.staff && (
                    <Text style={styles.monthStaff}>with {booking.staff.name}</Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={showRejectModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRejectModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reject Booking</Text>
            <Text style={styles.modalSubtitle}>Please provide a reason for rejection</Text>

            <TextInput
              style={styles.modalInput}
              value={rejectionReason}
              onChangeText={setRejectionReason}
              placeholder="e.g., Fully booked, holiday, etc."
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => {
                  setShowRejectModal(false);
                  setRejectionReason('');
                  setRejectingBooking(null);
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalRejectButton}
                onPress={handleReject}
              >
                <Text style={styles.modalRejectText}>Reject Booking</Text>
              </TouchableOpacity>
            </View>
          </View>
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
  errorText: {
    fontSize: 16,
    color: '#EF4444',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  placeholder: {
    width: 40,
  },
  viewToggle: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
  },
  toggleButtonActive: {
    backgroundColor: '#FFFFFF',
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  toggleTextActive: {
    color: '#8B5CF6',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  pendingCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  clientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  pendingBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#D97706',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  bookingDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#6B7280',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  approveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#10B981',
    paddingVertical: 10,
    borderRadius: 8,
  },
  approveButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  rejectButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  rejectButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
  },
  weekView: {
    flexDirection: 'row',
    gap: 8,
  },
  dayColumn: {
    flex: 1,
  },
  dayHeader: {
    backgroundColor: '#F3F4F6',
    padding: 8,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  dayHeaderToday: {
    backgroundColor: '#8B5CF6',
  },
  dayName: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
  },
  dayNameToday: {
    color: '#FFFFFF',
  },
  dayNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginTop: 2,
  },
  dayNumberToday: {
    color: '#FFFFFF',
  },
  bookingSlot: {
    backgroundColor: '#DBEAFE',
    borderLeftWidth: 3,
    borderLeftColor: '#3B82F6',
    padding: 6,
    borderRadius: 4,
    marginBottom: 4,
  },
  slotTime: {
    fontSize: 10,
    fontWeight: '600',
    color: '#1E40AF',
  },
  slotClient: {
    fontSize: 11,
    fontWeight: '600',
    color: '#111827',
    marginTop: 2,
  },
  slotStaff: {
    fontSize: 9,
    color: '#6B7280',
    marginTop: 1,
  },
  monthView: {
    gap: 12,
  },
  monthBookingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  monthDate: {
    fontSize: 14,
    fontWeight: '700',
    color: '#8B5CF6',
  },
  monthTime: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  monthClient: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginTop: 8,
  },
  monthService: {
    fontSize: 13,
    color: '#374151',
    marginTop: 4,
  },
  monthStaff: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#111827',
    minHeight: 80,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  modalRejectButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
  },
  modalRejectText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
