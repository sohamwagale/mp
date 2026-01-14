import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, ActivityIndicator, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';
import { format, isAfter, isBefore } from 'date-fns';
import * as Notifications from 'expo-notifications';

export default function Medications() {
  const { user } = useAuth();
  const [medications, setMedications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadMedications();
    requestNotificationPermission();
  }, []);

  const requestNotificationPermission = async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      console.log('Notification permission not granted');
    }
  };

  const loadMedications = async () => {
    try {
      const response = await api.get(`/patient/medications/${user?._id}`);
      setMedications(response.data);
    } catch (error) {
      console.error('Error loading medications:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadMedications();
  };

  const markAsTaken = async (medication: any) => {
    try {
      const now = new Date();
      await api.post('/medication/mark-taken', {
        medication_id: medication._id,
        date: format(now, 'yyyy-MM-dd'),
        time: format(now, 'HH:mm'),
        taken: true,
      });
      Alert.alert('Success', 'Medication marked as taken');
      loadMedications();
    } catch (error) {
      console.error('Error marking medication:', error);
      Alert.alert('Error', 'Failed to update medication status');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const activeMedications = medications.filter(med => {
    const endDate = new Date(med.end_date);
    return isAfter(endDate, new Date());
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Medications</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{activeMedications.length} Active</Text>
        </View>
      </View>
      
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {medications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="medkit-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyText}>No medications yet</Text>
            <Text style={styles.emptySubtext}>Your prescribed medications will appear here</Text>
          </View>
        ) : (
          medications.map((medication) => {
            const endDate = new Date(medication.end_date);
            const isActive = isAfter(endDate, new Date());
            
            return (
              <View
                key={medication._id}
                style={[
                  styles.medicationCard,
                  !isActive && styles.medicationCardInactive,
                ]}
              >
                <View style={styles.cardHeader}>
                  <View style={[
                    styles.iconContainer,
                    !isActive && styles.iconContainerInactive,
                  ]}>
                    <Ionicons
                      name="medical"
                      size={24}
                      color={isActive ? '#f59e0b' : '#9ca3af'}
                    />
                  </View>
                  <View style={styles.medicationInfo}>
                    <Text style={styles.medName}>{medication.name}</Text>
                    <Text style={styles.medDosage}>{medication.dosage}</Text>
                  </View>
                  {isActive && (
                    <View style={styles.activeIndicator}>
                      <Text style={styles.activeText}>Active</Text>
                    </View>
                  )}
                </View>

                <View style={styles.detailsSection}>
                  <View style={styles.detailRow}>
                    <Ionicons name="time-outline" size={16} color="#6b7280" />
                    <Text style={styles.detailText}>{medication.frequency}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="calendar-outline" size={16} color="#6b7280" />
                    <Text style={styles.detailText}>
                      Until {format(endDate, 'MMM dd, yyyy')}
                    </Text>
                  </View>
                </View>

                {medication.instructions && (
                  <View style={styles.instructionsSection}>
                    <Text style={styles.instructionsLabel}>Instructions:</Text>
                    <Text style={styles.instructionsText}>{medication.instructions}</Text>
                  </View>
                )}

                {isActive && (
                  <TouchableOpacity
                    style={styles.takeButton}
                    onPress={() => markAsTaken(medication)}
                  >
                    <Ionicons name="checkmark-circle" size={20} color="#16a34a" />
                    <Text style={styles.takeButtonText}>Mark as Taken</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingTop: 60,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  badge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#16a34a',
  },
  scrollContent: {
    padding: 24,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
  },
  medicationCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  medicationCardInactive: {
    opacity: 0.6,
  },
  cardHeader: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'center',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fef3c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconContainerInactive: {
    backgroundColor: '#f3f4f6',
  },
  medicationInfo: {
    flex: 1,
  },
  medName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  medDosage: {
    fontSize: 14,
    color: '#6b7280',
  },
  activeIndicator: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#16a34a',
  },
  detailsSection: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 8,
  },
  instructionsSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  instructionsLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 4,
  },
  instructionsText: {
    fontSize: 14,
    color: '#1f2937',
    lineHeight: 20,
  },
  takeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0fdf4',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 12,
  },
  takeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#16a34a',
    marginLeft: 8,
  },
});