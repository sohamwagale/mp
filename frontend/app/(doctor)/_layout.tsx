import { Stack } from 'expo-router';

export default function DoctorLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="scanner" />
      <Stack.Screen name="patient-details" />
      <Stack.Screen name="add-record" />
      <Stack.Screen name="create-prescription" />
    </Stack>
  );
}