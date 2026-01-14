import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../utils/api';

interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  duration_days: string;
  instructions: string;
}

export default function CreatePrescription() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [medications, setMedications] = useState<Medication[]>([
    { name: '', dosage: '', frequency: '', duration_days: '', instructions: '' },
  ]);
  const [loading, setLoading] = useState(false);

  const addMedication = () => {
    setMedications([
      ...medications,
      { name: '', dosage: '', frequency: '', duration_days: '', instructions: '' },
    ]);
  };

  const removeMedication = (index: number) => {
    if (medications.length > 1) {
      const newMeds = medications.filter((_, i) => i !== index);
      setMedications(newMeds);
    }
  };

  const updateMedication = (index: number, field: keyof Medication, value: string) => {
    const newMeds = [...medications];
    newMeds[index][field] = value;
    setMedications(newMeds);
  };

  const handleSubmit = async () => {
    // Validate medications
    const validMedications = medications.filter(
      (med) => med.name.trim() && med.dosage.trim() && med.frequency.trim() && med.duration_days.trim()
    );

    if (validMedications.length === 0) {
      Alert.alert('Error', 'Please add at least one medication with all required fields');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        patient_id: params.patientId,
        diagnosis: diagnosis.trim() || undefined,
        notes: notes.trim() || undefined,
        medications: validMedications.map((med) => ({
          name: med.name.trim(),
          dosage: med.dosage.trim(),
          frequency: med.frequency.trim(),
          duration_days: parseInt(med.duration_days),
          instructions: med.instructions.trim() || undefined,
        })),
      };

      await api.post(`/doctor/create-prescription?doctor_id=${user?._id}`, payload);

      Alert.alert('Success', 'Prescription created successfully', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to create prescription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#2563eb" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Prescription</Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.patientInfo}>
            <Ionicons name="person-circle" size={24} color="#2563eb" />
            <Text style={styles.patientName}>{params.patientName}</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Diagnosis</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter diagnosis"
                value={diagnosis}
                onChangeText={setDiagnosis}
                placeholderTextColor="#9ca3af"
              />
            </View>

            <View style={styles.medicationsSection}>
              <View style={styles.medicationsHeader}>
                <Text style={styles.sectionTitle}>Medications</Text>
                <TouchableOpacity style={styles.addButton} onPress={addMedication}>
                  <Ionicons name="add-circle" size={24} color="#16a34a" />
                </TouchableOpacity>
              </View>

              {medications.map((med, index) => (
                <View key={index} style={styles.medicationCard}>
                  <View style={styles.medicationHeader}>
                    <Text style={styles.medicationNumber}>Medication {index + 1}</Text>
                    {medications.length > 1 && (
                      <TouchableOpacity onPress={() => removeMedication(index)}>
                        <Ionicons name="close-circle" size={24} color="#dc2626" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <TextInput
                    style={styles.medInput}
                    placeholder="Medicine name *"
                    value={med.name}
                    onChangeText={(value) => updateMedication(index, 'name', value)}
                    placeholderTextColor="#9ca3af"
                  />

                  <View style={styles.row}>
                    <TextInput
                      style={[styles.medInput, styles.halfInput]}
                      placeholder="Dosage *"
                      value={med.dosage}
                      onChangeText={(value) => updateMedication(index, 'dosage', value)}
                      placeholderTextColor="#9ca3af"
                    />
                    <TextInput
                      style={[styles.medInput, styles.halfInput]}
                      placeholder="Days *"
                      value={med.duration_days}
                      onChangeText={(value) => updateMedication(index, 'duration_days', value)}
                      keyboardType="numeric"
                      placeholderTextColor="#9ca3af"
                    />
                  </View>

                  <TextInput
                    style={styles.medInput}
                    placeholder="Frequency (e.g., Twice daily) *"
                    value={med.frequency}
                    onChangeText={(value) => updateMedication(index, 'frequency', value)}
                    placeholderTextColor="#9ca3af"
                  />

                  <TextInput
                    style={[styles.medInput, styles.textArea]}
                    placeholder="Instructions (optional)"
                    value={med.instructions}
                    onChangeText={(value) => updateMedication(index, 'instructions', value)}
                    multiline
                    numberOfLines={2}
                    textAlignVertical="top"
                    placeholderTextColor="#9ca3af"
                  />
                </View>
              ))}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Additional Notes</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Additional instructions or notes"
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                placeholderTextColor="#9ca3af"
              />
            </View>

            <TouchableOpacity
              style={[styles.submitButton, loading && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={loading}
            >
              <Text style={styles.submitButtonText}>
                {loading ? 'Creating Prescription...' : 'Create Prescription'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
  },
  patientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginLeft: 12,
  },
  form: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1f2937',
    backgroundColor: '#f9fafb',
  },
  textArea: {
    minHeight: 80,
    paddingTop: 12,
  },
  medicationsSection: {
    marginBottom: 24,
  },
  medicationsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  addButton: {
    padding: 4,
  },
  medicationCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  medicationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  medicationNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  medInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1f2937',
    backgroundColor: '#ffffff',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  submitButton: {
    backgroundColor: '#16a34a',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
