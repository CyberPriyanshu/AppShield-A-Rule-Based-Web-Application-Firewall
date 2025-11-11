# PostgreSQL Migration Guide - SQLite to PostgreSQL

## ✅ **MIGRATION COMPLETED!**

Your AppShield WAF project has been configured to use **PostgreSQL (pgAdmin4)** instead of SQLite.

---

## 📋 **Step-by-Step Setup Instructions**

### **Step 1: Install PostgreSQL (if not already installed)**

1. Download PostgreSQL from: https://www.postgresql.org/download/
2. During installation:
   - Remember your **postgres** user password (you'll need this!)
   - Keep default port: **5432**
   - Install pgAdmin4 when prompted

### **Step 2: Create Database in pgAdmin4**

1. Open **pgAdmin4**
2. Expand **Servers** → **PostgreSQL** → **Databases**
3. Right-click **Databases** → **Create** → **Database**
4. Enter database name: **`appshield_waf`**
5. Click **Save**

### **Step 3: Update Database Connection**

Open these two files and update the password:

**File 1:** `d:\capstone project\apps\waf-proxy\.env`

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD_HERE@localhost:5432/appshield_waf?schema=public"
```

**File 2:** `d:\capstone project\packages\rule-engine\.env`

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD_HERE@localhost:5432/appshield_waf?schema=public"
```

Replace `YOUR_PASSWORD_HERE` with your PostgreSQL password!

### **Step 4: Install PostgreSQL Dependencies**

Open PowerShell and run:

```powershell
cd "d:\capstone project"

# Install pg dependency
cd apps/waf-proxy
npm install pg --save

cd ../..
cd packages/rule-engine
npm install pg --save

cd ../..
```

### **Step 5: Run Database Migration**

```powershell
cd "d:\capstone project\apps\waf-proxy"

# Generate Prisma client
npm run db:generate

# Create database tables
npm run db:migrate

# Seed initial rules (15 security rules)
npm run db:seed
```

### **Step 6: Verify Setup**

```powershell
# Start services
cd "d:\capstone project"
.\start-all-services.ps1
```

---

## 🔍 **Verification Steps**

### **Check Database in pgAdmin4:**

1. Open pgAdmin4
2. Navigate: **Servers** → **PostgreSQL** → **Databases** → **appshield_waf** → **Schemas** → **public** → **Tables**
3. You should see:
   - ✅ `WafEvent` (stores attack logs)
   - ✅ `WafRule` (stores security rules)
   - ✅ `_prisma_migrations` (migration history)

### **Verify Data:**

Right-click `WafRule` → **View/Edit Data** → **All Rows**

You should see 15 security rules including:
- sql-injection-or-statement
- xss-script-tag
- path-traversal-basic
- command-injection
- etc.

---

## 🎯 **What Changed?**

### **Before (SQLite):**
```
Database: dev.db file (local file system)
Location: d:\capstone project\infra\db\dev.db
```

### **After (PostgreSQL):**
```
Database: PostgreSQL server (pgAdmin4)
Location: localhost:5432/appshield_waf
Management: Full SQL server capabilities
```

---

## ✨ **Benefits of PostgreSQL:**

✅ **Better Performance** - Optimized for concurrent connections  
✅ **Professional Grade** - Industry-standard database  
✅ **Better Tools** - pgAdmin4 for easy management  
✅ **Scalability** - Can handle millions of records  
✅ **ACID Compliance** - Data integrity guaranteed  
✅ **Advanced Features** - Full SQL support, triggers, stored procedures  

---

## 🚀 **Quick Start Commands**

```powershell
# After completing Steps 1-5 above:

# Start all services
cd "d:\capstone project"
.\start-all-services.ps1

# Perform test attack
Invoke-WebRequest "http://127.0.0.1:8088/proxy/api/users?id=' OR 1=1 --" -ErrorAction SilentlyContinue

# View in pgAdmin4:
# WafEvent table should now have the blocked attack logged!
```

---

## 📊 **Database Schema**

### **WafEvent Table (Attack Logs):**
```sql
- id (UUID, Primary Key)
- ts (Timestamp)
- request_id (String)
- src_ip (IP Address)
- method (HTTP Method)
- path (URL Path)
- matched_rules (Triggered Rules)
- action (blocked/allowed)
- status_code (HTTP Status)
- latency_ms (Response Time)
```

### **WafRule Table (Security Rules):**
```sql
- id (String, Primary Key)
- description (Rule Description)
- target (request_body, request_path, etc.)
- fields (JSON Array)
- pattern (Regex Pattern)
- action (block/log)
- priority (Integer 1-10)
- enabled (Boolean)
- createdAt (Timestamp)
- updatedAt (Timestamp)
```

---

## 🐛 **Troubleshooting**

### **Error: "Can't reach database server"**

**Solution:**
1. Check PostgreSQL is running:
   ```powershell
   Get-Service -Name postgresql*
   ```
2. If not running, start it:
   ```powershell
   Start-Service postgresql-x64-16  # or your version
   ```

### **Error: "Password authentication failed"**

**Solution:**
- Double-check your password in `.env` files
- Try connecting in pgAdmin4 first to verify credentials

### **Error: "Database does not exist"**

**Solution:**
- Make sure you created `appshield_waf` database in pgAdmin4
- Database name is case-sensitive!

### **Error: "Port 5432 already in use"**

**Solution:**
- Another PostgreSQL instance is running
- Check your PostgreSQL port in pgAdmin4
- Update `.env` files with correct port

---

## 🎓 **For Your College Demonstration**

**Tell your professor:**

> "I migrated the project from SQLite to PostgreSQL for better scalability and professional-grade database management. All attack logs and security rules are now stored in a PostgreSQL database managed through pgAdmin4, which provides advanced querying, better performance, and industry-standard database capabilities."

**Show in pgAdmin4:**
1. Live attack logs appearing in `WafEvent` table
2. 15 security rules in `WafRule` table
3. Query capabilities: `SELECT * FROM "WafEvent" WHERE action = 'block' ORDER BY ts DESC LIMIT 10;`

---

## 📞 **Need Help?**

If you encounter any issues during migration:

1. Check PostgreSQL service is running
2. Verify database `appshield_waf` exists in pgAdmin4
3. Confirm password in `.env` files is correct
4. Run `npm run db:migrate` again
5. Check connection: `npx prisma studio` (opens database browser)

---

**Your project is now using PostgreSQL! 🎉**
