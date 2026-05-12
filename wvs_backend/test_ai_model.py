import pandas as pd
import numpy as np
import joblib
import os
import math
from urllib.parse import urlparse

# Reuse feature extraction logic (ideally this should be in a common module)
def calculate_entropy(text):
    if not text: return 0
    entropy = 0
    for char in set(text):
        p_x = text.count(char) / len(text)
        entropy += - p_x * math.log2(p_x)
    return entropy

def extract_features(url):
    parsed = urlparse(url)
    domain = parsed.netloc if parsed.netloc else url
    path = parsed.path
    
    academic_keywords = ['edu', 'ac', 'scholar', 'research', 'univ', 'science', 'docs', 'learn', 'course', 'library', 'archive', 'journal', 'thesis', 'institute', 'academic']
    non_academic_keywords = ['game', 'video', 'movie', 'bet', 'social', 'chat', 'play', 'porn', 'stream', 'watch', 'shop', 'entertainment', 'soccer', 'football', 'sports', 'goal', 'score', 'goojara', 'facebook', 'instagram', 'tiktok', 'netflix', 'disney', 'hulu', 'malware', 'phish', 'scam', 'torrent', 'pirate', 'gambling', 'casino', 'poker', 'score808', 'koora', 'yalla', 'totalsportek']
    
    return {
        'url_length': len(url),
        'dot_count': domain.count('.'),
        'subdomain_depth': len(domain.split('.')) - 2,
        'digit_count': sum(c.isdigit() for c in domain),
        'special_char_count': sum(not c.isalnum() and c != '.' for c in domain),
        'is_https': 1 if url.startswith('https') else 0,
        'domain_entropy': calculate_entropy(domain),
        'path_entropy': calculate_entropy(path),
        'has_academic_keyword': 1 if any(kw in domain.lower() or kw in path.lower() for kw in academic_keywords) else 0,
        'has_non_academic_keyword': 1 if any(kw in domain.lower() or kw in path.lower() for kw in non_academic_keywords) else 0,
        'is_edu_tld': 1 if domain.endswith('.edu') or '.edu.' in domain or domain.endswith('.ac.zw') else 0,
        'is_org_tld': 1 if domain.endswith('.org') or '.org.' in domain or domain.endswith('.org.zw') else 0,
        'is_gov_tld': 1 if domain.endswith('.gov') or '.gov.' in domain or domain.endswith('.gov.zw') else 0,
        'is_com_tld': 1 if domain.endswith('.com') or '.com.' in domain else 0
    }

# 1. Load Model and Features
model_path = os.path.join('app', 'scanners', 'academic_model.pkl')
features_path = os.path.join('app', 'scanners', 'feature_names.joblib')

if not os.path.exists(model_path):
    print(f"!! [IWACS] Model not found at {model_path}")
    exit(1)

clf = joblib.load(model_path)
feature_names = joblib.load(features_path)

# 2. Test URLs
test_urls = [
    "https://web.mit.edu/research",
    "https://www.facebook.com/login",
    "https://scholar.google.com/citations",
    "https://www.miniclip.com/games",
    "https://docs.python.org/3/library",
    "https://www.netflix.com/browse",
    "https://arxiv.org/abs/2301.00001",
    "https://www.instagram.com/p/abc",
    "https://www.hulu.com/welcome",
    "https://www.tiktok.com/@user",
    "https://ww1.goojara.to/",
    "https://totalsportek.com/soccer/",
    "https://hesgoal.com/",
    "https://fmovies.to/home",
    "https://www.disneyplus.com",
    "https://www.score808.com/live-stream",
    "https://yalla-shoot.com/"
]

print(f">> [IWACS] Testing AI Model with {len(test_urls)} URLs...\n")
print(f"{'URL':<40} | {'Prediction':<15} | {'Probability'}")
print("-" * 75)

for url in test_urls:
    features = extract_features(url)
    X = pd.DataFrame([features])[feature_names]
    
    prediction = clf.predict(X)[0]
    probs = clf.predict_proba(X)[0]
    
    label = "Academic" if prediction == 1 else "Non-Academic"
    confidence = probs[prediction]
    
    print(f"{url[:40]:<40} | {label:<15} | {confidence:.2%}")

print("\n>> [IWACS] Test Complete.")
