# PostgreSQL Database Configuration - pgAdmin4

## Current Configuration

All database connections in this project are configured to use **pgAdmin4 PostgreSQL** with the following settings:

### Connection Details
- **Host:** localhost
- **Port:** 5432
- **Username:** postgres
- **Password:** sql123
- **Main Database:** appshield_waf
- **Test Database:** appshield_test
- **Schema:** public

### Connection String
```
postgresql://postgres:sql123@localhost:5432/appshield_waf?schema=public
```

## Configuration Files

All three configuration files use the **same pgAdmin4 connection**:

### 1. Root `.env` (d:\capstone project\.env)
```env
DATABASE_URL="postgresql://postgres:sql123@localhost:5432/appshield_waf?schema=public"
TEST_DATABASE_URL="postgresql://postgres:sql123@localhost:5432/appshield_test?schema=public"
PRISMA_ENABLE_TRACING=false
```

### 2. WAF Proxy `.env` (apps/waf-proxy/.env)
```env
DATABASE_URL="postgresql://postgres:sql123@localhost:5432/appshield_waf?schema=public"
```

### 3. Rule Engine `.env` (packages/rule-engine/.env)
```env
DATABASE_URL="postgresql://postgres:sql123@localhost:5432/appshield_waf?schema=public"
```

## Prisma Schema Configuration

Both Prisma schema files are configured for PostgreSQL:

### apps/waf-proxy/prisma/schema.prisma
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

### packages/rule-engine/prisma/schema.prisma
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

## Verification

To verify the database connection is working:

```powershell
# 1. Check if PostgreSQL is running in pgAdmin4
# Open pgAdmin4 and ensure the server is connected

# 2. Verify database exists
# In pgAdmin4, check if 'appshield_waf' database exists

# 3. Test connection from project
cd apps/waf-proxy
npx prisma db pull

# 4. Run migrations (if needed)
npx prisma migrate deploy

# 5. Check connection
npx prisma studio
```

## Setting Up Databases in pgAdmin4

### 1. Create Main Database
```sql
-- In pgAdmin4, run this SQL in Query Tool
CREATE DATABASE appshield_waf
    WITH 
    OWNER = postgres
    ENCODING = 'UTF8'
    CONNECTION LIMIT = -1;
```

### 2. Create Test Database
```sql
-- In pgAdmin4, run this SQL in Query Tool
CREATE DATABASE appshield_test
    WITH 
    OWNER = postgres
    ENCODING = 'UTF8'
    CONNECTION LIMIT = -1;
```

### 3. Run Prisma Migrations
```powershell
# Navigate to waf-proxy
cd apps/waf-proxy

# Push schema to database
npx prisma db push

# Or run migrations
npx prisma migrate deploy
```

## Running Tests with pgAdmin4

Now that all configurations use pgAdmin4 PostgreSQL, you can run tests:

```powershell
# Set environment variables (already in .env files)
$env:DATABASE_URL="postgresql://postgres:sql123@localhost:5432/appshield_waf?schema=public"
$env:TEST_DATABASE_URL="postgresql://postgres:sql123@localhost:5432/appshield_test?schema=public"
$env:PRISMA_ENABLE_TRACING="false"

# Run placeholder tests (no database needed)
npm run test -- --testPathPatterns="placeholder"

# Run unit tests (requires database)
npm run test:unit

# Run integration tests
cd tests
npm run test:integration

# Run E2E tests
npm run test:e2e
```

## Troubleshooting

### Issue: "ECONNREFUSED" or connection refused
**Solution:** Ensure PostgreSQL is running in pgAdmin4
- Open pgAdmin4
- Right-click on PostgreSQL server
- Check if server is connected
- If not, click "Connect Server"

### Issue: "database does not exist"
**Solution:** Create the databases using the SQL commands above in pgAdmin4

### Issue: "password authentication failed"
**Solution:** Verify the password is `sql123` in pgAdmin4
- Right-click PostgreSQL server → Properties → Connection tab
- Check the password

### Issue: "relation does not exist"
**Solution:** Run Prisma migrations
```powershell
cd apps/waf-proxy
npx prisma db push
```

## Summary

✅ All database connections now use **pgAdmin4 PostgreSQL**
✅ Connection string: `postgresql://postgres:sql123@localhost:5432/appshield_waf?schema=public`
✅ No SQLite references remaining
✅ Consistent configuration across all files
✅ Ready for testing and development

## Important Notes

⚠️ **Security Warning:** The password `sql123` is stored in plain text for development. 
For production:
1. Use environment variables
2. Use strong passwords
3. Never commit real credentials to version control
4. Consider using connection pooling services
