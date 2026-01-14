import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';

export default function PatientDetails() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (params.patientData) {
      try {
        const parsedData = JSON.parse(params.patientData as string);
        setData(parsedData);
      } catch (error) {
        console.error('Error parsing patient data:', error);
      }
    }
  }, [params]);

  if (!data) {
    return (
      <SafeAreaView style={styles.container}>
        <Text>Loading...</Text>
      </SafeAreaView>
    );
  }

  const { patient, recent_records, recent_prescriptions } = data;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#2563eb" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Patient Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Patient Info Card */}
        <View style={styles.patientCard}>
          <View style={styles.avatarContainer}>
            <Ionicons name="person" size={48} color="#2563eb" />
          </View>
          <Text style={styles.patientName}>{patient.name}</Text>
          <Text style={styles.patientEmail}>{patient.email}</Text>

          <View style={styles.patientDetails}>
            {patient.blood_group && (
              <View style={styles.detailItem}>
                <Ionicons name="water" size={16} color="#dc2626" />
                <Text style={styles.detailText}>{patient.blood_group}</Text>
              </View>
            )}
            {patient.date_of_birth && (
              <View style={styles.detailItem}>
                <Ionicons name="calendar" size={16} color="#6b7280" />
                <Text style={styles.detailText}>{patient.date_of_birth}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() =>
              router.push({
                pathname: '/(doctor)/add-record',
                params: { patientId: patient._id },
              })
            }
          >
            <Ionicons name="document-text" size={24} color="#2563eb" />
            <Text style={styles.actionText}>Add Record</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() =>
              router.push({
                pathname: '/(doctor)/create-prescription',
                params: { patientId: patient._id, patientName: patient.name },
              })
            }
          >
            <Ionicons name="medical" size={24} color="#16a34a" />
            <Text style={styles.actionText}>Create Prescription</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Records */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Medical Records</Text>
          {recent_records && recent_records.length > 0 ? (
            recent_records.map((record: any) => (
              <View key={record._id} style={styles.recordCard}>
                <View style={styles.recordHeader}>
                  <Ionicons name="document-text" size={20} color="#2563eb" />
                  <Text style={styles.recordDiagnosis}>{record.diagnosis}</Text>
                </View>
                <Text style={styles.recordDate}>
                  {record.date ? format(new Date(record.date), 'MMM dd, yyyy') : 'N/A'}
                </Text>
                {record.notes && <Text style={styles.recordNotes}>{record.notes}</Text>}
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No medical records yet</Text>
          )}
        </View>

        {/* Recent Prescriptions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Prescriptions</Text>
          {recent_prescriptions && recent_prescriptions.length > 0 ? (
            recent_prescriptions.map((prescription: any) => (
              <View key={prescription._id} style={styles.recordCard}>
                <View style={styles.recordHeader}>
                  <Ionicons name="medical" size={20} color="#16a34a" />
                  <Text style={styles.recordDiagnosis}>
                    {prescription.diagnosis || 'Prescription'}
                  </Text>
                </View>
                <Text style={styles.recordDate}>
                  {prescription.date ? format(new Date(prescription.date), 'MMM dd, yyyy') : 'N/A'}
                </Text>
                {prescription.medications && (
                  <Text style={styles.medCount}>
                    {prescription.medications.length} medication(s)
                  </Text>
                )}
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No prescriptions yet</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    paddingTop: 60,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1f2937',
  },
  scrollContent: {
    padding: 24,
  },
  patientCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  patientName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  patientEmail: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  patientDetails: {
    flexDirection: 'row',
    gap: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 14,
    color: '#1f2937',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginTop: 8,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  recordCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  recordDiagnosis: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginLeft: 8,
  },
  recordDate: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  recordNotes: {
    fontSize: 14,
    color: '#4b5563',
    marginTop: 4,
  },
  medCount: {
    fontSize: 14,
    color: '#16a34a',
    marginTop: 4,
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    paddingVertical: 24,
  },
});