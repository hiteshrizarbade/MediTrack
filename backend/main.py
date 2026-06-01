import os
import pandas as pd
import json
import joblib
import numpy as np
import datetime
from fastapi import FastAPI, HTTPException, Request 
from fastapi.responses import JSONResponse, FileResponse, HTMLResponse 
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from autogluon.tabular import TabularPredictor 
from sklearn.preprocessing import LabelEncoder 
from starlette.templating import Jinja2Templates 

# ---------- Paths and File Loading ----------
ROOT = os.path.dirname(os.path.abspath(__file__))

# Paths to the three trained models
ACTION_MODEL_PATH = os.path.join(ROOT, "AutogluonModels", "Action")
DATE_MODEL_PATH = os.path.join(ROOT, "AutogluonModels", "Date")     
PART_MODEL_PATH = os.path.join(ROOT, "AutogluonModels", "Part")     

# Paths to the saved Label Encoders
ACTION_ENCODER_FILE = os.path.join(ROOT, "artifacts", "action_encoder.joblib")
PART_ENCODER_FILE = os.path.join(ROOT, "artifacts", "failure_part_encoder.joblib")

IMAGE_MAP_FILE = os.path.join(ROOT, "data", "equipment_image_map.json")
METADATA_FILE = os.path.join(ROOT, "data", "asset_management_final.csv.xlsx")
IMAGE_DIR = os.path.join(ROOT, "static", "images")

# Define the exact features used for training
TRAINING_FEATURES = [
    'Equipment Name', 'Original_Cost', 'Department', 'Manufacturer',
    'Expected_Life_Years', 'Usage_Hours_per_Day', 'Breakdown_Count',
    'Total_Maintenance_Cost', 'Health_Score', 'Failure_Risk_Score',
    'equipment_age_days', 'time_since_maint_days', 
    'Recommended Replacement Duration', 
    'Common Failure Parts'
]

REFERENCE_DATE = pd.to_datetime('2025-09-24') 


# --- Template Configuration (For serving HTML) ---
FRONTEND_ROOT_DIR = os.path.dirname(ROOT) 
templates = Jinja2Templates(directory=FRONTEND_ROOT_DIR)


# ---------- Load Models and Artifacts with Enhanced Debugging ----------
try:
    print("Loading multi-models and encoders...")
    
    action_predictor = TabularPredictor.load(ACTION_MODEL_PATH)
    date_predictor = TabularPredictor.load(DATE_MODEL_PATH)
    part_predictor = TabularPredictor.load(PART_MODEL_PATH)

    action_encoder = joblib.load(ACTION_ENCODER_FILE)
    failure_part_encoder = joblib.load(PART_ENCODER_FILE)

    metadata_df = pd.read_excel(METADATA_FILE)
    metadata_df.columns = metadata_df.columns.str.strip() 
    with open(IMAGE_MAP_FILE, 'r') as f:
        equipment_image_map = json.load(f)

    print("All artifacts loaded successfully. Server ready.")

except FileNotFoundError as e:
    raise RuntimeError(f"Startup failed: A required file was not found. Error: {e}")
except Exception as e:
    raise RuntimeError(f"Startup failed: An unexpected error occurred while loading artifacts. Error: {e}")


# ---------- Define input schema (Pydantic model) ----------
class PredictionRequest(BaseModel):
    Equipment_Name: str = Field(alias="Equipment Name")
    Equipment_ID: str = Field(alias="Equipment ID")
    Department: str
    Last_Maintenance_Date: str = Field(alias="Last Maintenance Date")


# ---------- Preprocessing Function (MUST mirror train_models.py) ----------
def preprocess_input(row_data: pd.DataFrame):
    
    # 1. Date Conversion 
    date_cols = ["Purchase_Date", "Last_Maintenance_Date"]
    for col in date_cols:
        if col in row_data.columns:
            row_data[col] = pd.to_datetime(row_data[col], errors='coerce') 

    # 2. Calculate Feature Engineering
    row_data['equipment_age_days'] = (REFERENCE_DATE - row_data['Purchase_Date']).dt.days
    row_data['time_since_maint_days'] = (REFERENCE_DATE - row_data['Last_Maintenance_Date']).dt.days
    
    # 3. Fill Missing Numerical Values 
    numerical_cols = row_data.select_dtypes(include=np.number).columns.tolist()
    for col in numerical_cols:
         if col in row_data.columns:
             fill_value = row_data[col].median() if row_data[col].median() is not np.nan else 0.0
             row_data[col] = row_data[col].fillna(fill_value) 
    
    # 4. Select final feature set
    final_input_df = row_data[TRAINING_FEATURES].copy()

    return final_input_df

# ---------- FastAPI app and Endpoints ----------
app = FastAPI(title="Meditrack AI Multi-Model Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serves images (e.g., /images/defibrillator.jpg)
app.mount("/images", StaticFiles(directory=IMAGE_DIR), name="images")

# Serves CSS, JS, and other static assets from the parent directory
app.mount("/static_assets", StaticFiles(directory=FRONTEND_ROOT_DIR), name="static_assets")


# --- NEW: Endpoint to serve the HTML file ---
@app.get("/", response_class=HTMLResponse)
async def serve_dashboard(request: Request):
    # This serves dashboard.html from the parent directory (MediTrack folder)
    # The login page should redirect here after success.
    return templates.TemplateResponse("dashboard.html", {"request": request})


@app.post("/predict")
async def predict_endpoint(req: PredictionRequest):
    try:
        # 1. Find the full equipment row from the metadata
        row = metadata_df[(metadata_df["Equipment ID"] == req.Equipment_ID) & 
                          (metadata_df["Equipment Name"].str.lower() == req.Equipment_Name.lower())].copy()

        if row.empty:
            raise HTTPException(status_code=404, detail="Equipment not found in dataset.")

        # 2. Update and Preprocess data for all three models
        row['Last_Maintenance_Date'] = req.Last_Maintenance_Date 
        row['Department'] = req.Department 
        final_input_df = preprocess_input(row)
        
        # 3. Get Predictions (Numerical Output)
        predicted_action_encoded = action_predictor.predict(final_input_df).iloc[0]
        predicted_date_timestamp = date_predictor.predict(final_input_df).iloc[0]
        predicted_part_encoded = part_predictor.predict(final_input_df).iloc[0]
        
        # 4. Decode Numerical Predictions back to Labels
        predicted_action_label = action_encoder.inverse_transform([predicted_action_encoded])[0]
        predicted_part_label = failure_part_encoder.inverse_transform([predicted_part_encoded])[0]
        
        # Convert timestamp prediction to readable date string
        predicted_date_dt = pd.to_datetime(predicted_date_timestamp, unit='s', errors='coerce')
        
        if pd.isna(predicted_date_dt):
             predicted_date = 'N/A'
        else:
             predicted_date = predicted_date_dt.strftime('%Y-%m-%d')
        
        
        # 5. FIX: GENERATE DYNAMIC EXPLAINABLE AI (XAI) STRING
        full_data = row.iloc[0]
        
        age_years = round(full_data['equipment_age_days'] / 365.25, 1)
        risk_score = round(full_data['Failure_Risk_Score'], 2) * 100
        health_score = full_data['Health_Score']
        
        if predicted_action_label == 'Replace':
            xai_reason = (
                f"HIGH RISK: Replacement is recommended because the equipment is {age_years} years old (Expected Life: {full_data['Expected_Life_Years']}). "
                f"Failure Risk Score ({risk_score}%) is high, and Health Score is low ({health_score}/100)."
            )
        elif predicted_action_label == 'Refurbish':
            xai_reason = (
                f"MODERATE RISK: Refurbishment is recommended. The predicted part to fail, '{predicted_part_label}', "
                f"has exceeded its optimal service life. Focus maintenance on this critical component."
            )
        elif predicted_action_label == 'Continue':
            xai_reason = (
                f"LOW RISK: Continue operation. The equipment is healthy (Score: {health_score}/100) and still has useful life remaining. "
                f"Next major service is predicted for {predicted_date}."
            )
        else:
            xai_reason = "Model confidence is low. Manual inspection is recommended."

        # 6. Prepare Final Response
        full_equipment_data = row.iloc[0].to_dict()
        for key, value in full_equipment_data.items():
            if isinstance(value, pd.Timestamp):
                full_equipment_data[key] = value.strftime('%Y-%m-%d')
        
        equipment_name = req.Equipment_Name.lower()
        image_filename = equipment_image_map.get(equipment_name, "default_image.jpg")
        image_url = f"/images/{image_filename}"
        
        return JSONResponse(
            content={
                "prediction": predicted_action_label, 
                "predicted_date": predicted_date,
                "predicted_part": predicted_part_label,
                "image_url": image_url,
                "full_data": full_equipment_data, 
                "explanation": xai_reason 
            },
            status_code=200
        )
    except Exception as e:
        import traceback
        return JSONResponse(
            status_code=500,
            content={"error": f"Prediction failed: {str(e)}", "traceback": traceback.format_exc()}
        )

# --- Other Endpoints ---
@app.get("/equipment/{equipment_id}/metadata")
def get_metadata(equipment_id: str):
    if metadata_df.empty:
        raise HTTPException(status_code=404, detail="No asset data available")
    
    row = metadata_df[metadata_df["Equipment ID"] == equipment_id]
    if row.empty:
        raise HTTPException(status_code=404, detail="Equipment not found")
    
    return row.iloc[0].to_dict()

@app.get("/equipment/{equipment_name}/image")
def get_image(equipment_name: str):
    safe_name = equipment_name.replace(" ", "_").lower()
    for fname in os.listdir(IMAGE_DIR):
        if fname.lower().startswith(safe_name):
            return FileResponse(os.path.join(IMAGE_DIR, fname))
    raise HTTPException(status_code=404, detail="Image not found")

@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": True}