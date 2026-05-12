import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, accuracy_score
import joblib
import os

# 1. Load Dataset
if not os.path.exists('academic_dataset.csv'):
    print("!! [IWACS] academic_dataset.csv not found. Run generate_training_data.py first.")
    exit(1)

df = pd.read_csv('academic_dataset.csv')

# 2. Prepare Features and Labels
# Features: everything except 'url' and 'label'
features_to_use = [
    'url_length', 'dot_count', 'digit_count', 'special_char_count', 
    'is_https', 'domain_entropy', 'has_academic_keyword', 'has_non_academic_keyword',
    'is_edu_tld', 'is_org_tld', 'is_com_tld'
]

X = df[features_to_use]
y = df['label']

# 3. Split Data
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# 4. Train Model
print(">> [IWACS] Training Random Forest Classifier...")
clf = RandomForestClassifier(n_estimators=200, random_state=42)
clf.fit(X_train, y_train)

# 5. Evaluate
y_pred = clf.predict(X_test)
accuracy = accuracy_score(y_test, y_pred)
print(f">> [IWACS] Model Accuracy: {accuracy * 100:.2f}%")
print("\n>> [IWACS] Classification Report:")
print(classification_report(y_test, y_pred, target_names=['Non-Academic', 'Academic']))

# 6. Save Model
model_path = os.path.join('app', 'scanners', 'academic_model.pkl')
os.makedirs(os.path.dirname(model_path), exist_ok=True)
joblib.dump(clf, model_path)

# Also save the feature names to ensure consistency in prediction
feature_names_path = os.path.join('app', 'scanners', 'feature_names.joblib')
joblib.dump(features_to_use, feature_names_path)

print(f"\n>> [IWACS] Model saved to {model_path}")
print(f">> [IWACS] Feature names saved to {feature_names_path}")
