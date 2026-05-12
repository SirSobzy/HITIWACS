import requests
import json

# Get token first
login_url = "http://localhost:5000/login"
login_data = {"username": "admin", "password": "password"} 

try:
    print(f"Logging in to {login_url}...")
    res = requests.post(login_url, json=login_data)
    if res.status_code == 200:
        token = res.json().get('access_token')
        print(f"Token obtained: {token[:20]}...")
        
        headers = {"Authorization": f"Bearer {token}"}
        stats_url = "http://localhost:5000/api/dashboard/stats"
        print(f"Fetching stats from {stats_url}...")
        res = requests.get(stats_url, headers=headers)
        print(f"Status: {res.status_code}")
        if res.status_code == 200:
            print(f"Data: {json.dumps(res.json(), indent=2)}")
        else:
            print(f"Stats failed: {res.status_code} - {res.text}")
    else:
        print(f"Login failed: {res.status_code} - {res.text}")
except Exception as e:
    print(f"Error: {e}")
