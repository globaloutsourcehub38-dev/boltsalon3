import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Hop as Home, Calendar as CalendarIcon, DollarSign, Users, Package, Settings, TrendingUp, Clock, User, CreditCard as Edit } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';

type TabType = 'overview' | 'calendar' | 'sales' | 'catalog' | 'team';

export default function SalonDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [salon, setSalon] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadSalonData();
  }, []);

  const loadSalonData = async () => {
    if (!user) return;

    try {
      const { data: salonData, error: salonError } = await supabase
        .from('salons')
        .select('*')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (salonError) throw salonError;

      if (!salonData) {
        router.replace('/owner/setup');
        return;
      }

      setSalon(salonData);
    } catch (error) {
      console.error('Error loading salon:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSalonData();
    setRefreshing(false);
  };

  if (!salon) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  const tabs = [
    { key: 'overview' as TabType, label: 'Overview', icon: Home },
    { key: 'calendar' as TabType, label: 'Calendar', icon: CalendarIcon },
    { key: 'sales' as TabType, label: 'Sales & CRM', icon: DollarSign },
    { key: 'catalog' as TabType, label: 'Catalog', icon: Package },
    { key: 'team' as TabType, label: 'Team', icon: Users },
  ];

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>{salon.name}</Text>
            <Text style={styles.headerSubtitle}>Business Dashboard</Text>
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={styles.settingsButton}
              onPress={() => router.push('/owner/edit-salon')}
            >
              <Edit size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.settingsButton}
              onPress={() => router.push('/(tabs)/profile')}
            >
              <Settings size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.tabBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabScrollContent}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tab, isActive && styles.tabActive]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Icon size={18} color={isActive ? '#8B5CF6' : '#6B7280'} />
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {activeTab === 'overview' && <OverviewSection salonId={salon.id} />}
        {activeTab === 'calendar' && <CalendarSection salonId={salon.id} />}
        {activeTab === 'sales' && <SalesSection salonId={salon.id} />}
        {activeTab === 'catalog' && <CatalogSection salonId={salon.id} />}
        {activeTab === 'team' && <TeamSection salonId={salon.id} />}
      </ScrollView>
    </View>
  );
}

function OverviewSection({ salonId }: { salonId: string }) {
  const [stats, setStats] = useState({
    todaySales: 0,
    todayBookings: 0,
    upcomingAppointments: 0,
    totalEarnings: 0,
  });
  const [todayAppointments, setTodayAppointments] = useState<any[]>([]);
  const [topServices, setTopServices] = useState<any[]>([]);
  const [topStaff, setTopStaff] = useState<any[]>([]);

  useEffect(() => {
    loadOverviewData();
  }, [salonId]);

  const loadOverviewData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      const { data: bookings } = await supabase
        .from('bookings')
        .select(`
          *,
          profiles!bookings_customer_id_fkey(full_name, phone),
          services(name),
          packages(name),
          staff(name)
        `)
        .eq('salon_id', salonId)
        .order('booking_date', { ascending: false });

      const todayBookings = bookings?.filter((b) => b.booking_date === today) || [];
      const completedBookings = bookings?.filter((b) => b.status === 'completed') || [];
      const upcoming = bookings?.filter(
        (b) =>
          (b.status === 'pending' || b.status === 'confirmed') &&
          new Date(b.booking_date) >= new Date()
      ) || [];

      const todaySales = todayBookings
        .filter((b) => b.status === 'completed')
        .reduce((sum, b) => sum + b.total_price, 0);

      const totalEarnings = completedBookings.reduce((sum, b) => sum + b.total_price, 0);

      setStats({
        todaySales,
        todayBookings: todayBookings.length,
        upcomingAppointments: upcoming.length,
        totalEarnings,
      });

      setTodayAppointments(todayBookings);

      const { data: services } = await supabase
        .from('services')
        .select('*, bookings(count)')
        .eq('salon_id', salonId)
        .limit(5);

      setTopServices(services || []);

      const { data: staff } = await supabase
        .from('staff')
        .select('*')
        .eq('salon_id', salonId)
        .order('total_bookings', { ascending: false })
        .limit(5);

      setTopStaff(staff || []);
    } catch (error) {
      console.error('Error loading overview:', error);
    }
  };

  return (
    <View style={styles.section}>
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#D1FAE5' }]}>
            <DollarSign size={24} color="#10B981" />
          </View>
          <Text style={styles.statValue}>₹{stats.todaySales.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Today's Sales</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#DBEAFE' }]}>
            <CalendarIcon size={24} color="#3B82F6" />
          </View>
          <Text style={styles.statValue}>{stats.todayBookings}</Text>
          <Text style={styles.statLabel}>Today's Bookings</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#FEF3C7' }]}>
            <Clock size={24} color="#F59E0B" />
          </View>
          <Text style={styles.statValue}>{stats.upcomingAppointments}</Text>
          <Text style={styles.statLabel}>Upcoming</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#E0E7FF' }]}>
            <TrendingUp size={24} color="#6366F1" />
          </View>
          <Text style={styles.statValue}>₹{stats.totalEarnings.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Total Earnings</Text>
        </View>
      </View>

      <View style={styles.sectionBlock}>
        <Text style={styles.sectionTitle}>Today's Appointments</Text>
        {todayAppointments.length === 0 ? (
          <Text style={styles.emptyText}>No appointments today</Text>
        ) : (
          todayAppointments.map((apt) => (
            <View key={apt.id} style={styles.appointmentCard}>
              <View style={styles.appointmentInfo}>
                <Text style={styles.appointmentTime}>{apt.booking_time}</Text>
                <Text style={styles.appointmentClient}>
                  {apt.profiles?.full_name || 'Customer'}
                </Text>
                <Text style={styles.appointmentService}>
                  {apt.services?.name || apt.packages?.name}
                </Text>
                {apt.staff && (
                  <Text style={styles.appointmentStaff}>with {apt.staff.name}</Text>
                )}
              </View>
              <View
                style={[
                  styles.appointmentStatus,
                  apt.status === 'confirmed' && styles.statusConfirmed,
                  apt.status === 'pending' && styles.statusPending,
                  apt.status === 'completed' && styles.statusCompleted,
                ]}
              >
                <Text style={styles.statusText}>{apt.status}</Text>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={styles.sectionBlock}>
        <Text style={styles.sectionTitle}>Top Services</Text>
        {topServices.map((service) => (
          <View key={service.id} style={styles.listItem}>
            <Text style={styles.listItemName}>{service.name}</Text>
            <Text style={styles.listItemValue}>₹{service.price}</Text>
          </View>
        ))}
      </View>

      <View style={styles.sectionBlock}>
        <Text style={styles.sectionTitle}>Top Team Members</Text>
        {topStaff.map((member) => (
          <View key={member.id} style={styles.listItem}>
            <View>
              <Text style={styles.listItemName}>{member.name}</Text>
              <Text style={styles.listItemSubtext}>{member.total_bookings} bookings</Text>
            </View>
            <Text style={styles.listItemValue}>₹{member.total_earnings || 0}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function CalendarSection({ salonId }: { salonId: string }) {
  const router = useRouter();

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Calendar & Bookings</Text>
      <Text style={styles.sectionSubtitle}>
        Manage your appointments, approve bookings, and view your schedule
      </Text>
      <TouchableOpacity
        style={styles.primaryButton}
        onPress={() => router.push('/owner/calendar')}
      >
        <CalendarIcon size={20} color="#FFFFFF" />
        <Text style={styles.primaryButtonText}>Open Calendar</Text>
      </TouchableOpacity>
    </View>
  );
}

function SalesSection({ salonId }: { salonId: string }) {
  const router = useRouter();

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Sales & CRM</Text>
      <Text style={styles.sectionSubtitle}>
        Track earnings, manage clients, and view transaction history
      </Text>
      <Text style={styles.comingSoonBadge}>Coming Soon</Text>
      <Text style={styles.infoText}>
        Full sales analytics, client directory, and transaction management will be available in the next update.
      </Text>
    </View>
  );
}

function CatalogSection({ salonId }: { salonId: string }) {
  const router = useRouter();
  const [services, setServices] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);

  useEffect(() => {
    loadCatalog();
  }, [salonId]);

  const loadCatalog = async () => {
    try {
      const { data: servicesData } = await supabase
        .from('services')
        .select('*')
        .eq('salon_id', salonId)
        .order('name');

      const { data: packagesData } = await supabase
        .from('packages')
        .select('*')
        .eq('salon_id', salonId)
        .order('name');

      setServices(servicesData || []);
      setPackages(packagesData || []);
    } catch (error) {
      console.error('Error loading catalog:', error);
    }
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Services ({services.length})</Text>
          <TouchableOpacity
            style={styles.manageButton}
            onPress={() => router.push('/owner/services')}
          >
            <Text style={styles.manageButtonText}>Manage</Text>
          </TouchableOpacity>
        </View>

        {services.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No services added yet</Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.push('/owner/services')}
            >
              <Package size={18} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Add Services</Text>
            </TouchableOpacity>
          </View>
        ) : (
          services.slice(0, 3).map((service) => (
            <View key={service.id} style={styles.catalogItem}>
              <View>
                <Text style={styles.catalogName}>{service.name}</Text>
                <Text style={styles.catalogMeta}>
                  {service.duration_minutes} min • {service.category}
                </Text>
              </View>
              <Text style={styles.catalogPrice}>₹{service.price}</Text>
            </View>
          ))
        )}
        {services.length > 3 && (
          <TouchableOpacity
            style={styles.viewAllButton}
            onPress={() => router.push('/owner/services')}
          >
            <Text style={styles.viewAllText}>View all {services.length} services</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Packages ({packages.length})</Text>
          <TouchableOpacity
            style={styles.manageButton}
            onPress={() => router.push('/owner/services')}
          >
            <Text style={styles.manageButtonText}>Manage</Text>
          </TouchableOpacity>
        </View>

        {packages.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No packages created yet</Text>
            <Text style={styles.emptyStateSubtext}>Packages are coming soon!</Text>
          </View>
        ) : (
          <>
            {packages.slice(0, 3).map((pkg) => (
              <View key={pkg.id} style={styles.catalogItem}>
                <View>
                  <Text style={styles.catalogName}>{pkg.name}</Text>
                  <Text style={styles.catalogMeta}>{pkg.duration_minutes} min</Text>
                </View>
                <View style={styles.packagePricing}>
                  <Text style={styles.originalPrice}>₹{pkg.original_price}</Text>
                  <Text style={styles.catalogPrice}>₹{pkg.discounted_price}</Text>
                </View>
              </View>
            ))}
            {packages.length > 3 && (
              <TouchableOpacity
                style={styles.viewAllButton}
                onPress={() => router.push('/owner/services')}
              >
                <Text style={styles.viewAllText}>View all {packages.length} packages</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>
    </View>
  );
}

function TeamSection({ salonId }: { salonId: string }) {
  const router = useRouter();
  const [staff, setStaff] = useState<any[]>([]);

  useEffect(() => {
    loadStaff();
  }, [salonId]);

  const loadStaff = async () => {
    try {
      const { data } = await supabase
        .from('staff')
        .select('*')
        .eq('salon_id', salonId)
        .order('name');

      setStaff(data || []);
    } catch (error) {
      console.error('Error loading staff:', error);
    }
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Team Members ({staff.length})</Text>
        <TouchableOpacity
          style={styles.manageButton}
          onPress={() => router.push('/owner/team')}
        >
          <Text style={styles.manageButtonText}>Manage</Text>
        </TouchableOpacity>
      </View>

      {staff.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No team members added yet</Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/owner/team')}
          >
            <Users size={18} color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Add Team Members</Text>
          </TouchableOpacity>
        </View>
      ) : (
        staff.slice(0, 3).map((member) => (
          <View key={member.id} style={styles.teamCard}>
            <View style={styles.teamAvatar}>
              <User size={32} color="#8B5CF6" />
            </View>
            <View style={styles.teamInfo}>
              <Text style={styles.teamName}>{member.name}</Text>
              <Text style={styles.teamTitle}>{member.title || 'Staff Member'}</Text>
              <View style={styles.teamStats}>
                <Text style={styles.teamStat}>{member.total_bookings || 0} bookings</Text>
                <Text style={styles.teamStat}>₹{member.total_earnings || 0} earned</Text>
              </View>
            </View>
          </View>
        ))
      )}
      {staff.length > 3 && (
        <TouchableOpacity
          style={styles.viewAllButton}
          onPress={() => router.push('/owner/team')}
        >
          <Text style={styles.viewAllText}>View all {staff.length} team members</Text>
        </TouchableOpacity>
      )}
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
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#E9D5FF',
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabScrollContent: {
    paddingHorizontal: 12,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 8,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#8B5CF6',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  tabTextActive: {
    color: '#8B5CF6',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    marginBottom: 24,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    margin: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  sectionBlock: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  appointmentCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  appointmentInfo: {
    flex: 1,
  },
  appointmentTime: {
    fontSize: 16,
    fontWeight: '700',
    color: '#8B5CF6',
    marginBottom: 4,
  },
  appointmentClient: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  appointmentService: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 2,
  },
  appointmentStaff: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  appointmentStatus: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  statusPending: {
    backgroundColor: '#FEF3C7',
  },
  statusConfirmed: {
    backgroundColor: '#DBEAFE',
  },
  statusCompleted: {
    backgroundColor: '#D1FAE5',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    textTransform: 'capitalize',
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  listItemName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  listItemSubtext: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  listItemValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#10B981',
  },
  catalogItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  catalogName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  catalogMeta: {
    fontSize: 13,
    color: '#6B7280',
  },
  catalogPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
  },
  packagePricing: {
    alignItems: 'flex-end',
  },
  originalPrice: {
    fontSize: 13,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
    marginBottom: 2,
  },
  teamCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  teamAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F3E8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  teamInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  teamTitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  teamStats: {
    flexDirection: 'row',
    gap: 16,
  },
  teamStat: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingVertical: 40,
  },
  placeholderTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
  },
  placeholderText: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  actionButton: {
    backgroundColor: '#8B5CF6',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20,
  },
  manageButton: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  manageButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8B5CF6',
  },
  primaryButton: {
    backgroundColor: '#8B5CF6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
    marginTop: 12,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  emptyState: {
    padding: 32,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  viewAllButton: {
    marginTop: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8B5CF6',
  },
  comingSoonBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8B5CF6',
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
});
