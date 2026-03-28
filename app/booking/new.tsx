import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Calendar as CalendarIcon, Clock } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';

export default function NewBookingScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    salonId: string;
    serviceId?: string;
    packageId?: string;
    serviceName?: string;
    packageName?: string;
    price: string;
    duration: string;
  }>();

  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [staff, setStaff] = useState<any[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStaff();
  }, []);

  const fetchStaff = async () => {
    try {
      const { data, error } = await supabase
        .from('staff')
        .select('*')
        .eq('salon_id', params.salonId)
        .eq('is_active', true);

      if (error) throw error;
      setStaff(data || []);
    } catch (error) {
      console.error('Error fetching staff:', error);
    }
  };

  const timeSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
    '18:00', '18:30', '19:00', '19:30',
  ];

  const handleBooking = async () => {
    if (!selectedDate || !selectedTime) {
      Alert.alert('Error', 'Please select date and time');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'Please log in to book');
      router.push('/auth/login');
      return;
    }

    setLoading(true);
    try {
      const bookingData = {
        customer_id: user.id,
        salon_id: params.salonId,
        service_id: params.serviceId || null,
        package_id: params.packageId || null,
        staff_id: selectedStaff,
        booking_date: selectedDate.toISOString().split('T')[0],
        booking_time: selectedTime,
        duration_minutes: parseInt(params.duration),
        total_price: parseFloat(params.price),
        status: 'pending',
      };

      const { data, error } = await supabase
        .from('bookings')
        .insert(bookingData)
        .select()
        .single();

      if (error) throw error;

      Alert.alert(
        'Success',
        'Booking created successfully! Waiting for salon confirmation.',
        [
          {
            text: 'OK',
            onPress: () => router.push('/(tabs)/bookings'),
          },
        ]
      );
    } catch (error: any) {
      console.error('Error creating booking:', error);
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const getNext7Days = () => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      days.push(date);
    }
    return days;
  };

  const dates = getNext7Days();

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Book Appointment</Text>
        <Text style={styles.headerSubtitle}>
          {params.serviceName || params.packageName}
        </Text>
        <Text style={styles.headerPrice}>₹{params.price}</Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Date</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
            {dates.map((date, index) => {
              const isSelected =
                selectedDate.toDateString() === date.toDateString();
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.dateCard, isSelected && styles.dateCardActive]}
                  onPress={() => setSelectedDate(date)}
                >
                  <Text
                    style={[styles.dateDay, isSelected && styles.dateDayActive]}
                  >
                    {date.toLocaleDateString('en-US', { weekday: 'short' })}
                  </Text>
                  <Text
                    style={[styles.dateNumber, isSelected && styles.dateNumberActive]}
                  >
                    {date.getDate()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Time</Text>
          <View style={styles.timeGrid}>
            {timeSlots.map((time) => {
              const isSelected = selectedTime === time;
              return (
                <TouchableOpacity
                  key={time}
                  style={[styles.timeSlot, isSelected && styles.timeSlotActive]}
                  onPress={() => setSelectedTime(time)}
                >
                  <Text
                    style={[styles.timeText, isSelected && styles.timeTextActive]}
                  >
                    {time}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {staff.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select Staff (Optional)</Text>
            <View style={styles.staffList}>
              {staff.map((member) => {
                const isSelected = selectedStaff === member.id;
                return (
                  <TouchableOpacity
                    key={member.id}
                    style={[styles.staffCard, isSelected && styles.staffCardActive]}
                    onPress={() =>
                      setSelectedStaff(isSelected ? null : member.id)
                    }
                  >
                    <Text
                      style={[
                        styles.staffName,
                        isSelected && styles.staffNameActive,
                      ]}
                    >
                      {member.name}
                    </Text>
                    {member.title && (
                      <Text
                        style={[
                          styles.staffTitle,
                          isSelected && styles.staffTitleActive,
                        ]}
                      >
                        {member.title}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.bookButton, loading && styles.bookButtonDisabled]}
          onPress={handleBooking}
          disabled={loading || !selectedDate || !selectedTime}
        >
          <Text style={styles.bookButtonText}>
            {loading ? 'Booking...' : 'Confirm Booking'}
          </Text>
        </TouchableOpacity>
      </View>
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
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#E9D5FF',
    marginBottom: 4,
  },
  headerPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  dateScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  dateCard: {
    width: 70,
    padding: 12,
    marginRight: 12,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  dateCardActive: {
    backgroundColor: '#F3E8FF',
    borderColor: '#8B5CF6',
  },
  dateDay: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  dateDayActive: {
    color: '#8B5CF6',
    fontWeight: '600',
  },
  dateNumber: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  dateNumberActive: {
    color: '#8B5CF6',
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  timeSlot: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  timeSlotActive: {
    backgroundColor: '#8B5CF6',
    borderColor: '#8B5CF6',
  },
  timeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  timeTextActive: {
    color: '#FFFFFF',
  },
  staffList: {
    gap: 12,
  },
  staffCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  staffCardActive: {
    backgroundColor: '#F3E8FF',
    borderColor: '#8B5CF6',
  },
  staffName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  staffNameActive: {
    color: '#8B5CF6',
  },
  staffTitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  staffTitleActive: {
    color: '#7C3AED',
  },
  footer: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  bookButton: {
    backgroundColor: '#8B5CF6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  bookButtonDisabled: {
    opacity: 0.5,
  },
  bookButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
