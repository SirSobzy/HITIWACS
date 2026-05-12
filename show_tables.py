import pymysql
import sys
import os

try:
    from tabulate import tabulate
    HAS_TABULATE = True
except ImportError:
    HAS_TABULATE = False

def show_database_structure():
    try:
        # Connection details
        connection = pymysql.connect(
            host='localhost',
            user='root',
            password='root',
            database='wvs_scanner',
            cursorclass=pymysql.cursors.DictCursor
        )

        with connection.cursor() as cursor:
            os.system('cls' if os.name == 'nt' else 'clear')
            print("\n" + "═"*80)
            print(" HIT IWACS - INTELLIGENT DATABASE AUDIT ".center(80))
            print("═"*80 + "\n")

            # 1. Get all tables
            cursor.execute("SHOW TABLES")
            tables = cursor.fetchall()
            
            table_list = []
            for t in tables:
                table_name = list(t.values())[0]
                cursor.execute(f"SELECT COUNT(*) as count FROM {table_name}")
                count = cursor.fetchone()['count']
                table_list.append([table_name.upper(), count, "OPERATIONAL"])

            print("SYSTEM TABLES OVERVIEW")
            if HAS_TABULATE:
                print(tabulate(table_list, headers=["Table Name", "Record Count", "Status"], tablefmt="fancy_grid"))
            else:
                print(f"{'TABLE NAME':<30} | {'RECORDS':<10} | {'STATUS'}")
                print("-" * 60)
                for row in table_list:
                    print(f"{row[0]:<30} | {row[1]:<10} | {row[2]}")

            # 2. Show recent traffic
            print("\n" + "─"*80)
            print(" RECENT AUDIT ENTRIES (LATEST 5) ".center(80))
            print("─"*80)
            cursor.execute("SELECT host, category, action, timestamp FROM traffic_log ORDER BY id DESC LIMIT 5")
            logs = cursor.fetchall()
            if HAS_TABULATE:
                log_data = [[l['host'][:40], l['category'], l['action'], l['timestamp']] for l in logs]
                print(tabulate(log_data, headers=["Host Authority", "Category", "Enforcement", "Timestamp"], tablefmt="fancy_outline"))
            else:
                for l in logs:
                    print(f"HOST: {l['host']} | ACTION: {l['action']} | TIME: {l['timestamp']}")

            # 3. Show blocked requests
            print("\n" + "─"*80)
            print(" POLICY VIOLATION LOGS (LATEST 3) ".center(80))
            print("─"*80)
            cursor.execute("SELECT url, reason, timestamp FROM blocked_request ORDER BY id DESC LIMIT 3")
            blocks = cursor.fetchall()
            for b in blocks:
                print(f"URL: {b['url'][:70]}")
                print(f"REASON: \033[91m{b['reason']}\033[0m")
                print(f"TIME: {b['timestamp']}")
                print("-" * 40)

            print("\n" + "═"*80)
            print(" END OF DATABASE SNAPSHOT ".center(80))
            print("═"*80 + "\n")

    except Exception as e:
        print(f"\nERROR ACCESSING DATABASE: {e}")
        print("Please ensure the MySQL server is running and credentials are correct.")

if __name__ == "__main__":
    show_database_structure()
