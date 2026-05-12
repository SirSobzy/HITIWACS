import mysql.connector

try:
    conn = mysql.connector.connect(
        host="localhost",
        user="root",
        password="root",
        database="wvs_scanner"
    )
    cursor = conn.cursor()
    
    cursor.execute("SELECT COUNT(*) FROM traffic_log WHERE action='Blocked'")
    blocked_traffic = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM traffic_log WHERE action='Allowed'")
    allowed_traffic = cursor.fetchone()[0]
    
    cursor.execute("SELECT category, COUNT(*) FROM traffic_log GROUP BY category")
    categories = cursor.fetchall()
    
    print(f"Blocked Traffic: {blocked_traffic}")
    print(f"Allowed Traffic: {allowed_traffic}")
    print(f"Categories: {categories}")
    
    conn.close()
except Exception as e:
    print(f"Error: {e}")
