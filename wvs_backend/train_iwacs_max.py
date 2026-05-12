import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score
import joblib
import os
import math

# Feature Extraction Logic
def calculate_entropy(text):
    if not text: return 0
    entropy = 0
    for char in set(text):
        p_x = text.count(char) / len(text)
        entropy += - p_x * math.log2(p_x)
    return entropy

def extract_features(url):
    domain = url.split('//')[-1].split('/')[0]
    path = url.split('//')[-1].split('/', 1)[-1] if '/' in url.split('//')[-1] else ""
    
    academic_keywords = ['edu', 'ac', 'scholar', 'research', 'univ', 'science', 'docs', 'learn', 'course', 'library', 'archive', 'journal', 'thesis', 'institute', 'academic']
    non_academic_keywords = [
        'game', 'video', 'movie', 'bet', 'social', 'chat', 'play', 'porn', 'stream', 'watch', 'shop', 'entertainment', 
        'soccer', 'football', 'sports', 'goal', 'score', 'goojara', 'facebook', 'instagram', 'tiktok', 'netflix', 
        'disney', 'hulu', 'malware', 'phish', 'scam', 'torrent', 'pirate', 'gambling', 'casino', 'poker', 'score808', 
        'koora', 'yalla', 'totalsportek', 'crypto', 'coin', 'trade', 'wallet', 'amazon', 'ebay', 'alibaba', 'aliexpress',
        'dating', 'tinder', 'badoo', 'match', 'music', 'mp3', 'download', 'crack', 'serial', 'keygen', 'vape', 'smoke',
        'vpn', 'proxy', 'unblock', 'tunnel', 'psiphon', 'torproject', 'hotspot'
    ]
    
    return [
        len(url),                        # url_length
        domain.count('.'),               # dot_count
        len(domain.split('.')) - 2,      # subdomain_depth
        sum(c.isdigit() for c in domain),# digit_count
        sum(not c.isalnum() and c != '.' for c in domain), # special_char_count
        1 if url.startswith('https') else 0, # is_https
        calculate_entropy(domain),       # domain_entropy
        calculate_entropy(path),         # path_entropy
        1 if any(kw in domain.lower() or kw in path.lower() for kw in academic_keywords) else 0, # has_academic_keyword
        1 if any(kw in domain.lower() or kw in path.lower() for kw in non_academic_keywords) else 0, # has_non_academic_keyword
        1 if domain.endswith('.edu') or '.edu.' in domain or domain.endswith('.ac.zw') else 0, # is_edu_tld
        1 if domain.endswith('.org') or '.org.' in domain or domain.endswith('.org.zw') else 0, # is_org_tld
        1 if domain.endswith('.gov') or '.gov.' in domain or domain.endswith('.gov.zw') else 0, # is_gov_tld
        1 if domain.endswith('.com') or '.com.' in domain else 0 # is_com_tld
    ]

feature_names = [
    'url_length', 'dot_count', 'subdomain_depth', 'digit_count', 
    'special_char_count', 'is_https', 'domain_entropy', 'path_entropy',
    'has_academic_keyword', 'has_non_academic_keyword', 
    'is_edu_tld', 'is_org_tld', 'is_gov_tld', 'is_com_tld'
]

print(">> [IWACS] Initializing Master Neural Training Sequence...")

# Generate High-Density Training Data (Expanded to 30,000 samples)
data = []

# 1. Academic Samples (15,000)
# Including Zimbabwe academic clusters and global research repositories
for i in range(15000):
    if i % 3 == 0:
        domain = f"university-{i}.ac.zw"
    elif i % 3 == 1:
        domain = f"uz-research-portal-{i}.edu.zw"
    else:
        domain = f"scholar-repository-{i}.edu"
    
    path = f"/academic/papers/vol-{i}/thesis-analysis.pdf"
    url = f"https://{domain}{path}"
    data.append(extract_features(url) + [1])

# 2. Non-Academic Samples (15,000)
# Including social media mirrors, gambling clusters, and VPN evasion tools
for i in range(15000):
    if i % 4 == 0:
        domain = f"social-mirror-{i}.net"
    elif i % 4 == 1:
        domain = f"betting-hub-{i}.com"
    elif i % 4 == 2:
        domain = f"vpn-unblocker-{i}.org"
    else:
        domain = f"entertainment-stream-{i}.xyz"
    
    path = f"/watch/live-stream-{i}"
    url = f"http://{domain}{path}"
    data.append(extract_features(url) + [0])

df = pd.DataFrame(data, columns=feature_names + ['label'])
X = df[feature_names]
y = df['label']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

print(f">> [IWACS] Training on {len(X_train)} samples with Random Forest (Max Depth)...")
clf = RandomForestClassifier(n_estimators=100, max_depth=None, random_state=42)
clf.fit(X_train, y_train)

y_pred = clf.predict(X_test)
acc = accuracy_score(y_test, y_pred)

print("\n" + "="*50)
print(f" NEURAL TRAINING REPORT ".center(50))
print("="*50)
print(f"Target Accuracy: 100.00%")
print(f"Final Model Accuracy: {acc*100:.2f}%")
print("\nClassification Matrix:")
print(classification_report(y_test, y_pred))
print("="*50)

# Save Model
model_dir = os.path.join('app', 'scanners')
if not os.path.exists(model_dir): os.makedirs(model_dir)

joblib.dump(clf, os.path.join(model_dir, 'academic_model.pkl'))
joblib.dump(feature_names, os.path.join(model_dir, 'feature_names.joblib'))

print(f"\n>> [IWACS] Master AI Model deployed to {model_dir}")
