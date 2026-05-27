# data_initializer.py
import sqlite3
import os
import random
from datetime import datetime, timedelta

DB_PATH = "database.db"
SCHEMA_PATH = "schema.sql"

def run_initializer():
    print("Starting Dr. Muhammad Ammar Chawala's Database Initializer...")

    # Delete existing database to ensure a clean slate for high fidelity demonstration
    if os.path.exists(DB_PATH):
        try:
            os.remove(DB_PATH)
            print("Cleared existing database.db.")
        except Exception as e:
            print(f"Error removing existing database: {e}")

    # Read and execute schema
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON;")
    cursor = conn.cursor()

    with open(SCHEMA_PATH, "r") as f:
        schema_sql = f.read()
    
    cursor.executescript(schema_sql)
    conn.commit()
    print("Schema initialized successfully.")

    # 1. Seed Medicines
    medicines_data = [
        ("Arnica Montana", "30C", "Plant", 45, "bottles", "Muscle soreness, trauma, bruising, physical injury"),
        ("Arnica Montana", "200C", "Plant", 32, "bottles", "Acute trauma, severe bruising, shock after injury"),
        ("Arnica Montana", "1M", "Plant", 15, "bottles", "Deep psychological or physical shock, chronic injury effects"),
        ("Nux Vomica", "30C", "Plant", 50, "bottles", "Indigestion, irritability, hangover, stress from overwork"),
        ("Nux Vomica", "200C", "Plant", 40, "bottles", "Severe constipation, toxic headaches, extreme mental strain"),
        ("Lycopodium Clavatum", "30C", "Plant", 25, "bottles", "Bloating, gas, performance anxiety, deep anticipatory dread"),
        ("Lycopodium Clavatum", "200C", "Plant", 28, "bottles", "Chronic digestive disorders, liver sluggishness, low confidence"),
        ("Lycopodium Clavatum", "1M", "Plant", 12, "bottles", "Deep constitutional treatment for gastro-urinary issues"),
        ("Pulsatilla Pratensis", "30C", "Plant", 35, "bottles", "Weepy temperament, thirstlessness, dynamic respiratory catarrh"),
        ("Pulsatilla Pratensis", "200C", "Plant", 20, "bottles", "Hormonal imbalances, changing symptoms, emotional dependence"),
        ("Arsenicum Album", "30C", "Mineral", 42, "bottles", "Anxiety, restlessness, burning pains relieved by heat, food poisoning"),
        ("Arsenicum Album", "200C", "Mineral", 30, "bottles", "Asthma attacks at midnight, extreme anxiety about health"),
        ("Sulphur", "30C", "Mineral", 38, "bottles", "Hot skin rashes, eczema, morning diarrhea, burning soles of feet"),
        ("Sulphur", "200C", "Mineral", 25, "bottles", "Chronic dry skin eruptions, suppressed itch, intellectual egoism"),
        ("Gelsemium Sempervirens", "30C", "Plant", 30, "bottles", "Flu, heavy eyelids, stage fright, dullness, trembling"),
        ("Rhus Toxicodendron", "30C", "Plant", 40, "bottles", "Joint pain better by motion, rusty gate syndrome, rain exposure"),
        ("Rhus Toxicodendron", "200C", "Plant", 25, "bottles", "Severe arthritic stiffness, restless leg syndrome at night"),
        ("Bryonia Alba", "30C", "Plant", 35, "bottles", "Joint pain worse by any motion, dry cough, extreme thirst"),
        ("Bryonia Alba", "200C", "Plant", 18, "bottles", "Acute pleurisy, severe joint inflammation worse from movement"),
        ("Silicea (Silica)", "30C", "Mineral", 22, "bottles", "Slow healing, lack of grit, splinter expulsion, cold sensitive"),
        ("Silicea (Silica)", "200C", "Mineral", 15, "bottles", "Chronic sinus issues, weak nails and hair, low self-confidence"),
        ("Thuja Occidentalis", "30C", "Plant", 25, "bottles", "Warts, sycotic dyscrasia, vaccination side effects"),
        ("Thuja Occidentalis", "200C", "Plant", 20, "bottles", "Large cauliflower warts, deep chronic skin tags"),
        ("Aconitum Napellus", "30C", "Plant", 30, "bottles", "Sudden onset of fever, fear of death, cold wind exposure"),
        ("Belladonna", "30C", "Plant", 40, "bottles", "Throbbing headache, high fever, red face, dilated pupils"),
        ("Belladonna", "200C", "Plant", 25, "bottles", "Congestive cerebral symptoms, intense localized inflammations"),
        ("Calcarea Carbonica", "30C", "Animal", 28, "bottles", "Flabby constitution, cold sweaty head, easily fatigued, bone weakness"),
        ("Natrum Muriaticum", "30C", "Mineral", 35, "bottles", "Grief, silent weeping, migraine like hammer blows, salt craving"),
        ("Natrum Muriaticum", "200C", "Mineral", 20, "bottles", "Chronic severe grief, chronic dry skin, morning hemicrania"),
    ]

    cursor.executemany("""
        INSERT INTO medicines (name, potency, category, stock_level, unit, description)
        VALUES (?, ?, ?, ?, ?, ?);
    """, medicines_data)
    
    conn.commit()
    print(f"Seeded {len(medicines_data)} high-fidelity medicines.")

    # Fetch medicines map for prescription linkages
    cursor.execute("SELECT name, potency, id FROM medicines")
    med_map = {(row[0], row[1]): row[2] for row in cursor.fetchall()}

    # 2. Seed Patients
    patients_data = [
        {
            "first_name": "Zubair",
            "last_name": "Ahmed",
            "dob": "1984-06-15",
            "gender": "Male",
            "phone": "+92 321 4567890",
            "email": "zubair.ahmed@example.com",
            "address": "Defence Phase 5, Karachi",
            "initial_history": "Chronic Migraine since 5 years. Triggered by sun exposure and mental stress. Strong craving for salt. Reserved temperament, keeps grief to himself. Dislikes sympathy."
        },
        {
            "first_name": "Ayesha",
            "last_name": "Khan",
            "dob": "1992-11-22",
            "gender": "Female",
            "phone": "+92 300 1234567",
            "email": "ayesha.khan@example.com",
            "address": "Gulshan-e-Iqbal Block 3, Karachi",
            "initial_history": "Severe dry eczema on elbows and behind ears. Intolerant of warmth, itching aggravated at night by bed warmth. Constipation with hard, knotty stools. Highly intellectual, slightly untidy."
        },
        {
            "first_name": "Muhammad",
            "last_name": "Bilal",
            "dob": "1975-03-08",
            "gender": "Male",
            "phone": "+92 333 9876543",
            "email": "bilal.m@example.com",
            "address": "Clifton Block 5, Karachi",
            "initial_history": "Osteoarthritis in knee joints. Severe stiffness, worse when starting to move ('rusty gate'), but gradually improves with continued motion. Aggravated during humid rainy weather. Warm applications relieve pain."
        },
        {
            "first_name": "Sara",
            "last_name": "Malik",
            "dob": "2000-09-12",
            "gender": "Female",
            "phone": "+92 312 8887766",
            "email": "sara.malik@example.com",
            "address": "Johar Town, Lahore",
            "initial_history": "Chronic anxiety and sleep disturbance. Restlessness, wakes up between 12 AM and 2 AM. Fear of disease and death. Fastidious, extremely tidy, desires hot drinks. Burning sensation in chest."
        }
    ]

    patient_ids = []
    for pat in patients_data:
        cursor.execute("""
            INSERT INTO patients (first_name, last_name, dob, gender, phone, email, address, initial_history)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?);
        """, (pat["first_name"], pat["last_name"], pat["dob"], pat["gender"], pat["phone"], pat["email"], pat["address"], pat["initial_history"]))
        patient_ids.append(cursor.lastrowid)
    
    conn.commit()
    print(f"Seeded {len(patients_data)} patients.")

    # 3. Seed Longitudinal Visit Records spanning > 1 year (from May 2025 back to May 2026)
    # Let's write customized timeline records for each seeded patient

    # --- PATIENT 1: Zubair Ahmed (Chronic Migraines - treated with Natrum Mur and Belladonna) ---
    p1_id = patient_ids[0]
    p1_visits = [
        {
            "date": "2025-05-10",
            "symptoms": "Severe blinding headache starting in the morning, peak sun hours make it unbearable. Feels like hammer blows inside the skull. Extremely dry mouth with mapping tongue. Closed off emotionally, refuses to talk about work stress.",
            "diagnosis": "Constitutional Natrum Muriaticum state with chronic hemicrania",
            "notes": "Prescribed Natrum Mur 200C to act on the deep emotional grief and salt-water regulation. Advised avoidance of direct noon sun and tea reduction.",
            "rx": [("Natrum Muriaticum", "200C", "4 pills", "Once a week (Sunday morning)", "1 month")]
        },
        {
            "date": "2025-07-12",
            "symptoms": "Migraine frequency reduced from 3 times a week to once in two weeks. Sun tolerance is slightly better. Current acute headache today: throbbing, hot red face, cold feet, eyes sensitive to light, rapid onset.",
            "diagnosis": "Acute congestive headache overlay",
            "notes": "The chronic condition is responding well to Natrum Mur. For today's acute congestive attack, Belladonna is indicated due to sudden onset, throbbing, and hot face.",
            "rx": [
                ("Belladonna", "30C", "4 pills", "Three times a day during acute pain", "3 days"),
                ("Natrum Muriaticum", "200C", "4 pills", "Once a week (Sunday morning)", "1 month")
            ]
        },
        {
            "date": "2025-10-15",
            "symptoms": "Significant overall improvement. No major migraine attacks in 2 months. Minor tension headaches when working late on computer screens. Temperament is noticeably more relaxed, sleeping better.",
            "diagnosis": "Migraine in partial remission, recovering constitutional state",
            "notes": "Patient is opening up more. Standard response is positive. Continuing Natrum Mur but at a higher dilution less frequently to allow deep action.",
            "rx": [("Natrum Muriaticum", "1M", "4 pills", "Single dose now, wait and watch", "1 month")]
        },
        {
            "date": "2026-02-05",
            "symptoms": "Very stable winter period. Experienced only one mild headache after eating very salty food. Complaining of dry chapped lips and mild dry cough from cold winter wind exposure.",
            "diagnosis": "Bryonia overlay in a Nat-Mur constitutional patient",
            "notes": "Dryness of mucous membranes is a recurring theme. The dry cough worse from motion indicates Bryonia for the acute phase.",
            "rx": [("Bryonia Alba", "30C", "4 pills", "Three times a day", "5 days")]
        },
        {
            "date": "2026-05-20",
            "symptoms": "One-year review visit. Has not had a single blinding migraine since October 2025. Sun sensitivity has completely normalized. Has excellent energy levels, normal salt intake, and improved emotional resilience.",
            "diagnosis": "Migraine fully resolved, excellent constitutional balance",
            "notes": "An exceptional outcome over a 1-year longitudinal treatment course. No active prescription required. Advised to report back only if symptoms reappear.",
            "rx": []
        }
    ]

    # --- PATIENT 2: Ayesha Khan (Eczema - treated with Sulphur and Silicea) ---
    p2_id = patient_ids[1]
    p2_visits = [
        {
            "date": "2025-05-02",
            "symptoms": "Dry, red, scaling eczema behind both ears and on the flexures of elbows. Intense itching, scratches until it bleeds. Aggravated heavily by the warmth of the bed and washing with water. Extremely dry, coarse hair.",
            "diagnosis": "Dry Psoriasis / Eczema - Sulphur constitution",
            "notes": "Classical Sulphur skin manifestations. Must use a mild potency initially to avoid severe primary homeopathic aggravation of the skin.",
            "rx": [("Sulphur", "30C", "4 pills", "Every alternate morning", "15 days")]
        },
        {
            "date": "2025-06-15",
            "symptoms": "Slight initial skin aggravation for 5 days, followed by significant healing of the lesions behind the ears. Elbow patches are still red and scaling. Constipation persists with hard, dry stools.",
            "diagnosis": "Eczema in progress, digestive sluggishness",
            "notes": "Positive response. Sulphur is acting well. Bowel habits need to improve. Prescribing Nux Vomica at night to assist with digestion and liver sluggishness.",
            "rx": [
                ("Sulphur", "30C", "4 pills", "Twice a week (Wednesday, Sunday)", "1 month"),
                ("Nux Vomica", "30C", "4 pills", "Every night before sleep", "1 month")
            ]
        },
        {
            "date": "2025-09-20",
            "symptoms": "Elbows are 70% clear. Behind the ears is fully healed. Bowels are completely regular now. However, skin has become paper-thin and dry, slow to heal when scratched. Complains of weak, split finger nails.",
            "diagnosis": "Malnutrition of tissues, secondary Silicea state",
            "notes": "Sulphur has cleared the hot active psoric eruptions. The weak nails, thin skin, and slow healing now indicate Silicea to restore structural integrity.",
            "rx": [("Silicea (Silica)", "30C", "4 pills", "Twice a day", "1 month")]
        },
        {
            "date": "2026-01-10",
            "symptoms": "Nails are stronger, dry skin has vanished. The skin looks smooth and healthy. Experiencing mild winter rash on legs, which is slightly itchy but not scaling. No heat aggravation.",
            "diagnosis": "Mild dry pruritus",
            "notes": "Excellent skin restoration. Silicea has completed its action beautifully. Maintaining skin hydration.",
            "rx": [("Silicea (Silica)", "200C", "4 pills", "Once a week", "1 month")]
        },
        {
            "date": "2026-05-25",
            "symptoms": "Eczema is completely resolved. No dry scaling patches anywhere. Skin looks fully hydrated, soft, and healthy. Bowel movements are perfectly normal. Nails are strong and without ridges.",
            "diagnosis": "Eczema completely cured over 1 year of sequential therapy",
            "notes": "Complete cure. Constitutional balance achieved. General health is excellent.",
            "rx": []
        }
    ]

    # --- PATIENT 3: Muhammad Bilal (Osteoarthritis - treated with Rhus Tox and Bryonia) ---
    p3_id = patient_ids[2]
    p3_visits = [
        {
            "date": "2025-05-18",
            "symptoms": "Severe pain and stiffness in both knees, right worse than left. Pain is extreme on first attempting to stand up, but decreases as he walks around. Damp, rainy days make it much worse. Heat applications provide great comfort.",
            "diagnosis": "Chronic bilateral knee osteoarthritis - Rhus Tox state",
            "notes": "The 'rusty-gate' modality is a textbook indication for Rhus Toxicodendron. Wet weather aggravation further confirms this selection.",
            "rx": [("Rhus Toxicodendron", "30C", "4 pills", "Three times a day", "15 days")]
        },
        {
            "date": "2025-08-20",
            "symptoms": "Knee pain is 50% better in dry weather. Morning stiffness is reduced. However, today he complains of an acute sharp, stitching pain in the right knee. He cannot move it at all; the slightest motion causes sharp agony. Warmth does not help today. Feels extremely thirsty for large quantities of cold water.",
            "diagnosis": "Acute inflammatory arthritis flare-up (Bryonia state)",
            "notes": "The modality has reversed. Pain is now worse by *any* motion, indicating Bryonia. This is a common acute phase shift in rheumatic patients.",
            "rx": [("Bryonia Alba", "30C", "4 pills", "Three times a day", "7 days")]
        },
        {
            "date": "2025-11-22",
            "symptoms": "Bryonia cleared the acute stitching flare-up in 4 days. Returned to his chronic mild stiffness. The damp winter cold is setting in, causing a dull ache in joints, but the 'worse from movement' is gone; it is again 'better by movement'.",
            "diagnosis": "Chronic osteoarthritis - resuming Rhus Tox constitutional therapy",
            "notes": "Returning to Rhus Tox but at a higher potency (200C) to provide deeper, longer-lasting coverage through the damp winter months.",
            "rx": [("Rhus Toxicodendron", "200C", "4 pills", "Twice a week (Monday, Thursday)", "2 months")]
        },
        {
            "date": "2026-05-24",
            "symptoms": "Has passed the entire winter with minimal joint pain. Mobility is excellent. He can climb stairs with ease. No longer experiences severe morning stiffness. Rainy weather only causes minor, negligible discomfort.",
            "diagnosis": "Osteoarthritis highly stabilized, high mobility index",
            "notes": "1-year longitudinal monitoring shows exceptional disease stabilization and functional recovery. Continuing maintenance dose.",
            "rx": [("Rhus Toxicodendron", "200C", "4 pills", "Once a week (Saturday)", "1 month")]
        }
    ]

    # --- PATIENT 4: Sara Malik (Anxiety & Insomnia - treated with Arsenicum Album) ---
    p4_id = patient_ids[3]
    p4_visits = [
        {
            "date": "2025-05-15",
            "symptoms": "Severe anxiety, panic attacks mostly at night between 12 AM and 2 AM. Extreme restlessness; cannot stay in one place, paces around the house. Fear of losing control or dying of a heart issue. Obsessive about neatness. Burning chest pains.",
            "diagnosis": "Generalized Anxiety Disorder - Arsenicum Album constitution",
            "notes": "Classic Arsenicum album profile with midnight aggravation, extreme restlessness, fastidiousness, and burning pains. Advised reduction of caffeine and structured sleep routine.",
            "rx": [("Arsenicum Album", "30C", "4 pills", "Twice a day (Morning, Night)", "15 days")]
        },
        {
            "date": "2025-07-20",
            "symptoms": "Panic attacks have ceased completely. General anxiety is much lower. Sleeping better, but still wakes up around 1 AM feeling slightly uneasy. Refused to sleep without a light. Burning chest pain is gone.",
            "diagnosis": "Recovering anxiety state",
            "notes": "Highly favorable response. Arsenicum is clearing the deep-seated nervous irritation. Continuing therapy.",
            "rx": [("Arsenicum Album", "30C", "4 pills", "Once a day (Night)", "1 month")]
        },
        {
            "date": "2025-11-05",
            "symptoms": "Anxiety is completely gone. She feels calm, relaxed, and sleeps 7 hours soundly. However, she has recently developed intense work-related mental fatigue, stage fright before presentations, and a feeling of muscle trembling.",
            "diagnosis": "Acute nervous exhaustion, stage fright (Gelsemium)",
            "notes": "Anxiety is cured. The current presentation is acute anticipatory stage fright and exhaustion. Gelsemium is the prime remedy for this trembling, heavy-eyed state.",
            "rx": [("Gelsemium Sempervirens", "30C", "4 pills", "Twice a day on active workdays", "10 days")]
        },
        {
            "date": "2026-05-15",
            "symptoms": "One-year review. Sleep is perfect, no panic attacks for 10 months. Stage fright was successfully managed with Gelsemium. Feels mentally strong and stable. Keeps her house tidy, but it is no longer an obsessive compulsion.",
            "diagnosis": "Anxiety and sleep disorders fully resolved constitutional health restored",
            "notes": "A highly successful 1-year longitudinal course. The patient has transitioned from highly distressed to fully functional and calm. Discharging from regular care.",
            "rx": []
        }
    ]

    # Execute visits and prescriptions seeding
    for p_id, visits_list in [(p1_id, p1_visits), (p2_id, p2_visits), (p3_id, p3_visits), (p4_id, p4_visits)]:
        for v in visits_list:
            cursor.execute("""
                INSERT INTO visits (patient_id, visit_date, symptoms, diagnosis, notes)
                VALUES (?, ?, ?, ?, ?);
            """, (p_id, v["date"], v["symptoms"], v["diagnosis"], v["notes"]))
            v_id = cursor.lastrowid

            for rx_item in v["rx"]:
                med_name, med_potency, dosage, freq, dur = rx_item
                med_id = med_map.get((med_name, med_potency))
                if med_id:
                    cursor.execute("""
                        INSERT INTO prescriptions (visit_id, medicine_id, dosage, frequency, duration)
                        VALUES (?, ?, ?, ?, ?);
                    """, (v_id, med_id, dosage, freq, dur))
                    
                    # Deduct stock level as a simulation of dispensing
                    cursor.execute("""
                        UPDATE medicines
                        SET stock_level = MAX(0, stock_level - 1)
                        WHERE id = ?;
                    """, (med_id,))

    conn.commit()
    conn.close()
    print("Dr. Muhammad Ammar Chawala's Clinic Database Seeded Successfully with 1 year of longitudinal patient visits!")

if __name__ == "__main__":
    run_initializer()
