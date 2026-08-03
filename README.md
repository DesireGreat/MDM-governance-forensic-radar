# MDM Governance Forensic Radar

An enterprise-grade **Master Data Management (MDM)** solution designed to improve data quality, detect fraud, identify duplicate records, and automate governance workflows through AI-assisted validation and forensic analytics.

The platform combines rule-based validation, geospatial intelligence, AI-driven insights, and an executive dashboard to transform raw master data into trusted business assets.

---

## Overview

MDM Governance Forensic Radar processes master data records through multiple validation layers, identifies governance issues, and presents business-ready insights using interactive dashboards and AI-generated recommendations.

The solution has been designed with modular architecture, allowing it to be adapted for multiple industries including Automotive, Pharmaceutical, Retail, and Financial Services.

---

## Key Features

### Data Validation Engine

- GSTIN Validation
- PAN Validation
- Bank Account & IFSC Validation
- State Validation
- Email Validation
- Duplicate Detection
- Business Rule Validation
- Geospatial Validation

---

### Executive Dashboard

The dashboard provides seven governance KPIs including:

- Data Completeness
- Government Consistency
- Duplicate Detection
- Primary Risk Analysis
- Financial Integrity
- Geographic Consistency
- Logistic Integrity

---

### AI Governance Insights

- Health Summary
- AI Strategic Narrative
- Priority Action Recommendations
- Plain-English Audit Explanations

---

### Geospatial Analytics

- Google Maps Integration
- Risk Heat Visualization
- GPS Validation
- Interactive Location Drilldown

---

### Performance

- O(N) Hash Indexing Algorithm
- Duplicate detection in under 1.5 seconds
- Metadata Smart Alias Mapping
- Automatic Background Synchronization
- Email Notification Support

---

## Project Structure

```
backend/
│── agent.py
│── engine.py
│── main.py
│── rules.py
│── requirements.txt

frontend/
│── src/
│── public/
│── package.json
│── vite.config.js
│── tailwind.config.js
```

---

## Technology Stack

### Backend

- Python
- FastAPI

### Frontend

- React
- Vite
- Tailwind CSS

### Maps

- Google Maps API

### AI

- Rule-based AI Recommendation Engine

---

## Installation

### Clone Repository

```bash
git clone <repository-url>
cd <repository-name>
```

---

### Backend Setup

```bash
cd backend

pip install -r requirements.txt

uvicorn main:app --reload
```

Backend will run on:

```
http://127.0.0.1:8000
```

---

### Frontend Setup

```bash
cd frontend

npm install

npm run dev
```

Frontend will run on:

```
http://localhost:5173
```

---

## Workflow

1. Upload master data.
2. Execute the validation engine.
3. Review KPI dashboard.
4. Analyze duplicate records.
5. Review AI recommendations.
6. Validate geographical information.
7. Export governance insights.

---

## Screenshots

### Executive Dashboard

![Dashboard](asset/Screenshot%202026-08-03%20020711.png)

### Risk Radar

![Map](asset/Screenshot%202026-08-03%20020759.png)
![GIS](asset/Screenshot%202026-08-03%20020806.png)

### Duplicate Analysis

![Duplicate Analysis](asset/Screenshot%202026-08-03%20020824.png)

---

## Future Enhancements

- OCR-based document validation
- Real-time API integration
- SAP/ERP integration
- Machine Learning anomaly detection
- Role-Based Access Control (RBAC)
- Audit history tracking

---

## Contributors

Developed as part of the **Ernst & Young (EY) AI Internship** project.
