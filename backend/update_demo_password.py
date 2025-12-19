import sqlite3
import os

basedir = os.path.abspath(os.path.dirname(__file__))
db_path = os.path.join(basedir, 'physio_minimal.db')

conn = sqlite3.connect(db_path)
c = conn.cursor()

# Update demo user with a strong password
new_password = 'DemoPhysio@2025Secure'

try:
    c.execute('UPDATE user SET password = ? WHERE email = ?', (new_password, 'demo@gmail.com'))
    conn.commit()
    print(f'✅ Updated demo@gmail.com password to: {new_password}')
except Exception as e:
    print(f'❌ Error: {e}')
finally:
    conn.close()
