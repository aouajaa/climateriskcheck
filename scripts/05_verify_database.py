"""
Verifies the climateriskcheck database after build.
Run: python scripts/05_verify_database.py
"""
import sqlite3

conn = sqlite3.connect("db/climateriskcheck.db")

counts = conn.execute(
    "SELECT type, COUNT(*) FROM locations GROUP BY type"
).fetchall()

print("\n=== DATABASE SUMMARY ===")
for row in counts:
    print(f"  {row[0]:12s}: {row[1]:,}")

covered = conn.execute("""
    SELECT COUNT(*) FROM locations l
    JOIN risk_summary rs ON l.id = rs.location_id
""").fetchone()[0]
total = conn.execute("SELECT COUNT(*) FROM locations").fetchone()[0]
print(f"\n  Risk coverage: {covered:,} / {total:,} locations have scores")

sample = conn.execute("""
    SELECT l.name, l.state_code, rs.overall_score, rs.risk_category, rs.top_hazard_1
    FROM locations l JOIN risk_summary rs ON l.id = rs.location_id
    WHERE l.type = 'city' ORDER BY rs.overall_score DESC LIMIT 5
""").fetchall()

print("\n=== TOP 5 HIGHEST RISK CITIES ===")
for r in sample:
    print(f"  {r[0]}, {r[1]} — Score: {r[2]} ({r[3]}) — Top hazard: {r[4]}")

low = conn.execute("""
    SELECT l.name, l.state_code, rs.overall_score, rs.risk_category
    FROM locations l JOIN risk_summary rs ON l.id = rs.location_id
    WHERE l.type = 'city' ORDER BY rs.overall_score ASC LIMIT 5
""").fetchall()

print("\n=== TOP 5 LOWEST RISK CITIES ===")
for r in low:
    print(f"  {r[0]}, {r[1]} — Score: {r[2]} ({r[3]})")

zip_sample = conn.execute("""
    SELECT l.zip_code, l.city_name, l.state_code, rs.overall_score
    FROM locations l JOIN risk_summary rs ON l.id = rs.location_id
    WHERE l.type = 'zip' ORDER BY rs.overall_score DESC LIMIT 3
""").fetchall()
print("\n=== SAMPLE HIGH-RISK ZIP CODES ===")
for r in zip_sample:
    print(f"  ZIP {r[0]} ({r[1]}, {r[2]}) — Score: {r[3]}")

conn.close()
print("\nVerification complete.")
