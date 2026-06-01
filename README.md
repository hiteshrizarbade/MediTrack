MediTrack — AI-Based Procurement Recommendations for Asset Lifecycle Management

Overview

MediTrack is an AI-powered Medical Equipment Lifecycle Management System designed for hospitals and biomedical departments.

The platform helps organizations:

Track medical equipment
Predict equipment failures
Recommend repair or replacement actions
Visualize maintenance history
Generate Explainable AI insights using SHAP
Support procurement and lifecycle planning

Features
Frontend Dashboard
Equipment registration
Maintenance tracking
AI prediction visualization
Equipment image display
Dynamic analytics charts
AI Backend
FastAPI REST API
AutoGluon prediction engine
SHAP Explainable AI integration
Equipment image mapping
Prediction Categories
Repair
Replace
Refurbish
Continue Maintenance
Tech Stack
Layer	Technology
Frontend	HTML, CSS, JavaScript
Charts	Chart.js
Backend API	FastAPI
AI Framework	AutoGluon
Explainable AI	SHAP
Backend Services	Express.js
Dataset Handling	Pandas, NumPy

Why AutoGluon?

MediTrack uses AutoGluon for automated machine learning (AutoML).

Advantages:

Automatic model selection
Ensemble learning
Automated feature engineering
Higher prediction accuracy
Faster experimentation
System Workflow

Biomedical Engineer
↓
Frontend Dashboard
↓
FastAPI Backend
↓
Data Preprocessing
↓
AutoGluon Prediction
↓
SHAP Explainability
↓
Frontend Visualization

Running the Project
Backend
uvicorn backend.main:app --reload --port 8000
Frontend
npx serve frontend
Node Server
node frontend/backend.js

Future Scope

IoT device integration
Cloud deployment
Real-time asset monitoring
Multi-hospital dashboard support
Predictive procurement automation

Model Files

Trained AutoGluon model files are not included in this repository due to GitHub file size limitations.

Author

Developed as an AI-powered procurement and lifecycle management platform for smart hospital systems.