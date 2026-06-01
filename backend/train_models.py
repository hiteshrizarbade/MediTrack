import pandas as pd
from autogluon.tabular import TabularPredictor
from sklearn.preprocessing import LabelEncoder
import numpy as np
import os
import joblib 
import logging

# Suppress verbose autogluon logs for cleaner output
logging.basicConfig(level=logging.ERROR)

# ===================================================================
# Step 1: Load and Clean Data
# ===================================================================
file_path = 'data/asset_management_final.csv.xlsx'
try:
    df = pd.read_excel(file_path)
    df.columns = df.columns.str.strip()
    print("Dataset loaded successfully.")
    print("Initial shape:", df.shape)
except FileNotFoundError:
    print(f"Error: The file '{file_path}' was not found. Please ensure it is in the 'backend/data' folder.")
    exit(1)

# Drop rows where targets are missing
df.dropna(subset=['Recommended_Action', 'Recommended_Date', 'Common Failure Parts'], inplace=True)

# ===================================================================
# Step 2: Create Label Encoders for Targets
# ===================================================================
action_encoder = LabelEncoder()
df['Recommended_Action_encoded'] = action_encoder.fit_transform(df['Recommended_Action'])

failure_part_encoder = LabelEncoder()
df['Common Failure Parts_encoded'] = failure_part_encoder.fit_transform(df['Common Failure Parts'])

# ===================================================================
# Step 3: Comprehensive Feature Engineering
# ===================================================================
REFERENCE_DATE = pd.to_datetime('2025-09-24') 
date_cols = ["Purchase_Date", "Last_Maintenance_Date", "Recommended_Date"]
for col in date_cols:
    df[col] = pd.to_datetime(df[col], errors='coerce')

# Feature Engineering
df['equipment_age_days'] = (REFERENCE_DATE - df['Purchase_Date']).dt.days
df['time_since_maint_days'] = (REFERENCE_DATE - df['Last_Maintenance_Date']).dt.days
df['Recommended_Date_timestamp'] = df['Recommended_Date'].apply(lambda x: x.timestamp() if pd.notna(x) else np.nan)


# Fill any remaining missing numerical values
numerical_cols = df.select_dtypes(include=np.number).columns.tolist()
for col in numerical_cols:
    df[col].fillna(df[col].median(), inplace=True)


# ===================================================================
# Step 4: Define Final Feature Set (Comprehensive)
# ===================================================================
# This feature set uses ALL relevant data from your Excel file to make the best predictions.
features = [
    'Equipment Name', 'Original_Cost', 'Department', 'Manufacturer',
    'Expected_Life_Years', 'Usage_Hours_per_Day', 'Breakdown_Count',
    'Total_Maintenance_Cost', 'Health_Score', 'Failure_Risk_Score',
    'equipment_age_days', 'time_since_maint_days', 
    'Recommended Replacement Duration', 
    'Common Failure Parts'
]

existing_features = [f for f in features if f in df.columns]

target_action = 'Recommended_Action_encoded'
target_date = 'Recommended_Date_timestamp'
target_part = 'Common Failure Parts_encoded'

# Consolidate all data into a final training dataframe, drop rows with missing targets
training_df = df[existing_features + [target_action, target_date, target_part]].dropna(subset=[target_date, target_action, target_part])
print("\nData preprocessing complete. Final training data shape:", training_df.shape)


# ===================================================================
# Step 5: Train AutoML Models (The Three Tasks)
# ===================================================================
# NOTE: We use simple model paths now, as requested. Time limit is 60s for speed.

# --- 5.1: Train Model for 'Recommended_Action' (Classification) ---
print("\n--- Training Action Prediction Model ---")
action_train_data = training_df.drop(columns=[target_date, target_part])
action_predictor = TabularPredictor(
    label=target_action, problem_type='multiclass', path="AutogluonModels/Action"
).fit(action_train_data, time_limit=60, presets='medium_quality')

# --- 5.2: Train Model for 'Next Maintenance Date' (Regression) ---
print("\n--- Training Maintenance Date Prediction Model ---")
date_train_data = training_df.drop(columns=[target_action, target_part])
date_predictor = TabularPredictor(
    label=target_date, problem_type='regression', path="AutogluonModels/Date"
).fit(date_train_data, time_limit=60, presets='medium_quality')

# --- 5.3: Train Model for 'Common Failure Part' (Classification) ---
print("\n--- Training Failure Part Prediction Model ---")
part_train_data = training_df.drop(columns=[target_action, target_date])
part_predictor = TabularPredictor(
    label=target_part, problem_type='multiclass', path="AutogluonModels/Part"
).fit(part_train_data, time_limit=60, presets='medium_quality')


# ===================================================================
# Step 6: Save Encoders for Deployment
# ===================================================================
artifacts_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "artifacts")
if not os.path.exists(artifacts_dir):
    os.makedirs(artifacts_dir)

# Save encoders using simple names
joblib.dump(action_encoder, os.path.join(artifacts_dir, "action_encoder.joblib"))
joblib.dump(failure_part_encoder, os.path.join(artifacts_dir, "failure_part_encoder.joblib"))

print("✅ FINAL models and encoders trained and saved successfully.")