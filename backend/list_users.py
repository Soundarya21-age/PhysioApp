import sqlite3
import os
basedir = os.path.abspath(os.path.dirname(__file__))
db_path = os.path.join(basedir, 'physio_minimal.db')
print('DB path:', db_path)
if not os.path.exists(db_path):
    print('No DB file found')
    exit(0)
conn = sqlite3.connect(db_path)
c = conn.cursor()
try:
    c.execute('SELECT id, name, email, user_type, registered_at FROM user')
    rows = c.fetchall()
    if not rows:
        print('No users')
    else:
        for r in rows:
            print(r)
except Exception as e:
    print('Error reading users:', e)
finally:
    conn.close()
