# HIT IWACS - Intelligent Web Access Control System

![IWACS Architecture](IWACS_ARCHITECTURE.png)

## Overview
**HIT IWACS** (Intelligent Web Access Control System) is an advanced, AI-powered network security and traffic management solution designed specifically for academic environments. It combines deep packet inspection (DPI) via a custom proxy engine with a heuristic neural classification system to ensure network resources are prioritized for education while maintaining strict security boundaries.

## Key Features
- 🧠 **AI-Driven Academic Classifier**: Real-time classification of web traffic into categories (Academic, Social Media, Streaming, etc.) using machine learning and structural URL analysis.
- 🛡️ **Zero-Trust Policy Enforcement**: Automatic restriction of non-academic and high-bandwidth content (Streaming, Gaming, Social Media) based on institutional policy.
- 📊 **Cyber-HUD Dashboard**: A professional React-based administration console for real-time telemetry, bandwidth tracking, and audit log visualization.
- 🔍 **Security Proxy Engine**: Built on Mitmproxy, providing SSL/TLS interception and live request analysis.
- 📝 **Comprehensive Audit Logs**: Detailed logging of all allowed and blocked traffic into a MySQL telemetry database.

## System Architecture
- **Frontend**: React 19 + Vite + TailwindCSS + Lucide Icons
- **Backend**: Flask (Python 3.10) + SQLAlchemy + JWT Authentication
- **Proxy**: Custom Mitmproxy Addon (`site_blocker.py`)
- **Database**: MySQL 8.0 (Relational Telemetry Storage)
- **AI Engine**: Random Forest Classifier (trained on academic/non-academic datasets)

## Getting Started

### Prerequisites
- Python 3.10+
- Node.js & npm
- MySQL 8.0 Server
- Mitmproxy (installed and in PATH)

### Installation
1. **Clone the repository**:
   ```bash
   git clone https://github.com/SolomonTinorwirashe/HITIWACS.git
   cd HITIWACS
   ```

2. **Initialize the Database**:
   Ensure MySQL is running, then run the initialization script:
   ```powershell
   python iwacs_backend/init_db_auto.py
   ```

3. **Install Dependencies**:
   - Backend: `pip install -r requirements.txt`
   - Frontend: `cd iwacs_frontend && npm install`

### Running the System
The system is equipped with a master startup script for PowerShell:
```powershell
./start_iwacs.ps1
```

### Accessing the Interfaces
- **Admin Dashboard**: `http://localhost:5173`
- **Traffic Inspector (Mitmweb)**: `http://localhost:8081`
- **Backend API**: `http://localhost:5000`

**Default Admin Credentials**:
- **Username**: `admin`
- **Password**: `admin123`

## License
This project is part of a Capstone Design Project at Harare Institute of Technology (HIT).

Developed by **Solomon Tatenda**.

