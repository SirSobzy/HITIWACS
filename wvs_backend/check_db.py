import pymysql

passwords = ['@Changeme123', '', 'root', 'admin', 'password', '123456']
found = False

for pwd in passwords:
    try:
        conn = pymysql.connect(host='localhost', user='root', password=pwd)
        print(f"Successfully connected with password: '{pwd}'")
        cursor = conn.cursor()
        cursor.execute("SHOW DATABASES")
        databases = [db[0] for db in cursor.fetchall()]
        print(f"Databases: {databases}")
        found = True
        conn.close()
        break
    except Exception as e:
        print(f"Failed with password '{pwd}': {e}")

if not found:
    print("Could not connect to MySQL with common passwords.")
