"""
Export SQLite data to SQL files for Cloudflare D1 import.

Usage:
  python scripts/export_to_d1.py

This generates:
  d1_import/01_locations.sql
  d1_import/02_risk_summary.sql

Then import to D1:
  npx wrangler d1 execute climateriskcheck --file=scripts/00_create_schema.sql --remote
  npx wrangler d1 execute climateriskcheck --file=d1_import/01_locations.sql --remote
  npx wrangler d1 execute climateriskcheck --file=d1_import/02_risk_summary.sql --remote
"""

import sqlite3
import os
import re

DB_PATH = "db/climateriskcheck.db"
OUT_DIR = "d1_import"
BATCH_SIZE = 500  # D1 handles up to 1000 statements per execution


def escape(val):
    if val is None:
        return "NULL"
    if isinstance(val, (int, float)):
        return str(val)
    return "'" + str(val).replace("'", "''") + "'"


def write_table(conn, table: str, out_path: str):
    cursor = conn.execute(f"SELECT * FROM {table}")
    cols = [d[0] for d in cursor.description]
    col_list = ", ".join(cols)
    rows = cursor.fetchall()

    os.makedirs(OUT_DIR, exist_ok=True)
    count = 0

    with open(out_path, "w", encoding="utf-8") as f:
        f.write(f"-- {table}: {len(rows)} rows\n")
        batch = []
        for row in rows:
            vals = ", ".join(escape(v) for v in row)
            batch.append(f"INSERT OR IGNORE INTO {table} ({col_list}) VALUES ({vals});")
            if len(batch) >= BATCH_SIZE:
                f.write("\n".join(batch) + "\n")
                batch = []
                count += BATCH_SIZE

        if batch:
            f.write("\n".join(batch) + "\n")
            count += len(batch)

    print(f"  {table}: {len(rows)} rows → {out_path}")


def main():
    if not os.path.exists(DB_PATH):
        print(f"ERROR: DB not found at {DB_PATH}")
        return

    conn = sqlite3.connect(DB_PATH)

    print("Exporting tables for Cloudflare D1...")
    write_table(conn, "locations", f"{OUT_DIR}/01_locations.sql")
    write_table(conn, "risk_summary", f"{OUT_DIR}/02_risk_summary.sql")

    conn.close()

    print(f"\nDone! Files written to {OUT_DIR}/")
    print("\nNext steps:")
    print("  1. npx wrangler d1 create climateriskcheck")
    print("  2. Update database_id in wrangler.toml with the returned ID")
    print("  3. npx wrangler d1 execute climateriskcheck --file=scripts/00_create_schema.sql --remote")
    print("  4. npx wrangler d1 execute climateriskcheck --file=d1_import/01_locations.sql --remote")
    print("  5. npx wrangler d1 execute climateriskcheck --file=d1_import/02_risk_summary.sql --remote")
    print("  6. npm run build && npx wrangler pages deploy dist")


if __name__ == "__main__":
    main()
