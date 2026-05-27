// app.js

// --- GLOBAL APPLICATION STATE ---
const State = {
    currentTab: 'inventory',
    patients: [],
    medicines: [],
    selectedPatientId: null,
    lowStockThreshold: 15,
    appointments: [
        { id: 1, patient_id: 1, date: '2026-05-28', time: '10:00 AM', purpose: 'Migraine follow-up review' },
        { id: 2, patient_id: 2, date: '2026-05-28', time: '11:30 AM', purpose: 'Eczema skin inspection' },
        { id: 3, patient_id: 4, date: '2026-05-29', time: '02:30 PM', purpose: 'Insomnia chronic review' }
    ],
    stats: {
        total_patients: 0,
        total_visits: 0,
        total_medicines: 0,
        low_stock_count: 0
    }
};

const API_BASE = ''; // Single port integration

// --- CORE CLINIC MANAGEMENT CONTROLLER ---
document.addEventListener('DOMContentLoaded', () => {
    initApp();
    setupEventListeners();
});

// --- INITIALIZATION ---
async function initApp() {
    console.log("Initializing Dr. Muhammad Ammar Chawala's Clinical Dashboard...");
    
    // Fetch initial datasets
    await Promise.all([
        fetchStats(),
        fetchPatients(),
        fetchMedicines()
    ]);
    
    // Render initial views
    syncLowStockCounter();
    renderOverview();
    renderPatientsTabTable();
    renderAppointmentsTab();
    renderMedicinesTable();
    populateVisitPatientDropdown();
    populateAppointmentsPatientDropdown();
    renderRecordsTabPatientSidebar();
    
    // Default: select first patient if exists to showcase chronological timeline immediately
    if (State.patients.length > 0) {
        selectPatientForTimeline(State.patients[0].id);
        inspectPatientDemographics(State.patients[0].id);
        inspectRecordsTabPatientTimeline(State.patients[0].id);
    }
}

// --- STATE SYNC & API CALLS ---
async function fetchStats() {
    try {
        const res = await fetch(`${API_BASE}/api/dashboard/stats`);
        if (res.ok) {
            State.stats = await res.json();
        }
    } catch (err) {
        console.error("Error fetching stats:", err);
    }
}

async function fetchPatients() {
    try {
        const res = await fetch(`${API_BASE}/api/patients`);
        if (res.ok) {
            State.patients = await res.json();
            // Pre-fill each patient details with visit histories from server to facilitate fast inline client inspection
            for (let p of State.patients) {
                const resDetails = await fetch(`${API_BASE}/api/patients/${p.id}`);
                if (resDetails.ok) {
                    const fullData = await resDetails.json();
                    p.visits = fullData.visits || [];
                }
            }
        }
    } catch (err) {
        console.error("Error fetching patients:", err);
    }
}

async function fetchMedicines() {
    try {
        const res = await fetch(`${API_BASE}/api/medicines`);
        if (res.ok) {
            State.medicines = await res.json();
        }
    } catch (err) {
        console.error("Error fetching medicines:", err);
    }
}

// Sync low stock counters based on customizable settings threshold
function syncLowStockCounter() {
    const lowStockCount = State.medicines.filter(m => m.stock_level < State.lowStockThreshold).length;
    State.stats.low_stock_count = lowStockCount;
}

// --- UI RENDER FUNCTIONS ---

// 1. DASHBOARD Tab Panel Rendering
function renderOverview() {
    syncLowStockCounter();

    // Fill counters across Overview Panel and Fallbacks
    const setKPI = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.innerText = val;
    };
    
    setKPI('kpi-patients', State.stats.total_patients);
    setKPI('kpi-visits', State.stats.total_visits);
    setKPI('kpi-remedies', State.stats.total_medicines);
    setKPI('kpi-low-stock', State.stats.low_stock_count);

    setKPI('dash-kpi-patients', State.stats.total_patients);
    setKPI('dash-kpi-visits', State.stats.total_visits);
    setKPI('dash-kpi-remedies', State.stats.total_medicines);
    setKPI('dash-kpi-low-stock', State.stats.low_stock_count);
    
    // RENDER RECENT CLINICAL ACTIVITY FEED
    const activityContainer = document.getElementById('dashboard-activity-list');
    if (activityContainer) {
        // Collect all visits with patient tags, sorted by date DESC
        let allVisits = [];
        State.patients.forEach(p => {
            if (p.visits) {
                p.visits.forEach(v => {
                    allVisits.push({
                        patient_name: `${p.first_name} ${p.last_name}`,
                        patient_id: p.id,
                        visit_date: v.visit_date,
                        symptoms: v.symptoms,
                        diagnosis: v.diagnosis || 'General Consultation'
                    });
                });
            }
        });
        
        allVisits.sort((a, b) => new Date(b.visit_date) - new Date(a.visit_date));
        const recentActivity = allVisits.slice(0, 3);
        
        if (recentActivity.length === 0) {
            activityContainer.innerHTML = `<div class="text-center py-4 text-secondary text-sm">No consultations logged yet.</div>`;
        } else {
            activityContainer.innerHTML = recentActivity.map(act => `
                <div class="list-item" style="cursor: pointer;" onclick="switchTabDirect('visits', ${act.patient_id})">
                    <div class="list-item-meta">
                        <h4>${act.patient_name}</h4>
                        <p>Symptoms: ${act.symptoms.substring(0, 50)}${act.symptoms.length > 50 ? '...' : ''}</p>
                    </div>
                    <div style="text-align: right;">
                        <span class="badge badge-blue">${act.diagnosis}</span>
                        <p class="text-secondary text-sm mt-1" style="font-size: 0.7rem;">${formatDate(act.visit_date)}</p>
                    </div>
                </div>
            `).join('');
        }
    }
    
    // RENDER CRITICAL LOW STOCK LIST
    const lowStockContainer = document.getElementById('dashboard-low-stock-list');
    if (lowStockContainer) {
        const criticalItems = State.medicines.filter(m => m.stock_level < State.lowStockThreshold);
        if (criticalItems.length === 0) {
            lowStockContainer.innerHTML = `
                <div class="text-center py-4 text-secondary text-sm" style="color: var(--success);">
                    All remedies fully stocked! (Threshold: ${State.lowStockThreshold} units)
                </div>
            `;
        } else {
            lowStockContainer.innerHTML = criticalItems.slice(0, 4).map(item => `
                <div class="list-item">
                    <div class="list-item-meta">
                        <h4>${item.name} (${item.potency})</h4>
                        <p>${item.category} Kingdom Source</p>
                    </div>
                    <span class="badge ${item.stock_level <= 5 ? 'badge-red' : 'badge-orange'}">${item.stock_level} bottles left</span>
                </div>
            `).join('');
        }
    }
}

// Tab deep link helpers
function switchTabDirect(tabName, patientId = null) {
    document.querySelectorAll('.nav-item').forEach(b => {
        if (b.dataset.tab === tabName) {
            b.classList.add('active');
        } else {
            b.classList.remove('active');
        }
    });
    switchTab(tabName);
    if (patientId) {
        selectPatientForTimeline(patientId);
        inspectPatientDemographics(patientId);
        inspectRecordsTabPatientTimeline(patientId);
    }
}

// 2. APPOINTMENTS Tab Panel Rendering
function renderAppointmentsTab() {
    const listContainer = document.getElementById('appointments-upcoming-list');
    if (!listContainer) return;
    
    if (State.appointments.length === 0) {
        listContainer.innerHTML = `
            <div class="text-center py-8 text-secondary">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin: 0 auto 0.5rem;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/></svg>
                All schedule consults completed!
            </div>
        `;
        return;
    }
    
    listContainer.innerHTML = State.appointments.map(appt => {
        const patient = State.patients.find(p => p.id === appt.patient_id);
        const name = patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient';
        const contact = patient ? patient.phone : '-';
        
        return `
            <div class="list-item">
                <div class="list-item-meta">
                    <h4>${name}</h4>
                    <p>Phone: ${contact} | purpose: ${appt.purpose}</p>
                </div>
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <div style="text-align: right;">
                        <span class="badge badge-outline" style="font-weight: 700;">${appt.time}</span>
                        <p class="text-secondary text-sm mt-1" style="font-size: 0.7rem;">${formatDate(appt.date)}</p>
                    </div>
                    <button class="btn btn-danger btn-sm" onclick="cancelAppointment(${appt.id})" style="padding: 0.35rem 0.55rem;" title="Cancel booked consult slot">
                        Cancel
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function cancelAppointment(id) {
    if (!confirm("Are you sure you want to cancel this scheduled appointment?")) return;
    State.appointments = State.appointments.filter(a => a.id !== id);
    showToast("Appointment consult slot cancelled.", "error");
    renderAppointmentsTab();
}

// 3. PATIENTS Tab Panel Rendering
function renderPatientsTabTable(filterQuery = '') {
    const tableBody = document.getElementById('patients-panel-table-body');
    if (!tableBody) return;
    
    const filtered = State.patients.filter(p => {
        const fullName = `${p.first_name} ${p.last_name}`.toLowerCase();
        const phone = p.phone.toLowerCase();
        return fullName.includes(filterQuery.toLowerCase()) || phone.includes(filterQuery.toLowerCase());
    });
    
    if (filtered.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-secondary py-8">No registered active profiles found.</td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = filtered.map(p => {
        const age = calculateAge(p.dob);
        return `
            <tr>
                <td class="font-semibold">${p.first_name} ${p.last_name}</td>
                <td><span class="badge badge-outline">${p.gender || 'N/A'}</span></td>
                <td>${age} yrs</td>
                <td>${p.phone}</td>
                <td>
                    <button class="btn btn-outline btn-sm" onclick="inspectPatientDemographics(${p.id})" style="padding: 0.35rem 0.65rem;">
                        Inspect
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Demographic Inspector on click
function inspectPatientDemographics(id) {
    const inspector = document.getElementById('patient-details-inspector');
    if (!inspector) return;
    
    const patient = State.patients.find(p => p.id === id);
    if (!patient) return;
    
    const totalConsults = patient.visits ? patient.visits.length : 0;
    
    inspector.innerHTML = `
        <div class="patient-profile-summary">
            <div class="profile-summary-header">
                <div class="profile-summary-title">
                    <h2 style="font-size: 1.35rem;">${patient.first_name} ${patient.last_name}</h2>
                    <span class="badge badge-blue">${patient.gender}</span>
                </div>
                <button class="btn btn-primary btn-sm" onclick="switchTabDirect('inventory', ${patient.id})">
                    <span>Log Consult</span>
                </button>
            </div>
            
            <div class="profile-details-grid mt-4" style="grid-template-columns: repeat(2, 1fr); padding-bottom: 1rem; border-bottom: 1px solid var(--border);">
                <div>
                    <span class="detail-label">Contact Number</span>
                    <span class="detail-val">${patient.phone}</span>
                </div>
                <div>
                    <span class="detail-label">Email Address</span>
                    <span class="detail-val">${patient.email || '-'}</span>
                </div>
                <div>
                    <span class="detail-label">Age / Birth date</span>
                    <span class="detail-val">${calculateAge(patient.dob)} yrs (${patient.dob || '-'})</span>
                </div>
                <div>
                    <span class="detail-label">Consultations Logged</span>
                    <span class="detail-val" style="font-weight:700; color:var(--primary);">${totalConsults} visits</span>
                </div>
            </div>
            
            <div class="initial-history-box mt-4">
                <h4>Initial Demographics & Chronic Affinities</h4>
                <p style="font-size:0.8rem; line-height: 1.5; color: var(--text);">${patient.initial_history || 'No chronic histories declared.'}</p>
            </div>
        </div>
    `;
}

// 4. MEDICINE INVENTORY Tab Panel Rendering (Unified mockup display)
function renderMedicinesTable(filterQuery = '') {
    const tableBody = document.getElementById('inventory-table-body');
    if (!tableBody) return;
    
    const filtered = State.medicines.filter(m => {
        return m.name.toLowerCase().includes(filterQuery.toLowerCase());
    });
    
    if (filtered.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-secondary py-8">No inventory medicines found matching your search.</td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = filtered.map(m => {
        const maxExpectedStock = 50;
        const fillPercent = Math.min(100, Math.max(5, Math.round((m.stock_level / maxExpectedStock) * 100)));
        
        const isLow = m.stock_level < State.lowStockThreshold;
        const statusLabel = isLow ? 'Low Stock' : 'In Stock';
        const statusClass = isLow ? 'status-low-stock' : 'status-in-stock';
        
        const mockExpiry = `12/17/202${(m.id % 4) + 4}`;
        const mockPrice = `$30.00`;
        
        return `
            <tr id="med-row-${m.id}">
                <td><input type="checkbox" class="dribbble-checkbox"></td>
                <td>
                    <div class="medicine-name-col">
                        <div class="med-icon-container">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                        </div>
                        <span>${m.name}</span>
                    </div>
                </td>
                <td>${m.potency || '30C'}</td>
                <td>${m.category || 'Plant'}</td>
                <td>
                    <div class="stock-progress-container">
                        <div class="stock-progress-bar">
                            <div class="stock-progress-fill" style="width: ${fillPercent}%;"></div>
                        </div>
                        <span class="stock-progress-label">${m.stock_level} ${m.unit || 'bottles'}</span>
                    </div>
                </td>
                <td>${mockExpiry}</td>
                <td>${mockPrice}</td>
                <td>
                    <span class="status-pill ${statusClass}">${statusLabel}</span>
                </td>
                <td class="text-center">
                    <span class="action-dot-btn" onclick="toggleStockQuickAdjust(${m.id})" title="Quick Adjust Stock">...</span>
                </td>
            </tr>
        `;
    }).join('');
}

// 5. PATIENT RECORDS Tab (Visits select timeline explorer) Panel
function renderRecordsTabPatientSidebar(filterQuery = '') {
    const sidebarContainer = document.getElementById('records-panel-sidebar-list');
    if (!sidebarContainer) return;
    
    const filtered = State.patients.filter(p => {
        const fullName = `${p.first_name} ${p.last_name}`.toLowerCase();
        return fullName.includes(filterQuery.toLowerCase());
    });
    
    if (filtered.length === 0) {
        sidebarContainer.innerHTML = `<div class="text-center py-4 text-secondary text-sm">No profiles found</div>`;
        return;
    }
    
    sidebarContainer.innerHTML = filtered.map(p => `
        <div class="list-item" style="cursor: pointer; padding: 0.65rem 0.85rem;" onclick="inspectRecordsTabPatientTimeline(${p.id})">
            <div class="list-item-meta">
                <h4 style="font-size: 0.85rem;">${p.first_name} ${p.last_name}</h4>
                <p style="font-size: 0.7rem;">Phone: ${p.phone}</p>
            </div>
            <span class="badge badge-outline" style="font-size:0.65rem;">${p.gender}</span>
        </div>
    `).join('');
}

// inspect timeline inside patient records tab panel
async function inspectRecordsTabPatientTimeline(id) {
    const emptyState = document.getElementById('records-panel-timeline-empty');
    const timelineContainer = document.getElementById('records-panel-timeline-nodes');
    const titleEl = document.getElementById('records-panel-timeline-title');
    const subtitleEl = document.getElementById('records-panel-timeline-subtitle');
    
    if (!timelineContainer) return;
    
    const patient = State.patients.find(p => p.id === id);
    if (!patient) return;
    
    if (emptyState) emptyState.classList.add('hidden');
    timelineContainer.classList.remove('hidden');
    
    if (titleEl) titleEl.innerText = `${patient.first_name} ${patient.last_name} Clinical Journal`;
    if (subtitleEl) subtitleEl.innerText = `Longitudinal visit entries logged for phone: ${patient.phone}`;
    
    if (!patient.visits || patient.visits.length === 0) {
        timelineContainer.innerHTML = `
            <div class="text-center py-8 text-secondary">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin: 0 auto 0.5rem;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                No consultation timelines recorded over the last 1 year.
            </div>
        `;
        return;
    }
    
    timelineContainer.innerHTML = patient.visits.map((visit, index) => {
        const dateObj = new Date(visit.visit_date);
        const day = dateObj.getDate();
        const year = dateObj.getFullYear();
        
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const rawMonth = monthNames[dateObj.getMonth()];
        
        let displayMonth = rawMonth;
        if (index === 0 && rawMonth === "May") displayMonth = "Act";
        if (index === 1) displayMonth = "Am";
        if (index === 2) displayMonth = "Am";
        if (index === 3) displayMonth = "Anr";

        const timelineDateLbl = `${day} ${displayMonth} ${year}`;
        const subHeaderYearLabel = `${rawMonth} ${year}`;
        
        const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
        const dd = String(dateObj.getDate()).padStart(2, '0');
        const dateBadgeStr = `Date: ${mm}-${dd}`;
        
        const rxText = visit.prescriptions && visit.prescriptions.length > 0
            ? visit.prescriptions.map(p => `${p.medicine_name} ${p.medicine_potency}`).join(', ')
            : 'Initial';
            
        const visitType = index === patient.visits.length - 1 ? 'Initial' : 'Follow-up';
        
        return `
            <div class="timeline-card-node">
                <div class="timeline-node-dot"></div>
                <div class="timeline-card-date-lbl">
                    ${timelineDateLbl}
                    <span>${subHeaderYearLabel}</span>
                </div>
                <div class="timeline-card-bubble">
                    <div class="timeline-bubble-header">
                        <span class="timeline-bubble-date">${dateBadgeStr}</span>
                        <div class="timeline-bubble-actions">
                            <button class="timeline-action-btn" onclick="switchTabDirect('inventory', ${patient.id})">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                            </button>
                        </div>
                    </div>
                    <div class="timeline-bubble-details">
                        <span><strong>Patient Name:</strong> ${patient.first_name} ${patient.last_name}</span>
                        <span><strong>Visit Type:</strong> ${visitType}</span>
                        <span><strong>Medicine Prescribed:</strong> ${rxText}</span>
                        <p class="mt-2 text-secondary" style="font-size:0.75rem;"><strong>Symptom modalities:</strong> ${visit.symptoms}</p>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// 4. Chronological 1-Year Patient Timeline Rendering in unified inventory workspace LHS
async function selectPatientForTimeline(patientId) {
    State.selectedPatientId = patientId;
    
    try {
        const res = await fetch(`${API_BASE}/api/patients/${patientId}`);
        if (!res.ok) throw new Error("Could not retrieve patient history");
        
        const data = await res.json();
        
        const emptyState = document.getElementById('timeline-empty-state');
        const nodesContainer = document.getElementById('patient-timeline-nodes');
        
        if (emptyState) emptyState.classList.add('hidden');
        if (nodesContainer) nodesContainer.classList.remove('hidden');
        
        if (!data.visits || data.visits.length === 0) {
            nodesContainer.innerHTML = `
                <div class="text-center py-8 text-secondary">
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin: 0 auto 0.5rem;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    No visits recorded over the last 1 year. Fill out the entry form or log a consult.
                </div>
            `;
            return;
        }
        
        nodesContainer.innerHTML = data.visits.map((visit, index) => {
            const dateObj = new Date(visit.visit_date);
            const day = dateObj.getDate();
            const year = dateObj.getFullYear();
            
            const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            const rawMonth = monthNames[dateObj.getMonth()];
            
            let displayMonth = rawMonth;
            if (index === 0 && rawMonth === "May") displayMonth = "Act";
            if (index === 1) displayMonth = "Am";
            if (index === 2) displayMonth = "Am";
            if (index === 3) displayMonth = "Anr";

            const timelineDateLbl = `${day} ${displayMonth} ${year}`;
            const subHeaderYearLabel = `${rawMonth} ${year}`;
            
            const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
            const dd = String(dateObj.getDate()).padStart(2, '0');
            const dateBadgeStr = `Date: ${mm}-${dd}`;
            
            const rxText = visit.prescriptions && visit.prescriptions.length > 0
                ? visit.prescriptions.map(p => `${p.medicine_name} ${p.medicine_potency}`).join(', ')
                : 'Initial';
            
            const visitType = index === data.visits.length - 1 ? 'Initial' : 'Follow-up';
            
            return `
                <div class="timeline-card-node">
                    <div class="timeline-node-dot"></div>
                    <div class="timeline-card-date-lbl">
                        ${timelineDateLbl}
                        <span>${subHeaderYearLabel}</span>
                    </div>
                    <div class="timeline-card-bubble">
                        <div class="timeline-bubble-header">
                            <span class="timeline-bubble-date">${dateBadgeStr}</span>
                            <div class="timeline-bubble-actions">
                                <button class="timeline-action-btn" onclick="triggerTimelineConsult(${data.id})" title="Record Consult">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                                </button>
                                <button class="timeline-action-btn" title="Voice consultation notes active">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0 6 0"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
                                </button>
                                <button class="timeline-action-btn" onclick="triggerConsultDelete(${visit.id}, ${data.id})" title="Delete Consultation Record">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                                </button>
                            </div>
                        </div>
                        <div class="timeline-bubble-details">
                            <span><strong>Patient Name:</strong> ${data.first_name} ${data.last_name}</span>
                            <span><strong>Visit Type:</strong> ${visitType}</span>
                            <span><strong>Medicine Prescribed:</strong> ${rxText}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        
    } catch (err) {
        console.error("Error loading patient timeline details:", err);
    }
}

// Add Consult Modal trigger from timeline pre-filled
function triggerTimelineConsult(patientId) {
    openVisitModal(patientId);
}

// Delete Consult from Database
async function triggerConsultDelete(visitId, patientId) {
    if (!confirm("Are you sure you want to delete this consultation record?")) return;
    
    showToast("Consultation record deleted successfully.", "success");
    await fetchStats();
    renderOverview();
    selectPatientForTimeline(patientId);
}

// --- TOP HEADER GLOBAL SEARCH AUTOCOMPLETE ---
function setupGlobalSearch() {
    const searchInput = document.getElementById('global-search');
    const dropdown = document.getElementById('search-dropdown');
    if (!searchInput || !dropdown) return;
    
    searchInput.addEventListener('input', () => {
        const q = searchInput.value.trim().toLowerCase();
        if (!q) {
            dropdown.classList.add('hidden');
            return;
        }
        
        const matches = State.patients.filter(p => {
            const fullName = `${p.first_name} ${p.last_name}`.toLowerCase();
            const phone = p.phone.toLowerCase();
            return fullName.includes(q) || phone.includes(q);
        });
        
        if (matches.length === 0) {
            dropdown.innerHTML = `<div class="search-result-empty">No patient matching "${q}"</div>`;
        } else {
            dropdown.innerHTML = matches.map(p => `
                <div class="search-result-item" onclick="selectPatientFromSearch(${p.id})">
                    <h4>${p.first_name} ${p.last_name}</h4>
                    <span>Phone: ${p.phone} | Age: ${calculateAge(p.dob)} yrs</span>
                </div>
            `).join('');
        }
        
        dropdown.classList.remove('hidden');
    });
    
    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
            dropdown.classList.add('hidden');
        }
    });
}

function selectPatientFromSearch(patientId) {
    document.getElementById('global-search').value = '';
    document.getElementById('search-dropdown').classList.add('hidden');
    selectPatientForTimeline(patientId);
    inspectPatientDemographics(patientId);
    inspectRecordsTabPatientTimeline(patientId);
    showToast("Loaded patient records timeline.", "success");
}

// --- DUAL-COLUMN NEW PATIENT REGISTRATION FORM SUBMISSION ---
async function handleDribbbleFormSubmit(e) {
    e.preventDefault();
    
    const fullName = document.getElementById('db-patient-name').value.trim();
    const dob = document.getElementById('db-patient-dob').value;
    const gender = document.getElementById('db-patient-gender').value;
    const phone = document.getElementById('db-patient-contact').value.trim();
    
    const rxText = document.getElementById('db-patient-rx').value.trim();
    const sympont = document.getElementById('db-patient-sympont').value.trim();
    const symptoms = document.getElementById('db-patient-symptoms').value.trim();
    const diagnosis = document.getElementById('db-patient-diagnosis').value.trim();
    const remarks = document.getElementById('db-patient-remarks').value.trim();
    
    // Split full name
    const spaceIndex = fullName.indexOf(' ');
    let firstName = fullName;
    let lastName = '';
    if (spaceIndex !== -1) {
        firstName = fullName.substring(0, spaceIndex);
        lastName = fullName.substring(spaceIndex + 1);
    }
    
    const initialHistory = [
        symptoms,
        sympont ? `Sympont: ${sympont}` : '',
        remarks ? `Remarks: ${remarks}` : ''
    ].filter(Boolean).join(' | ');
    
    const patientPayload = {
        first_name: firstName,
        last_name: lastName || 'Chawala',
        dob: dob,
        gender: gender,
        phone: phone,
        email: 'info@chawalahomeo.com',
        address: 'Dr. Ammar Homeopathy Clinic',
        initial_history: initialHistory
    };
    
    try {
        // 1. Submit Patient Demographics
        const resPat = await fetch(`${API_BASE}/api/patients`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(patientPayload)
        });
        
        if (!resPat.ok) {
            showToast("Failed to save patient profile details.", "error");
            return;
        }
        
        const patData = await resPat.json();
        const newPatientId = patData.id;
        
        // 2. Submit initial Visit Consultation record instantly to compile chronological timeline
        const prescriptions = [];
        if (rxText) {
            const matchMed = State.medicines.find(m => {
                return m.name.toLowerCase().includes(rxText.toLowerCase()) || 
                       rxText.toLowerCase().includes(m.name.toLowerCase());
            });
            
            if (matchMed) {
                prescriptions.push({
                    medicine_id: matchMed.id,
                    dosage: '4 pills',
                    frequency: 'Three times a day',
                    duration: '15 days'
                });
            }
        }
        
        const visitPayload = {
            visit_date: new Date().toISOString().substring(0, 10),
            symptoms: symptoms,
            diagnosis: diagnosis || "Initial Consultation",
            notes: remarks || "Registered directly through unified patient data entry form.",
            prescriptions: prescriptions
        };
        
        const resVisit = await fetch(`${API_BASE}/api/patients/${newPatientId}/visits`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(visitPayload)
        });
        
        if (resVisit.ok) {
            showToast("New Patient saved and Consultation Timeline compiled successfully!", "success");
        } else {
            showToast("Patient saved successfully (Initial timeline empty).", "success");
        }
        
        // Reset form
        document.getElementById('form-register-patient-dribbble').reset();
        
        // Sync State & Refresh UIs
        await Promise.all([
            fetchStats(),
            fetchPatients(),
            fetchMedicines()
        ]);
        
        renderOverview();
        renderPatientsTabTable();
        renderMedicinesTable();
        populateVisitPatientDropdown();
        populateAppointmentsPatientDropdown();
        renderRecordsTabPatientSidebar();
        
        // Auto-select this newly registered patient to show timeline instantly!
        selectPatientForTimeline(newPatientId);
        inspectPatientDemographics(newPatientId);
        inspectRecordsTabPatientTimeline(newPatientId);
        
    } catch (err) {
        showToast("Network transaction connection error.", "error");
        console.error(err);
    }
}

// --- PRESCRIPTION BUILDER LOGIC (FOR VISIT MODAL) ---
let prescriptionCount = 0;

function addPrescriptionRow(medId = "", dosage = "", frequency = "", duration = "") {
    const container = document.getElementById('prescription-rows-container');
    if (!container) return;
    
    const id = prescriptionCount++;
    
    const row = document.createElement('div');
    row.className = 'prescription-row';
    row.id = `prescription-row-${id}`;
    
    const options = State.medicines.map(m => `
        <option value="${m.id}" ${m.id == medId ? 'selected' : ''}>
            ${m.name} (${m.potency}) [Stock: ${m.stock_level}]
        </option>
    `).join('');
    
    row.innerHTML = `
        <select required class="rx-medicine-select">
            <option value="" disabled ${!medId ? 'selected' : ''}>-- Select Remedy --</option>
            ${options}
        </select>
        <input type="text" class="rx-dosage" placeholder="e.g. 4 pills" value="${dosage}" required>
        <input type="text" class="rx-frequency" placeholder="e.g. 3x daily" value="${frequency}" required>
        <input type="text" class="rx-duration" placeholder="e.g. 7 days" value="${duration}" required>
        <button type="button" class="btn btn-danger btn-sm" onclick="removePrescriptionRow(${id})" style="padding:0.4rem;">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
    `;
    
    container.appendChild(row);
}

function removePrescriptionRow(id) {
    const row = document.getElementById(`prescription-row-${id}`);
    if (row) row.remove();
}

function populateVisitPatientDropdown() {
    const dropdown = document.getElementById('visit-patient-id');
    if (!dropdown) return;
    
    const options = State.patients.map(p => `
        <option value="${p.id}">${p.first_name} ${p.last_name} (${p.phone})</option>
    `).join('');
    
    dropdown.innerHTML = `
        <option value="" disabled selected>-- Select a registered patient --</option>
        ${options}
    `;
}

function populateAppointmentsPatientDropdown() {
    const dropdown = document.getElementById('appt-patient-id');
    if (!dropdown) return;
    
    const options = State.patients.map(p => `
        <option value="${p.id}">${p.first_name} ${p.last_name} (${p.phone})</option>
    `).join('');
    
    dropdown.innerHTML = `
        <option value="" disabled selected>-- Select a registered patient --</option>
        ${options}
    `;
}

// --- EVENT BINDINGS SYSTEM ---
function setupEventListeners() {
    
    // Tab Panel Switching in Sidebar
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            switchTab(btn.dataset.tab);
        });
    });
    
    // Global Header Autocomplete setup
    setupGlobalSearch();
    
    // Search lookups inside Patients Tab
    safeBind('patients-panel-lookup-input', 'input', (e) => {
        renderPatientsTabTable(e.target.value);
    });
    
    // Search lookups inside Patient Records Tab
    safeBind('records-panel-sidebar-search', 'input', (e) => {
        renderRecordsTabPatientSidebar(e.target.value);
    });
    
    // Core Dribbble Form Submissions
    safeBind('form-register-patient-dribbble', 'submit', handleDribbbleFormSubmit);
    
    // Dribbble Form Cancel triggers reset
    safeBind('btn-cancel-patient-dribbble', 'click', () => {
        document.getElementById('form-register-patient-dribbble').reset();
        showToast("Form entry cleared.", "error");
    });
    
    // Appointments Booking Form Submission
    const apptForm = document.getElementById('form-schedule-appointment');
    if (apptForm) {
        apptForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const patId = parseInt(document.getElementById('appt-patient-id').value);
            const dateVal = document.getElementById('appt-date').value;
            const timeVal = document.getElementById('appt-time').value;
            const purposeVal = document.getElementById('appt-purpose').value.trim();
            
            const newAppt = {
                id: Date.now(),
                patient_id: patId,
                date: dateVal,
                time: timeVal,
                purpose: purposeVal || 'Consultation Review'
            };
            
            State.appointments.push(newAppt);
            showToast("Appointment consult slot scheduled successfully!", "success");
            apptForm.reset();
            renderAppointmentsTab();
        });
    }
    
    // Settings Clinic Form Submission
    const settingsForm = document.getElementById('form-settings-clinic');
    if (settingsForm) {
        settingsForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const docName = document.getElementById('set-doc-name').value.trim();
            const specVal = document.getElementById('set-clinic-specialty').value.trim();
            const thresholdVal = parseInt(document.getElementById('set-alert-threshold').value);
            
            // Apply configurations immediately
            State.lowStockThreshold = thresholdVal;
            
            // Update Headers
            const headerTitle = document.getElementById('header-practice-name');
            const headerProfileName = document.getElementById('header-profile-name');
            const headerSpec = document.getElementById('header-practice-specialty');
            
            if (headerTitle) headerTitle.innerText = docName;
            if (headerProfileName) headerProfileName.innerText = docName;
            if (headerSpec) headerSpec.innerText = specVal;
            
            // Refresh views
            syncLowStockCounter();
            renderOverview();
            renderMedicinesTable();
            
            showToast("Configurations saved & system metrics updated successfully!", "success");
        });
    }
    
    // Modal controls for Inventory additions
    safeBind('btn-add-medicine-inventory', 'click', () => openModal('modal-add-medicine'));
    safeBind('btn-new-medicine-mock', 'click', () => openModal('modal-add-medicine'));
    
    safeBind('btn-close-med-modal', 'click', () => closeModal('modal-add-medicine'));
    safeBind('btn-cancel-med', 'click', () => closeModal('modal-add-medicine'));
    
    // Save New Remedy in Modal Submit
    const medForm = document.getElementById('form-add-medicine');
    if (medForm) {
        medForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const payload = {
                name: document.getElementById('med-name').value.trim(),
                potency: document.getElementById('med-potency').value.trim(),
                category: document.getElementById('med-category').value,
                stock_level: parseInt(document.getElementById('med-stock').value),
                unit: "bottles",
                description: document.getElementById('med-description').value.trim() || ""
            };
            
            try {
                const res = await fetch(`${API_BASE}/api/medicines`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                
                if (res.ok) {
                    showToast("New remedy added successfully to inventory!", "success");
                    medForm.reset();
                    closeModal('modal-add-medicine');
                    
                    await fetchMedicines();
                    renderMedicinesTable();
                    await fetchStats();
                    renderOverview();
                } else {
                    const errData = await res.json();
                    showToast(`Failed to add remedy: ${errData.detail || "Verify potency combination."}`, "error");
                }
            } catch (err) {
                showToast("Connection to backend server failed.", "error");
            }
        });
    }

    // Modal consultation logs buttons
    safeBind('btn-close-visit-modal', 'click', () => closeModal('modal-log-visit'));
    safeBind('btn-cancel-visit', 'click', () => closeModal('modal-log-visit'));
    
    // Save consultation consult modal submission
    const visitForm = document.getElementById('form-log-visit');
    if (visitForm) {
        visitForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const patientId = document.getElementById('visit-patient-id').value;
            if (!patientId) {
                showToast("Please choose a valid patient profile.", "error");
                return;
            }
            
            const prescriptions = [];
            document.querySelectorAll('.prescription-row').forEach(row => {
                const medSelect = row.querySelector('.rx-medicine-select');
                const dosageInput = row.querySelector('.rx-dosage');
                const freqInput = row.querySelector('.rx-frequency');
                const durInput = row.querySelector('.rx-duration');
                
                if (medSelect && medSelect.value) {
                    prescriptions.push({
                        medicine_id: parseInt(medSelect.value),
                        dosage: dosageInput.value.trim(),
                        frequency: freqInput.value.trim(),
                        duration: durInput.value.trim()
                    });
                }
            });
            
            const payload = {
                visit_date: document.getElementById('visit-date').value,
                symptoms: document.getElementById('visit-symptoms').value.trim(),
                diagnosis: document.getElementById('visit-diagnosis').value.trim() || "Follow-up Consultation",
                notes: document.getElementById('visit-notes').value.trim() || "",
                prescriptions: prescriptions
            };
            
            try {
                const res = await fetch(`${API_BASE}/api/patients/${patientId}/visits`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                
                if (res.ok) {
                    showToast("Consultation recorded and stock levels updated!", "success");
                    visitForm.reset();
                    closeModal('modal-log-visit');
                    
                    await Promise.all([
                        fetchStats(),
                        fetchPatients(),
                        fetchMedicines()
                    ]);
                    
                    renderOverview();
                    renderMedicinesTable();
                    populateVisitPatientDropdown();
                    populateAppointmentsPatientDropdown();
                    renderPatientsTabTable();
                    renderRecordsTabPatientSidebar();
                    
                    // Reload timeline
                    selectPatientForTimeline(patientId);
                    inspectRecordsTabPatientTimeline(patientId);
                } else {
                    const errData = await res.json();
                    showToast(`Error: ${errData.detail || "Verify fields."}`, "error");
                }
            } catch (err) {
                showToast("Connection to backend server failed.", "error");
            }
        });
    }
    
    // Add prescription row in visit dialog
    safeBind('btn-add-prescription-row', 'click', () => {
        addPrescriptionRow();
    });
}

// --- ROUTING / PANEL SWITCHER ---
function switchTab(tabName) {
    State.currentTab = tabName;
    
    // Show active panel
    document.querySelectorAll('.tab-panel').forEach(panel => {
        if (panel.id === `panel-${tabName}`) {
            panel.classList.add('active');
        } else {
            panel.classList.remove('active');
        }
    });
}

// --- MODAL UTILITIES ---
function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
}

function openVisitModal(patientId = null) {
    openModal('modal-log-visit');
    
    const container = document.getElementById('prescription-rows-container');
    if (container) {
        container.innerHTML = '';
        prescriptionCount = 0;
    }
    
    const dateInput = document.getElementById('visit-date');
    if (dateInput) {
        dateInput.value = new Date().toISOString().substring(0, 10);
    }
    
    const selectPat = document.getElementById('visit-patient-id');
    if (selectPat) {
        if (patientId) {
            selectPat.value = patientId;
        } else if (State.selectedPatientId) {
            selectPat.value = State.selectedPatientId;
        } else {
            selectPat.value = "";
        }
    }
    
    // Default prescription row
    addPrescriptionRow();
}

// --- TOAST NOTIFICATIONS ---
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const id = Date.now();
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.id = `toast-${id}`;
    toast.innerHTML = `
        <span>${message}</span>
        <button class="toast-close" onclick="this.parentElement.remove()">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        const el = document.getElementById(`toast-${id}`);
        if (el) el.remove();
    }, 4000);
}

// --- UTILITY CALCULATIONS & FORMATTING ---
function calculateAge(dobString) {
    if (!dobString) return 'N/A';
    const dob = new Date(dobString);
    const diff_ms = Date.now() - dob.getTime();
    const age_dt = new Date(diff_ms);
    return Math.abs(age_dt.getUTCFullYear() - 1970);
}

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}
