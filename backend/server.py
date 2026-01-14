from fastapi import FastAPI, APIRouter, HTTPException, status
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
from passlib.context import CryptContext
import jwt
from bson import ObjectId
import io
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib import colors
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT Configuration
SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30 * 24 * 60  # 30 days

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Helper function to convert ObjectId to string
def serialize_doc(doc):
    if doc and "_id" in doc:
        doc["_id"] = str(doc["_id"])
    return doc

def serialize_docs(docs):
    return [serialize_doc(doc) for doc in docs]

# ==================== Models ====================

class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str  # "patient" or "doctor"
    phone: Optional[str] = None
    # Patient specific
    date_of_birth: Optional[str] = None
    blood_group: Optional[str] = None
    allergies: Optional[List[str]] = None
    # Doctor specific
    specialization: Optional[str] = None
    license_number: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class MedicalRecordCreate(BaseModel):
    patient_id: str
    diagnosis: str
    symptoms: Optional[str] = None
    notes: Optional[str] = None
    attachments: Optional[List[str]] = None  # base64 encoded images

class MedicationItem(BaseModel):
    name: str
    dosage: str
    frequency: str  # "Once daily", "Twice daily", etc.
    duration_days: int
    instructions: Optional[str] = None

class PrescriptionCreate(BaseModel):
    patient_id: str
    medications: List[MedicationItem]
    diagnosis: Optional[str] = None
    notes: Optional[str] = None

class MedicationTaken(BaseModel):
    medication_id: str
    date: str
    time: str
    taken: bool

# ==================== Helper Functions ====================

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def generate_qr_code_data(user_id: str) -> str:
    """Generate unique QR code data for patient"""
    return f"MEDIPASS_{user_id}_{uuid.uuid4().hex[:8]}"

def generate_prescription_pdf(prescription_data: dict, patient_data: dict, doctor_data: dict) -> str:
    """Generate PDF prescription and return base64 encoded string"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    elements = []
    styles = getSampleStyleSheet()
    
    # Title
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#2563eb'),
        spaceAfter=30,
        alignment=1
    )
    elements.append(Paragraph("MediPass Prescription", title_style))
    elements.append(Spacer(1, 0.2 * inch))
    
    # Patient Info
    patient_info = [
        ["Patient Name:", patient_data.get('name', 'N/A')],
        ["Patient ID:", str(prescription_data.get('patient_id', 'N/A'))],
        ["Date:", prescription_data.get('date', datetime.now().strftime('%Y-%m-%d'))],
    ]
    patient_table = Table(patient_info, colWidths=[2*inch, 4*inch])
    patient_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f3f4f6')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e5e7eb'))
    ]))
    elements.append(patient_table)
    elements.append(Spacer(1, 0.3 * inch))
    
    # Medications
    elements.append(Paragraph("<b>Prescribed Medications:</b>", styles['Heading2']))
    elements.append(Spacer(1, 0.2 * inch))
    
    med_data = [['Medicine', 'Dosage', 'Frequency', 'Duration']]
    for med in prescription_data.get('medications', []):
        med_data.append([
            med.get('name', ''),
            med.get('dosage', ''),
            med.get('frequency', ''),
            f"{med.get('duration_days', 0)} days"
        ])
    
    med_table = Table(med_data, colWidths=[2*inch, 1.5*inch, 1.5*inch, 1*inch])
    med_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2563eb')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    elements.append(med_table)
    
    # Notes
    if prescription_data.get('notes'):
        elements.append(Spacer(1, 0.3 * inch))
        elements.append(Paragraph("<b>Additional Notes:</b>", styles['Heading3']))
        elements.append(Paragraph(prescription_data['notes'], styles['Normal']))
    
    # Doctor Info
    elements.append(Spacer(1, 0.5 * inch))
    doctor_info = f"""<br/><br/>
    <b>Prescribed by:</b><br/>
    Dr. {doctor_data.get('name', 'N/A')}<br/>
    {doctor_data.get('specialization', 'N/A')}<br/>
    License: {doctor_data.get('license_number', 'N/A')}
    """
    elements.append(Paragraph(doctor_info, styles['Normal']))
    
    doc.build(elements)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    
    return base64.b64encode(pdf_bytes).decode('utf-8')

# ==================== Routes ====================

@api_router.get("/")
async def root():
    return {"message": "MediPass API is running"}

# Authentication
@api_router.post("/auth/register")
async def register(user: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_dict = user.dict()
    user_dict["password"] = hash_password(user.password)
    user_dict["created_at"] = datetime.utcnow()
    
    # Generate QR code for patients
    if user.role == "patient":
        user_dict["qr_code"] = generate_qr_code_data(str(uuid.uuid4()))
    
    result = await db.users.insert_one(user_dict)
    user_dict["_id"] = str(result.inserted_id)
    
    token = create_access_token({"user_id": str(result.inserted_id), "email": user.email, "role": user.role})
    
    return {
        "message": "User registered successfully",
        "token": token,
        "user": serialize_doc(user_dict)
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"user_id": str(user["_id"]), "email": user["email"], "role": user["role"]})
    
    return {
        "message": "Login successful",
        "token": token,
        "user": serialize_doc(user)
    }

# Patient Routes
@api_router.get("/patient/profile/{user_id}")
async def get_patient_profile(user_id: str):
    try:
        user = await db.users.find_one({"_id": ObjectId(user_id)})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return serialize_doc(user)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@api_router.get("/patient/records/{patient_id}")
async def get_patient_records(patient_id: str):
    try:
        records = await db.medical_records.find({"patient_id": patient_id}).sort("date", -1).to_list(100)
        return serialize_docs(records)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@api_router.get("/patient/prescriptions/{patient_id}")
async def get_patient_prescriptions(patient_id: str):
    try:
        prescriptions = await db.prescriptions.find({"patient_id": patient_id}).sort("date", -1).to_list(100)
        return serialize_docs(prescriptions)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@api_router.get("/patient/medications/{patient_id}")
async def get_patient_medications(patient_id: str):
    try:
        # Get active medications
        medications = await db.medications.find({"patient_id": patient_id}).sort("start_date", -1).to_list(100)
        return serialize_docs(medications)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Doctor Routes
@api_router.get("/doctor/scan-patient/{qr_code}")
async def scan_patient(qr_code: str):
    """Get patient info by scanning QR code"""
    patient = await db.users.find_one({"qr_code": qr_code, "role": "patient"})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Get recent medical records
    records = await db.medical_records.find({"patient_id": str(patient["_id"])}).sort("date", -1).limit(5).to_list(5)
    
    # Get recent prescriptions
    prescriptions = await db.prescriptions.find({"patient_id": str(patient["_id"])}).sort("date", -1).limit(5).to_list(5)
    
    return {
        "patient": serialize_doc(patient),
        "recent_records": serialize_docs(records),
        "recent_prescriptions": serialize_docs(prescriptions)
    }

@api_router.post("/doctor/add-record")
async def add_medical_record(record: MedicalRecordCreate, doctor_id: str):
    """Doctor adds a medical record for patient"""
    record_dict = record.dict()
    record_dict["doctor_id"] = doctor_id
    record_dict["date"] = datetime.utcnow().isoformat()
    
    result = await db.medical_records.insert_one(record_dict)
    record_dict["_id"] = str(result.inserted_id)
    
    return {"message": "Medical record added successfully", "record": record_dict}

@api_router.post("/doctor/create-prescription")
async def create_prescription(prescription: PrescriptionCreate, doctor_id: str):
    """Doctor creates a prescription for patient"""
    try:
        # Get patient and doctor info
        patient = await db.users.find_one({"_id": ObjectId(prescription.patient_id)})
        doctor = await db.users.find_one({"_id": ObjectId(doctor_id)})
        
        if not patient or not doctor:
            raise HTTPException(status_code=404, detail="Patient or Doctor not found")
        
        prescription_dict = prescription.dict()
        prescription_dict["doctor_id"] = doctor_id
        prescription_dict["date"] = datetime.utcnow().isoformat()
        
        # Generate PDF
        pdf_base64 = generate_prescription_pdf(prescription_dict, serialize_doc(patient), serialize_doc(doctor))
        prescription_dict["pdf_base64"] = pdf_base64
        
        # Save prescription
        result = await db.prescriptions.insert_one(prescription_dict)
        prescription_dict["_id"] = str(result.inserted_id)
        
        # Create medication entries for reminders
        for med in prescription.medications:
            med_dict = med.dict()
            med_dict["prescription_id"] = str(result.inserted_id)
            med_dict["patient_id"] = prescription.patient_id
            med_dict["start_date"] = datetime.utcnow().isoformat()
            med_dict["end_date"] = (datetime.utcnow() + timedelta(days=med.duration_days)).isoformat()
            med_dict["taken_log"] = []  # Track when medication is taken
            
            await db.medications.insert_one(med_dict)
        
        return {"message": "Prescription created successfully", "prescription": serialize_doc(prescription_dict)}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@api_router.get("/prescription/pdf/{prescription_id}")
async def get_prescription_pdf(prescription_id: str):
    """Get prescription PDF"""
    try:
        prescription = await db.prescriptions.find_one({"_id": ObjectId(prescription_id)})
        if not prescription:
            raise HTTPException(status_code=404, detail="Prescription not found")
        
        return {"pdf_base64": prescription.get("pdf_base64", "")}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@api_router.post("/medication/mark-taken")
async def mark_medication_taken(data: MedicationTaken):
    """Mark medication as taken"""
    try:
        log_entry = {
            "date": data.date,
            "time": data.time,
            "taken": data.taken
        }
        
        result = await db.medications.update_one(
            {"_id": ObjectId(data.medication_id)},
            {"$push": {"taken_log": log_entry}}
        )
        
        return {"message": "Medication status updated"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()