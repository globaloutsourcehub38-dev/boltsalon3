import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Plus, X, ArrowRight } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { ServiceCategory } from '@/types/database';

interface ServiceInput {
  id: string;
  name: string;
  category: ServiceCategory;
  price: string;
  duration: string;
}

interface PackageInput {
  id: string;
  name: string;
  description: string;
  original_price: string;
  discounted_price: string;
  duration: string;
}

interface StaffInput {
  id: string;
  name: string;
  title: string;
  bio: string;
}

export default function SalonSetupScreen() {
  const router = useRouter();
  const { user, refreshProfile } = useAuth();

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [salonName, setSalonName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [description, setDescription] = useState('');

  const [services, setServices] = useState<ServiceInput[]>([
    { id: '1', name: '', category: 'hair', price: '', duration: '' },
  ]);

  const [packages, setPackages] = useState<PackageInput[]>([
    { id: '1', name: '', description: '', original_price: '', discounted_price: '', duration: '' },
  ]);

  const [staff, setStaff] = useState<StaffInput[]>([
    { id: '1', name: '', title: '', bio: '' },
  ]);

  const addService = () => {
    setServices([
      ...services,
      { id: Date.now().toString(), name: '', category: 'hair', price: '', duration: '' },
    ]);
  };

  const removeService = (id: string) => {
    if (services.length > 1) {
      setServices(services.filter((s) => s.id !== id));
    }
  };

  const updateService = (id: string, field: keyof ServiceInput, value: any) => {
    setServices(services.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const addPackage = () => {
    setPackages([
      ...packages,
      {
        id: Date.now().toString(),
        name: '',
        description: '',
        original_price: '',
        discounted_price: '',
        duration: '',
      },
    ]);
  };

  const removePackage = (id: string) => {
    if (packages.length > 1) {
      setPackages(packages.filter((p) => p.id !== id));
    }
  };

  const updatePackage = (id: string, field: keyof PackageInput, value: string) => {
    setPackages(packages.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const addStaff = () => {
    setStaff([
      ...staff,
      { id: Date.now().toString(), name: '', title: '', bio: '' },
    ]);
  };

  const removeStaff = (id: string) => {
    if (staff.length > 1) {
      setStaff(staff.filter((s) => s.id !== id));
    }
  };

  const updateStaff = (id: string, field: keyof StaffInput, value: string) => {
    setStaff(staff.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const validateStep1 = () => {
    if (!salonName || !address || !city || !phone) {
      Alert.alert('Error', 'Please fill in all required salon details');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    const validServices = services.filter(
      (s) => s.name && s.price && s.duration
    );
    if (validServices.length === 0) {
      Alert.alert('Error', 'Please add at least one complete service');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 1 && !validateStep1()) return;
    if (currentStep === 2 && !validateStep2()) return;
    setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in');
      return;
    }

    setLoading(true);
    try {
      const slug = salonName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

      const { data: salonData, error: salonError } = await supabase
        .from('salons')
        .insert({
          owner_id: user.id,
          name: salonName,
          slug: `${slug}-${Date.now()}`,
          address,
          city,
          state: state || null,
          postal_code: postalCode || null,
          phone,
          email: email || null,
          description: description || null,
          status: 'approved',
        })
        .select()
        .single();

      if (salonError) throw salonError;

      const validServices = services.filter((s) => s.name && s.price && s.duration);
      if (validServices.length > 0) {
        const { error: servicesError } = await supabase.from('services').insert(
          validServices.map((s) => ({
            salon_id: salonData.id,
            name: s.name,
            category: s.category,
            price: parseFloat(s.price),
            duration_minutes: parseInt(s.duration),
          }))
        );
        if (servicesError) throw servicesError;
      }

      const validPackages = packages.filter(
        (p) => p.name && p.original_price && p.discounted_price
      );
      if (validPackages.length > 0) {
        const { error: packagesError } = await supabase.from('packages').insert(
          validPackages.map((p) => ({
            salon_id: salonData.id,
            name: p.name,
            description: p.description || null,
            original_price: parseFloat(p.original_price),
            discounted_price: parseFloat(p.discounted_price),
            duration_minutes: parseInt(p.duration) || 60,
          }))
        );
        if (packagesError) throw packagesError;
      }

      const validStaff = staff.filter((s) => s.name);
      if (validStaff.length > 0) {
        const { error: staffError } = await supabase.from('staff').insert(
          validStaff.map((s) => ({
            salon_id: salonData.id,
            name: s.name,
            title: s.title || null,
            bio: s.bio || null,
          }))
        );
        if (staffError) throw staffError;
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .update({ setup_completed: true })
        .eq('id', user.id);

      if (profileError) throw profileError;

      await refreshProfile();

      Alert.alert(
        'Success',
        'Your salon has been set up successfully and is now live!',
        [{ text: 'OK', onPress: () => router.replace('/owner/dashboard') }]
      );
    } catch (error: any) {
      console.error('Error setting up salon:', error);
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Salon Details</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Salon Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter salon name"
          value={salonName}
          onChangeText={setSalonName}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Address *</Text>
        <TextInput
          style={styles.input}
          placeholder="Street address"
          value={address}
          onChangeText={setAddress}
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
          <Text style={styles.label}>City *</Text>
          <TextInput
            style={styles.input}
            placeholder="City"
            value={city}
            onChangeText={setCity}
          />
        </View>

        <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
          <Text style={styles.label}>State</Text>
          <TextInput
            style={styles.input}
            placeholder="State"
            value={state}
            onChangeText={setState}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Postal Code</Text>
        <TextInput
          style={styles.input}
          placeholder="Postal code"
          value={postalCode}
          onChangeText={setPostalCode}
          keyboardType="numeric"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Phone Number *</Text>
        <TextInput
          style={styles.input}
          placeholder="Contact number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          placeholder="Contact email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Tell customers about your salon"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />
      </View>
    </View>
  );

  const categories: ServiceCategory[] = [
    'hair',
    'nails',
    'spa',
    'massage',
    'facial',
    'waxing',
    'makeup',
    'barber',
  ];

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Services</Text>
      <Text style={styles.stepSubtitle}>Add the services you offer</Text>

      {services.map((service, index) => (
        <View key={service.id} style={styles.itemCard}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemNumber}>Service {index + 1}</Text>
            {services.length > 1 && (
              <TouchableOpacity onPress={() => removeService(service.id)}>
                <X size={20} color="#EF4444" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Service Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Haircut, Facial, Massage"
              value={service.name}
              onChangeText={(value) => updateService(service.id, 'name', value)}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Category *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.categoryChips}>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryChip,
                      service.category === cat && styles.categoryChipActive,
                    ]}
                    onPress={() => updateService(service.id, 'category', cat)}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        service.category === cat && styles.categoryChipTextActive,
                      ]}
                    >
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Price (₹) *</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                value={service.price}
                onChangeText={(value) => updateService(service.id, 'price', value)}
                keyboardType="numeric"
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Duration (min) *</Text>
              <TextInput
                style={styles.input}
                placeholder="30"
                value={service.duration}
                onChangeText={(value) => updateService(service.id, 'duration', value)}
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={addService}>
        <Plus size={20} color="#8B5CF6" />
        <Text style={styles.addButtonText}>Add Another Service</Text>
      </TouchableOpacity>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Packages (Optional)</Text>
      <Text style={styles.stepSubtitle}>Create service packages with discounts</Text>

      {packages.map((pkg, index) => (
        <View key={pkg.id} style={styles.itemCard}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemNumber}>Package {index + 1}</Text>
            {packages.length > 1 && (
              <TouchableOpacity onPress={() => removePackage(pkg.id)}>
                <X size={20} color="#EF4444" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Package Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Bridal Package, Spa Day"
              value={pkg.name}
              onChangeText={(value) => updatePackage(pkg.id, 'name', value)}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="What's included in this package?"
              value={pkg.description}
              onChangeText={(value) => updatePackage(pkg.id, 'description', value)}
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Original Price (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                value={pkg.original_price}
                onChangeText={(value) => updatePackage(pkg.id, 'original_price', value)}
                keyboardType="numeric"
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Discounted Price (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                value={pkg.discounted_price}
                onChangeText={(value) => updatePackage(pkg.id, 'discounted_price', value)}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Duration (minutes)</Text>
            <TextInput
              style={styles.input}
              placeholder="120"
              value={pkg.duration}
              onChangeText={(value) => updatePackage(pkg.id, 'duration', value)}
              keyboardType="numeric"
            />
          </View>
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={addPackage}>
        <Plus size={20} color="#8B5CF6" />
        <Text style={styles.addButtonText}>Add Another Package</Text>
      </TouchableOpacity>
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Team Members (Optional)</Text>
      <Text style={styles.stepSubtitle}>Add your staff members</Text>

      {staff.map((member, index) => (
        <View key={member.id} style={styles.itemCard}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemNumber}>Team Member {index + 1}</Text>
            {staff.length > 1 && (
              <TouchableOpacity onPress={() => removeStaff(member.id)}>
                <X size={20} color="#EF4444" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Full name"
              value={member.name}
              onChangeText={(value) => updateStaff(member.id, 'name', value)}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Title/Role</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Hair Stylist, Massage Therapist"
              value={member.title}
              onChangeText={(value) => updateStaff(member.id, 'title', value)}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Bio</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Brief description"
              value={member.bio}
              onChangeText={(value) => updateStaff(member.id, 'bio', value)}
              multiline
              numberOfLines={3}
            />
          </View>
        </View>
      ))}

      <TouchableOpacity style={styles.addButton} onPress={addStaff}>
        <Plus size={20} color="#8B5CF6" />
        <Text style={styles.addButtonText}>Add Another Team Member</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.header}>
        <Text style={styles.headerTitle}>Set Up Your Salon</Text>
        <Text style={styles.headerSubtitle}>
          Step {currentStep} of 4
        </Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${(currentStep / 4) * 100}%` }]} />
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {currentStep === 1 && renderStep1()}
        {currentStep === 2 && renderStep2()}
        {currentStep === 3 && renderStep3()}
        {currentStep === 4 && renderStep4()}
      </ScrollView>

      <View style={styles.footer}>
        {currentStep > 1 && (
          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}

        {currentStep < 4 ? (
          <TouchableOpacity
            style={[styles.nextButton, currentStep === 1 && { flex: 1 }]}
            onPress={handleNext}
          >
            <Text style={styles.nextButtonText}>Next</Text>
            <ArrowRight size={20} color="#FFFFFF" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.submitButtonText}>
              {loading ? 'Submitting...' : 'Complete Setup'}
            </Text>
          </TouchableOpacity>
        )}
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
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#E9D5FF',
    marginBottom: 16,
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  content: {
    flex: 1,
  },
  stepContainer: {
    padding: 20,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#111827',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  itemNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8B5CF6',
  },
  categoryChips: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoryChipActive: {
    backgroundColor: '#8B5CF6',
    borderColor: '#8B5CF6',
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#8B5CF6',
    borderStyle: 'dashed',
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8B5CF6',
    marginLeft: 8,
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  backButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  nextButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#8B5CF6',
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginRight: 8,
  },
  submitButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#10B981',
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
