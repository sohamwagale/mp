# MediPass - QR-Based Patient Health Record System

A comprehensive mobile application built with React Native (Expo) and FastAPI for managing patient health records through QR code technology.

## Features

### For Patients:
- 📱 **Personal QR Code**: Unique QR code for instant health record access
- 📋 **Medical Records**: View complete medical history
- 💊 **Digital Prescriptions**: Access prescriptions with PDF download
- ⏰ **Medication Reminders**: Track medications with smart reminders
- 👤 **Profile Management**: Manage personal health information

### For Doctors:
- 📸 **QR Scanner**: Scan patient QR codes for instant record access
- 🩺 **Add Medical Records**: Document patient visits and diagnoses
- 📝 **Create Prescriptions**: Generate digital prescriptions with PDF export
- 📊 **Patient History**: View complete patient medical timeline

## Tech Stack

### Frontend:
- React Native with Expo
- Expo Router for navigation
- React Native QR Code SVG
- Expo Camera for QR scanning
- Expo Notifications for reminders
- AsyncStorage for local data
- Axios for API calls

### Backend:
- FastAPI
- MongoDB with Motor (async driver)
- JWT Authentication
- Bcrypt for password hashing
- ReportLab for PDF generation

## Installation

### Prerequisites:
- Node.js 16+
- Python 3.11+
- MongoDB
- Expo Go app (for testing on physical device)

### Backend Setup:
```bash
cd backend
pip install -r requirements.txt
```

### Frontend Setup:
```bash
cd frontend
yarn install
```

## Running the Application

### Start Backend:
```bash
cd backend
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Start Frontend:
```bash
cd frontend
expo start
```

Scan the QR code with:
- **iOS**: Camera app or Expo Go
- **Android**: Expo Go app

## API Endpoints

### Authentication:
- `POST /api/auth/register` - Register new user (patient/doctor)
- `POST /api/auth/login` - Login user

### Patient Endpoints:
- `GET /api/patient/profile/{user_id}` - Get patient profile
- `GET /api/patient/records/{patient_id}` - Get medical records
- `GET /api/patient/prescriptions/{patient_id}` - Get prescriptions
- `GET /api/patient/medications/{patient_id}` - Get medications
- `POST /api/medication/mark-taken` - Mark medication as taken

### Doctor Endpoints:
- `GET /api/doctor/scan-patient/{qr_code}` - Scan patient QR code
- `POST /api/doctor/add-record` - Add medical record
- `POST /api/doctor/create-prescription` - Create prescription
- `GET /api/prescription/pdf/{prescription_id}` - Get prescription PDF

## Database Schema

### Users Collection:
- Basic info (name, email, password, role)
- Patient specific: date_of_birth, blood_group, allergies, qr_code
- Doctor specific: specialization, license_number

### Medical Records Collection:
- patient_id, doctor_id
- diagnosis, symptoms, notes
- date, attachments

### Prescriptions Collection:
- patient_id, doctor_id
- medications array
- diagnosis, notes, date
- pdf_base64 (generated PDF)

### Medications Collection:
- prescription_id, patient_id
- name, dosage, frequency, duration
- start_date, end_date
- taken_log (adherence tracking)

## Features Implementation

### QR Code System:
- Unique QR code generated per patient on registration
- Doctors scan QR code to access patient records instantly
- Secure and privacy-focused

### Prescription PDF:
- Professional PDF generation with patient info
- Medication table with dosage and duration
- Doctor signature and credentials
- Base64 encoded for storage

### Medication Reminders:
- Push notifications support
- Track medication adherence
- Mark as taken functionality
- Active/inactive medication status

## Testing

### Test Accounts:
```
Patient:
Email: patient@test.com
Password: test123

Doctor:
Email: doctor@test.com
Password: test123
```

### Test Flow:
1. Register as patient → See QR code on home screen
2. Register as doctor → Access QR scanner
3. Doctor scans patient QR code
4. Doctor adds medical record
5. Doctor creates prescription
6. Patient views records and prescriptions
7. Patient tracks medications

## Security

- JWT token-based authentication
- Bcrypt password hashing
- Role-based access control (patient/doctor)
- Secure QR code validation

## Mobile App Permissions

### iOS:
- Camera access (for QR scanning)
- Photo library (for PDF saving)

### Android:
- Camera
- External storage read/write

## Known Limitations

- Push notifications work better on physical devices
- PDF generation creates base64 strings (storage consideration)
- QR scanning requires camera (physical device or emulator with camera)

## Future Enhancements

- AI-powered health insights
- Medication interaction warnings
- Telemedicine integration
- Multi-language support
- Lab reports integration
- Health metrics tracking

## Support

For issues or questions, please check:
- Expo documentation: https://docs.expo.dev
- FastAPI documentation: https://fastapi.tiangolo.com

## License

Private - All Rights Reserved
