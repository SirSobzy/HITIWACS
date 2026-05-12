from mitmproxy import ctx, http
import os
import sys
import json
import re
import threading
import time
from urllib.parse import urlparse
import mysql.connector
from mysql.connector import Error

# Import scanners
import importlib
try:
    import app.scanners.academic_classifier
    importlib.reload(app.scanners.academic_classifier)
    from app.scanners.academic_classifier import AcademicClassifier
except ImportError:
    # Add the current directory to path to fix imports
    sys.path.append(os.getcwd())
    import app.scanners.academic_classifier
    importlib.reload(app.scanners.academic_classifier)
    from app.scanners.academic_classifier import AcademicClassifier

class SiteBlocker:
    def __init__(self):
        # MySQL database configuration
        self.db_config = {
            'host': 'localhost',
            'user': 'iwacs_user',
            'password': 'iwacs_password',
            'database': 'iwacs_scanner'
        }
        
        # Cache for domains and settings
        self.malicious_domains = set()
        self.global_settings = {}
        self.last_refresh = 0
        self.refresh_interval = 5  # Reduced to 5s for real-time responsiveness
        
        self.academic_classifier = AcademicClassifier()
        self.refresh_thread = None
        self._db_conn = None
        self._db_lock = threading.Lock()

    def load(self, loader):
        """Called when the addon is first loaded"""
        self.test_mysql_connection()
        self.refresh_from_db()
        
        if not self.refresh_thread:
            self.refresh_thread = threading.Thread(target=self.periodic_refresh, daemon=True)
            self.refresh_thread.start()
        
        print(">> [IWACS] Intelligent Web Access Control System Initialized")
    
    def test_mysql_connection(self):
        try:
            conn = mysql.connector.connect(**self.db_config)
            conn.close()
            print(">> [IWACS] MySQL connection successful")
        except Error:
            try:
                import urllib.parse
                root_password = urllib.parse.unquote("@Changeme123")
                root_config = {'host': 'localhost', 'user': 'root', 'password': root_password, 'database': 'iwacs_scanner'}
                conn = mysql.connector.connect(**root_config)
                conn.close()
                self.db_config = root_config
                print(">> [IWACS] MySQL connection successful with root")
            except:
                print(">> [IWACS] MySQL connection failed. Operating in limited mode.")
    
    def get_db_connection(self):
        with self._db_lock:
            try:
                # Check if connection exists and is alive
                if self._db_conn:
                    try:
                        self._db_conn.ping(reconnect=True, attempts=3, delay=2)
                        if self._db_conn.is_connected():
                            return self._db_conn
                    except:
                        pass
                
                # Full reconnect
                self._db_conn = mysql.connector.connect(**self.db_config)
                return self._db_conn
            except Exception as e:
                print(f">> [IWACS] DB Reconnect Error: {e}")
                return None
    
    def refresh_from_db(self):
        """Load domains and global settings from DB"""
        conn = self.get_db_connection()
        if not conn: return
        
        try:
            cursor = conn.cursor(dictionary=True)
            
            # 1. Load restricted domains
            cursor.execute("SELECT domain FROM malicious_site")
            self.malicious_domains = set(row['domain'] for row in cursor.fetchall())
            
            # 2. Load global policy settings
            cursor.execute("SELECT `key`, `value` FROM global_setting")
            for row in cursor.fetchall():
                key, val = row['key'], row['value']
                # Convert 'true'/'false' to booleans
                if val.lower() == 'true': self.global_settings[key] = True
                elif val.lower() == 'false': self.global_settings[key] = False
                else: self.global_settings[key] = val
            
            self.last_refresh = time.time()
            cursor.close()
            conn.close()
        except Exception as e:
            print(f">> [IWACS] Refresh error: {e}")
    
    def periodic_refresh(self):
        while True:
            time.sleep(self.refresh_interval)
            self.refresh_from_db()
    
    def is_blocked(self, url, host, referer=None):
        domain = host.lower() if host else urlparse(url).netloc.lower()
        if not domain: return False, None, "General"
            
        # 1. Check Explicit Blocklist (Manual Overrides - Subdomain Aware)
        # Check if the domain or any of its parent domains are in the blacklist
        for blocked_domain in self.malicious_domains:
            if domain == blocked_domain or domain.endswith('.' + blocked_domain):
                return True, f"Manually restricted domain: {blocked_domain}", "Restricted"
        
        # 2. Check Academic Policy (if enabled)
        block_enabled = self.global_settings.get('block_non_academic', True)
        if block_enabled:
            category = self.academic_classifier.classify(url, referer=referer)
            
            # Explicit Social Media block (if setting enabled)
            social_block = self.global_settings.get('social_media_block', True)
            if social_block and category == 'Social Media':
                return True, "Restricted: Social Media is prohibited.", category
            
            # Explicit Streaming block (if setting enabled)
            stream_block = self.global_settings.get('streaming_block', True)
            if stream_block and category == 'Entertainment & Streaming':
                return True, "Restricted: Entertainment streaming is blocked.", category
            
            # General check using classifier's decision logic
            should_block, reason = self.academic_classifier.get_policy_decision(category)
            if should_block:
                return True, reason, category
            
            return False, None, category
        
        return False, None, "General"

    def log_blocked_event(self, url, host, ip, reason, category):
        """Log a blocked request to the dedicated blocked_request table"""
        conn = self.get_db_connection()
        if not conn: return
        with self._db_lock:
            try:
                cursor = conn.cursor()
                query = "INSERT INTO blocked_request (url, ip_address, reason, category, timestamp) VALUES (%s, %s, %s, %s, NOW())"
                cursor.execute(query, (url[:500], ip, reason, category))
                conn.commit()
                cursor.close()
            except:
                pass

    def log_traffic(self, flow, action, category, saved=0):
        """Log traffic to the main telemetry table"""
        if not self.global_settings.get('log_all_traffic', True) and action == 'Allowed':
            return
            
        conn = self.get_db_connection()
        if not conn: return
            
        with self._db_lock:
            try:
                cursor = conn.cursor()
                url = flow.request.pretty_url
                host = flow.request.pretty_host
                ip = flow.client_conn.address[0]
                method = flow.request.method
                status = flow.response.status_code if flow.response else 0
                
                sent = len(flow.request.raw_content) if flow.request.raw_content else 0
                received = len(flow.response.raw_content) if flow.response and flow.response.raw_content else 0
                
                query = """
                    INSERT INTO traffic_log 
                    (url, host, ip_address, method, status_code, action, category, bytes_sent, bytes_received, bytes_saved, timestamp)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW())
                """
                cursor.execute(query, (url[:1000], host, ip, method, status, action, category, sent, received, saved))
                conn.commit()
                cursor.close()
            except:
                pass

    def request(self, flow: http.HTTPFlow) -> None:
        try:
            url = flow.request.pretty_url
            host = flow.request.pretty_host
            ip = flow.client_conn.address[0] if flow.client_conn.address else "0.0.0.0"

            # 1. Skip if it's internal or dashboard traffic
            if host in ["127.0.0.1", "localhost", "172.16.15.106"]: 
                return

            # 2. Block Check (including CONNECT for HTTPS tunnels)
            # For CONNECT, we use the host as the URL since we don't have the path
            check_url = url if flow.request.method != "CONNECT" else host
            referer = flow.request.headers.get("referer")
            
            blocked, reason, category = self.is_blocked(check_url, host, referer=referer)

            if blocked:
                # Log violation
                self.log_blocked_event(check_url, host, ip, reason, category)
                self.log_traffic(flow, "Blocked", category, saved=250000)

                # For CONNECT, we just close the connection
                if flow.request.method == "CONNECT":
                    flow.response = http.Response.make(
                        403,
                        f"IWACS Restricted: {reason}".encode(),
                        {"Content-Type": "text/plain"}
                    )
                else:
                    # Redirect to IWACS block page for HTTP
                    block_url = f"http://localhost:5000/blocked?url={check_url}&reason={reason}&category={category}"
                    flow.response = http.Response.make(
                        307,
                        b"",
                        {"Location": block_url, "Content-Type": "text/html"}
                    )
                return
        except Exception as e:
            print(f">> [IWACS] Request Processing Error: {e}")

    def response(self, flow: http.HTTPFlow) -> None:
        try:
            # Only log allowed traffic here (blocked was logged in request)
            if not flow.response or flow.response.status_code == 307:
                return
                
            # Log allowed traffic with actual category
            url = flow.request.pretty_url
            host = flow.request.pretty_host
            referer = flow.request.headers.get("referer")
            category = self.academic_classifier.classify(url, referer=referer)
            
            self.log_traffic(flow, "Allowed", category)
        except Exception as e:
            print(f">> [IWACS] Response Processing Error: {e}")

addons = [SiteBlocker()]