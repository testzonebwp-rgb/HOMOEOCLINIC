# server.py
import sqlite3
from fastapi import FastAPI, HTTPException, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, EmailStr
from typing import List, Optional
import os

DB_PATH = "database.db"

app = FastAPI(
    title="Dr. Muhammad Ammar Chawala's Clinic API",
    description="Backend services for Homeopathy Clinic Management System",
    version="1.0.0"
)

# Enable CORS for local testing
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Helper function to get database connection
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
    finally:
        conn.close()

# --- Pydantic Schemas for validation ---
class PatientCreate(BaseModel):
    first_name: str
    last_name: str
    dob: Optional[str] = None
    gender: Optional[str] = None
    phone: str
    email: Optional[str] = None
    address: Optional[str] = None
    initial_history: Optional[str] = None

class PrescriptionItem(BaseModel):
    medicine_id: int
    dosage: Optional[str] = ""
    frequency: Optional[str] = ""
    duration: Optional[str] = ""

class VisitCreate(BaseModel):
    visit_date: str
    symptoms: str
    diagnosis: Optional[str] = ""
    notes: Optional[str] = ""
    prescriptions: List[PrescriptionItem] = []

class MedicineCreate(BaseModel):
    name: str
    potency: str
    category: Optional[str] = ""
    stock_level: Optional[int] = 0
    unit: Optional[str] = "bottles"
    description: Optional[str] = ""

class StockUpdate(BaseModel):
    stock_level: int

# --- API Routes ---

@app.get("/api/dashboard/stats")
def get_dashboard_stats():
    """Retrieve overall clinic metrics for the dashboard KPI cards."""
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        # 1. Total Patients
        cursor.execute("SELECT COUNT(*) FROM patients")
        total_patients = cursor.fetchone()[0]
        
        # 2. Total Visits
        cursor.execute("SELECT COUNT(*) FROM visits")
        total_visits = cursor.fetchone()[0]
        
        # 3. Total Medicines in Inventory
        cursor.execute("SELECT COUNT(*) FROM medicines")
        total_medicines = cursor.fetchone()[0]
        
        # 4. Low Stock Medicines (less than 15 bottles)
        cursor.execute("SELECT COUNT(*) FROM medicines WHERE stock_level < 15")
        low_stock_count = cursor.fetchone()[0]
        
        conn.close()
        
        return {
            "total_patients": total_patients,
            "total_visits": total_visits,
            "total_medicines": total_medicines,
            "low_stock_count": low_stock_count
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/patients")
def get_patients(q: Optional[str] = None):
    """Retrieve all registered patients, optionally filtering by name or phone."""
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        if q:
            search_query = f"%{q}%"
            cursor.execute("""
                SELECT * FROM patients 
                WHERE first_name LIKE ? OR last_name LIKE ? OR phone LIKE ?
                ORDER BY first_name ASC
            """, (search_query, search_query, search_query))
        else:
            cursor.execute("SELECT * FROM patients ORDER BY first_name ASC")
            
        patients = [dict(row) for row in cursor.fetchall()]
        conn.close()
        return patients
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/patients/{patient_id}")
def get_patient_details(patient_id: int):
    """Retrieve full demographic details and longitudinal visit timeline for a patient."""
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        # Get patient profile
        cursor.execute("SELECT * FROM patients WHERE id = ?", (patient_id,))
        patient_row = cursor.fetchone()
        if not patient_row:
            conn.close()
            raise HTTPException(status_code=404, detail="Patient not found")
        
        patient = dict(patient_row)
        
        # Get patient visits in descending chronological order (most recent first)
        cursor.execute("""
            SELECT * FROM visits 
            WHERE patient_id = ? 
            ORDER BY visit_date DESC, id DESC
        """, (patient_id,))
        visits = [dict(row) for row in cursor.fetchall()]
        
        # For each visit, fetch the associated prescriptions and medicine details
        for visit in visits:
            cursor.execute("""
                SELECT p.id as prescription_id, p.dosage, p.frequency, p.duration, 
                       m.id as medicine_id, m.name as medicine_name, m.potency as medicine_potency
                FROM prescriptions p
                JOIN medicines m ON p.medicine_id = m.id
                WHERE p.visit_id = ?
            """, (visit["id"],))
            visit["prescriptions"] = [dict(row) for row in cursor.fetchall()]
            
        patient["visits"] = visits
        conn.close()
        return patient
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/patients", status_code=201)
def create_patient(patient: PatientCreate):
    """Register a new patient in the database."""
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        cursor.execute("""
            INSERT INTO patients (first_name, last_name, dob, gender, phone, email, address, initial_history)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (patient.first_name, patient.last_name, patient.dob, patient.gender, patient.phone, patient.email, patient.address, patient.initial_history))
        
        new_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        return {"id": new_id, "message": "Patient registered successfully", "status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/patients/{patient_id}/visits", status_code=201)
def create_visit(patient_id: int, visit: VisitCreate):
    """Log a patient visit, save prescriptions, and deduct medicine stock level."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    try:
        # Check if patient exists
        cursor.execute("SELECT id FROM patients WHERE id = ?", (patient_id,))
        if not cursor.fetchone():
            conn.close()
            raise HTTPException(status_code=404, detail="Patient not found")
        
        # 1. Insert Visit record
        cursor.execute("""
            INSERT INTO visits (patient_id, visit_date, symptoms, diagnosis, notes)
            VALUES (?, ?, ?, ?, ?)
        """, (patient_id, visit.visit_date, visit.symptoms, visit.diagnosis, visit.notes))
        visit_id = cursor.lastrowid
        
        # 2. Insert Prescriptions & Deduct stock
        for rx in visit.prescriptions:
            # Verify medicine exists
            cursor.execute("SELECT name, stock_level FROM medicines WHERE id = ?", (rx.medicine_id,))
            med_row = cursor.fetchone()
            if not med_row:
                raise HTTPException(status_code=404, detail=f"Medicine ID {rx.medicine_id} not found")
            
            # Insert prescription
            cursor.execute("""
                INSERT INTO prescriptions (visit_id, medicine_id, dosage, frequency, duration)
                VALUES (?, ?, ?, ?, ?)
            """, (visit_id, rx.medicine_id, rx.dosage, rx.frequency, rx.duration))
            
            # Deduct stock level (never let it drop below 0)
            cursor.execute("""
                UPDATE medicines 
                SET stock_level = MAX(0, stock_level - 1) 
                WHERE id = ?
            """, (rx.medicine_id,))
            
        conn.commit()
        conn.close()
        return {"visit_id": visit_id, "message": "Visit logged successfully", "status": "success"}
    except HTTPException as he:
        conn.rollback()
        conn.close()
        raise he
    except Exception as e:
        conn.rollback()
        conn.close()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/medicines")
def get_medicines(q: Optional[str] = None):
    """Retrieve all medicines in inventory, optionally filtering by name."""
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        if q:
            search_query = f"%{q}%"
            cursor.execute("""
                SELECT * FROM medicines 
                WHERE name LIKE ? 
                ORDER BY name ASC, potency ASC
            """, (search_query,))
        else:
            cursor.execute("SELECT * FROM medicines ORDER BY name ASC, potency ASC")
            
        medicines = [dict(row) for row in cursor.fetchall()]
        conn.close()
        return medicines
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/medicines", status_code=201)
def create_medicine(medicine: MedicineCreate):
    """Create a new medicine in inventory."""
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        # Check if already exists to avoid unique constraint failure crash
        cursor.execute("SELECT id FROM medicines WHERE LOWER(name) = LOWER(?) AND LOWER(potency) = LOWER(?)", 
                       (medicine.name.strip(), medicine.potency.strip()))
        if cursor.fetchone():
            conn.close()
            raise HTTPException(status_code=400, detail="Medicine with this exact name and potency already exists.")

        cursor.execute("""
            INSERT INTO medicines (name, potency, category, stock_level, unit, description)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (medicine.name.strip(), medicine.potency.strip(), medicine.category, medicine.stock_level, medicine.unit, medicine.description))
        
        new_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        return {"id": new_id, "message": "Medicine added successfully", "status": "success"}
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/medicines/{medicine_id}/stock")
def update_stock(medicine_id: int, stock: StockUpdate):
    """Update stock level of an existing medicine."""
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        # Check if medicine exists
        cursor.execute("SELECT id FROM medicines WHERE id = ?", (medicine_id,))
        if not cursor.fetchone():
            conn.close()
            raise HTTPException(status_code=404, detail="Medicine not found")
            
        cursor.execute("""
            UPDATE medicines 
            SET stock_level = ? 
            WHERE id = ?
        """, (stock.stock_level, medicine_id))
        
        conn.commit()
        conn.close()
        return {"message": "Stock updated successfully", "status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# --- Static Files Serving ---
# Exposing root routes to serve static client pages without additional build scripts

@app.get("/")
def serve_index():
    return FileResponse("static/index.html")

@app.get("/style.css")
def serve_css():
    return FileResponse("static/style.css")

@app.get("/app.js")
def serve_js():
    return FileResponse("static/app.js")

@app.get("/favicon.ico")
def serve_favicon():
    # Return placeholder or simple response if favicon doesn't exist
    if os.path.exists("static/favicon.ico"):
        return FileResponse("static/favicon.ico")
    raise HTTPException(status_code=404)

if __name__ == "__main__":
    import uvicorn
    # Make the server start and bind on port 8000
    print("Starting Dr. Muhammad Ammar Chawala's Clinic Server at http://localhost:8000...")
    uvicorn.run("server:app", host="127.0.0.1", port=8000, reload=True)
