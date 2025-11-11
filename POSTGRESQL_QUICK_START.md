# 🚀 PostgreSQL Quick Start Guide

## ✅ What's Already Done

Your project has been **fully configured** for PostgreSQL! Here's what changed:

### 📝 Configuration Files Updated:
- ✅ `apps/waf-proxy/prisma/schema.prisma` → PostgreSQL provider
- ✅ `packages/rule-engine/prisma/schema.prisma` → PostgreSQL provider  
- ✅ `apps/waf-proxy/.env` → PostgreSQL connection string
- ✅ `packages/rule-engine/.env` → PostgreSQL connection string
- ✅ `apps/waf-proxy/package.json` → Database management scripts added

### 🎯 Database Details:
```
Database Name: appshield_waf
Host: localhost
Port: 5432
Default User: postgres
Default Password: admin (⚠️ change if your password is different)
```

---

## 🏃 Quick Start (3 Steps)

### **Step 1: Create Database in pgAdmin4**

1. Open **pgAdmin4**
2. Expand **Servers** → **PostgreSQL**
3. Right-click **Databases** → **Create** → **Database**
4. Enter name: `appshield_waf`
5. Click **Save**

### **Step 2: Run Automated Setup**

Open PowerShell in your project directory and run:

```powershell
cd "d:\capstone project"
.\setup-postgresql.ps1
```

**What it does:**
- ✅ Prompts for your PostgreSQL password
- ✅ Updates all connection strings
- ✅ Installs required `pg` npm package
- ✅ Generates Prisma client
- ✅ Creates database tables (WafEvent, WafRule)
- ✅ Seeds 15 security rules

### **Step 3: Verify in pgAdmin4**

1. In pgAdmin4, expand: `Databases` → `appshield_waf` → `Schemas` → `public` → `Tables`
2. You should see:
   - ✅ `WafEvent` (stores attack logs)
   - ✅ `WafRule` (stores security rules)
   - ✅ `_prisma_migrations` (migration history)

3. Check rules loaded:
   - Right-click `WafRule` → **View/Edit Data** → **All Rows**
   - Should see 15 security rules

---

## 🧪 Test Your Setup

### Start Services:
```powershell
.\start-all-services.ps1
```

### Perform Test Attack:
```powershell
# SQL Injection attempt
Invoke-WebRequest "http://127.0.0.1:8088/proxy/api/users?id=' OR 1=1 --"
```

### Verify in pgAdmin4:
1. Right-click `WafEvent` → **View/Edit Data** → **All Rows**
2. You should see the blocked attack logged with:
   - Timestamp
   - Attack type (sql_injection)
   - Request path
   - Matched rule

### Verify in Dashboard:
1. Open browser: http://localhost:3000
2. **Dashboard page** → Should show blocked attacks count
3. **Logs page** → Should display attack details
4. **Alerts page** → Should show security alerts

**🎉 Success!** All data is now stored in PostgreSQL instead of SQLite!

---

## 🛠️ Troubleshooting

### ❌ "Can't reach database server"
**Solution:**
```powershell
# Check if PostgreSQL is running
Get-Service -Name postgresql*

# If stopped, start it
Start-Service postgresql-x64-16
```

### ❌ "Password authentication failed"
**Solution:**
1. Verify your PostgreSQL password in pgAdmin4
2. Update both `.env` files manually:
   - `apps/waf-proxy/.env`
   - `packages/rule-engine/.env`
3. Change `admin` to your actual password in:
   ```
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/appshield_waf?schema=public"
   ```
4. Re-run setup: `.\setup-postgresql.ps1`

### ❌ Migration fails
**Solution:**
```powershell
cd "d:\capstone project\apps\waf-proxy"

# Reset migrations
Remove-Item -Path "prisma/migrations" -Recurse -Force

# Re-run migration
npx prisma migrate dev --name init

# Re-seed rules
npm run db:seed
```

---

## 📊 Database Management Commands

Run these from `d:\capstone project\apps\waf-proxy\`:

```powershell
# View database in GUI browser
npm run db:studio

# Create new migration
npm run db:migrate

# Seed/reset rules
npm run db:seed

# Generate Prisma client (after schema changes)
npm run db:generate
```

---

## 🎓 For College Demonstration

### **Show Your Professor:**

1. **pgAdmin4 Interface:**
   - Show live database with real tables
   - Display WafRule table with 15 security rules
   - Show WafEvent table (initially empty)

2. **Live Attack Demonstration:**
   - Run test attacks (SQL injection, XSS, path traversal)
   - Refresh WafEvent table in pgAdmin4
   - Show attack logs appearing in real-time

3. **Dashboard Integration:**
   - Show dashboard displaying data from PostgreSQL
   - Logs page showing attack details
   - Alerts showing security notifications

4. **Professional Database:**
   - Explain: "Using PostgreSQL instead of SQLite for production-grade reliability"
   - Mention: "Industry-standard database used by major companies"
   - Highlight: "pgAdmin4 for professional database management"

---

## 🔍 What Changed from SQLite?

### **Before (SQLite):**
```
❌ File-based database (dev.db)
❌ Limited concurrent connections
❌ Basic SQLite browser tools
❌ Single file storage
```

### **After (PostgreSQL):**
```
✅ Server-based database
✅ Unlimited concurrent connections
✅ Professional pgAdmin4 interface
✅ Scalable architecture
✅ Industry-standard SQL database
✅ Better performance
✅ ACID compliance
✅ Advanced querying capabilities
```

---

## 📋 Database Schema

### **WafEvent Table** (Attack Logs)
```sql
- id: String (UUID)
- timestamp: DateTime
- clientIp: String
- method: String (GET, POST, etc.)
- requestPath: String
- matched_rule_id: String
- action: String (block/allow)
- threat_type: String (sql_injection, xss, etc.)
- threat_level: String (low/medium/high/critical)
- request_headers: String (JSON)
- request_body: String (JSON)
- response_status: Integer
```

### **WafRule Table** (Security Rules)
```sql
- id: String (rule identifier)
- description: String (rule description)
- target: String (request_query, request_body, etc.)
- fields: String (fields to check)
- pattern: String (regex pattern)
- action: String (block/allow)
- priority: Integer (1-10)
- enabled: Boolean
- createdAt: DateTime
- updatedAt: DateTime
```

---

## ✅ Verification Checklist

Before demonstrating to your professor:

- [ ] PostgreSQL service is running
- [ ] Database `appshield_waf` exists in pgAdmin4
- [ ] Tables created: WafEvent, WafRule
- [ ] 15 security rules loaded in WafRule table
- [ ] All services start successfully (`.\start-all-services.ps1`)
- [ ] Test attack blocked and logged
- [ ] Attack appears in pgAdmin4 WafEvent table
- [ ] Dashboard shows data from PostgreSQL
- [ ] Logs page displays attack details
- [ ] No errors in terminal/console

---

## 🆘 Need More Help?

- **Detailed Guide:** See `POSTGRESQL_MIGRATION_GUIDE.md`
- **Setup Script:** Run `.\setup-postgresql.ps1`
- **Database Management:** Use pgAdmin4 interface

**Your PostgreSQL setup is ready to go! Just follow the 3 quick steps above.** 🚀
