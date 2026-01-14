import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import api from '../../utils/api';

export default function PatientHome() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    records: 0,
    prescriptions: 0,
    medications: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [recordsRes, prescriptionsRes, medicationsRes] = await Promise.all([
        api.get(`/patient/records/${user?._id}`),
        api.get(`/patient/prescriptions/${user?._id}`),
        api.get(`/patient/medications/${user?._id}`),
      ]);
      
      setStats({
        records: recordsRes.data.length,
        prescriptions: prescriptionsRes.data.length,
        medications: medicationsRes.data.length,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello,</Text>
            <Text style={styles.name}>{user?.name}</Text>
          </View>
          <View style={styles.iconCircle}>
            <Ionicons name="person" size={32} color="#2563eb" />
          </View>
        </View>

        {/* QR Code Section */}
        <View style={styles.qrSection}>
          <View style={styles.qrHeader}>
            <Ionicons name="qr-code" size={24} color="#2563eb" />
            <Text style={styles.qrTitle}>Your Medical QR Code</Text>
          </View>
          <Text style={styles.qrSubtitle}>Show this to your doctor for instant access to your records</Text>
          
          <View style={styles.qrContainer}>
            {user?.qr_code ? (
              <QRCode
                value={user.qr_code}
                size={200}
                backgroundColor="white"
                color="#1f2937"
              />
            ) : (
              <Text>No QR Code Available</Text>
            )}
          </View>
        </View>

        {/* Stats Section */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Quick Stats</Text>
          
          {loading ? (
            <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 24 }} />
          ) : (
            <View style={styles.statsGrid}>
              <View style={[styles.statCard, { backgroundColor: '#dbeafe' }]}>
                <Ionicons name="document-text" size={32} color="#2563eb" />
                <Text style={styles.statNumber}>{stats.records}</Text>
                <Text style={styles.statLabel}>Medical Records</Text>
              </View>

              <View style={[styles.statCard, { backgroundColor: '#dcfce7' }]}>
                <Ionicons name="medical" size={32} color="#16a34a" />
                <Text style={styles.statNumber}>{stats.prescriptions}</Text>
                <Text style={styles.statLabel}>Prescriptions</Text>
              </View>

              <View style={[styles.statCard, { backgroundColor: '#fef3c7' }]}>
                <Ionicons name="medkit" size={32} color="#f59e0b" />
                <Text style={styles.statNumber}>{stats.medications}</Text>
                <Text style={styles.statLabel}>Active Medications</Text>
              </View>
            </View>
          )}
        </View>

        {/* Health Info */}
        {user?.blood_group && (
          <View style={styles.healthInfo}>
            <View style={styles.healthItem}>
              <Ionicons name="water" size={20} color="#dc2626" />
              <Text style={styles.healthLabel}>Blood Group</Text>
              <Text style={styles.healthValue}>{user.blood_group}</Text>
            </View>
            {user?.date_of_birth && (
              <View style={styles.healthItem}>
                <Ionicons name="calendar" size={20} color="#2563eb" />
                <Text style={styles.healthLabel}>Date of Birth</Text>
                <Text style={styles.healthValue}>{user.date_of_birth}</Text>
              </View>
            )}
          </View>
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
  scrollContent: {
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  greeting: {
    fontSize: 16,
    color: '#6b7280',
  },
  name: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 4,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrSection: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  qrHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  qrTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginLeft: 12,
  },
  qrSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  qrContainer: {
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
  },
  statsSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '30%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 4,
  },
  healthInfo: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  healthItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  healthLabel: {
    flex: 1,
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 12,
  },
  healthValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
});