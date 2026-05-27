-- Dr. Muhammad Ammar Chawala Homeopathy Clinic Management System
-- Relational Database Schema

-- Enable foreign key support in SQLite (must be executed per connection)
PRAGMA foreign_keys = ON;

-- 1. Patients Table
CREATE TABLE IF NOT EXISTS patients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    dob TEXT, -- Format: YYYY-MM-DD
    gender TEXT, -- Male, Female, Other
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT,
    initial_history TEXT, -- Initial medical complaints, family history, temperament
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Medicines Inventory Table
CREATE TABLE IF NOT EXISTS medicines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL, -- e.g., Arnica Montana, Nux Vomica, Lycopodium
    potency TEXT NOT NULL, -- e.g., 30C, 200C, 1M, Q (Mother Tincture)
    category TEXT, -- e.g., Plant, Mineral, Animal, Nosode
    stock_level INTEGER DEFAULT 0, -- Current count of bottles/units
    unit TEXT DEFAULT 'bottles', -- bottles, ml, g
    description TEXT, -- General therapeutic indication
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(name, potency) -- Ensure exact name + potency combination is unique
);

-- 3. Patient Visits Table (Longitudinal visit logging)
CREATE TABLE IF NOT EXISTS visits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id INTEGER NOT NULL,
    visit_date TEXT NOT NULL, -- Format: YYYY-MM-DD
    symptoms TEXT NOT NULL, -- Current presenting symptoms & modalities (aggravation/amelioration)
    diagnosis TEXT, -- Homeopathic or clinical diagnosis
    notes TEXT, -- Doctor's general observations, progress notes, and prognosis
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- 4. Prescriptions Table (Links visits with prescribed medicines)
CREATE TABLE IF NOT EXISTS prescriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    visit_id INTEGER NOT NULL,
    medicine_id INTEGER NOT NULL,
    dosage TEXT, -- e.g., 4 pills, 5 drops, 1 dose
    frequency TEXT, -- e.g., Three times a day, Every morning, Single dose
    duration TEXT, -- e.g., 7 days, 15 days, 1 month
    FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE,
    FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE RESTRICT
);

-- Indexes for highly responsive search retrieval
CREATE INDEX IF NOT EXISTS idx_patients_name ON patients(first_name, last_name);
CREATE INDEX IF NOT EXISTS idx_patients_phone ON patients(phone);
CREATE INDEX IF NOT EXISTS idx_visits_patient_id ON visits(patient_id);
CREATE INDEX IF NOT EXISTS idx_visits_date ON visits(visit_date);
CREATE INDEX IF NOT EXISTS idx_medicines_name ON medicines(name);
CREATE INDEX IF NOT EXISTS idx_prescriptions_visit_id ON prescriptions(visit_id);
