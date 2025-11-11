#!/bin/bash

# AppShield PostgreSQL Migration Script
# Migrates from SQLite to PostgreSQL for enterprise deployment

set -e

echo "🚀 Starting AppShield PostgreSQL Migration..."

# Configuration
POSTGRES_HOST=${POSTGRES_HOST:-localhost}
POSTGRES_PORT=${POSTGRES_PORT:-5432}
POSTGRES_DB=${POSTGRES_DB:-appshield}
POSTGRES_USER=${POSTGRES_USER:-appshield}
POSTGRES_PASSWORD=${POSTGRES_PASSWORD:-appshield123}
SQLITE_DB_PATH=${SQLITE_DB_PATH:-"./data/appshield.db"}

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

echo_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

echo_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

echo_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if PostgreSQL is running
check_postgres() {
    echo_status "Checking PostgreSQL connection..."
    
    if ! command -v psql &> /dev/null; then
        echo_error "PostgreSQL client (psql) not found. Please install PostgreSQL."
        exit 1
    fi
    
    if ! PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U $POSTGRES_USER -d postgres -c '\q' 2>/dev/null; then
        echo_error "Cannot connect to PostgreSQL server at $POSTGRES_HOST:$POSTGRES_PORT"
        echo "Please ensure PostgreSQL is running and credentials are correct."
        exit 1
    fi
    
    echo_success "PostgreSQL connection verified"
}

# Create database and user if they don't exist
setup_database() {
    echo_status "Setting up AppShield database..."
    
    # Create database if it doesn't exist
    PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U postgres -c "CREATE DATABASE $POSTGRES_DB;" 2>/dev/null || echo_warning "Database $POSTGRES_DB already exists"
    
    # Create user if it doesn't exist
    PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U postgres -c "CREATE USER $POSTGRES_USER WITH PASSWORD '$POSTGRES_PASSWORD';" 2>/dev/null || echo_warning "User $POSTGRES_USER already exists"
    
    # Grant privileges
    PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE $POSTGRES_DB TO $POSTGRES_USER;"
    
    # Enable required extensions
    PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U $POSTGRES_USER -d $POSTGRES_DB -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";"
    
    echo_success "Database setup completed"
}

# Create tables and indexes
create_schema() {
    echo_status "Creating database schema..."
    
    PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U $POSTGRES_USER -d $POSTGRES_DB << 'EOF'

-- Security events table
CREATE TABLE IF NOT EXISTS security_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip INET NOT NULL,
    user_agent TEXT,
    method VARCHAR(10) NOT NULL,
    url TEXT NOT NULL,
    threat_type VARCHAR(50) NOT NULL,
    threat_score INTEGER NOT NULL,
    blocked BOOLEAN NOT NULL DEFAULT FALSE,
    rule TEXT,
    node_id VARCHAR(50) NOT NULL,
    session_id UUID,
    geo_country VARCHAR(3),
    geo_city VARCHAR(100),
    geo_region VARCHAR(100),
    metadata JSONB
);

-- Threat patterns table
CREATE TABLE IF NOT EXISTS threat_patterns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    pattern TEXT NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('regex', 'ml', 'signature')),
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by VARCHAR(100) NOT NULL,
    description TEXT,
    false_positive_rate DECIMAL(5,4)
);

-- WAF rules table
CREATE TABLE IF NOT EXISTS waf_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    condition TEXT NOT NULL,
    action VARCHAR(20) NOT NULL CHECK (action IN ('block', 'log', 'redirect')),
    priority INTEGER NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by VARCHAR(100) NOT NULL,
    description TEXT,
    tags TEXT[]
);

-- Sessions table
CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(255) NOT NULL UNIQUE,
    ip INET NOT NULL,
    user_agent TEXT,
    request_count INTEGER NOT NULL DEFAULT 0,
    threat_score INTEGER NOT NULL DEFAULT 0,
    is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
    first_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    geo_country VARCHAR(3),
    geo_city VARCHAR(100),
    expires_at TIMESTAMPTZ NOT NULL
);

-- Node health table
CREATE TABLE IF NOT EXISTS node_health (
    node_id VARCHAR(50) PRIMARY KEY,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    last_heartbeat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    cpu_usage DECIMAL(5,2),
    memory_usage DECIMAL(5,2),
    requests_per_second INTEGER,
    threat_detections_per_minute INTEGER,
    version VARCHAR(20),
    metadata JSONB
);

-- Analytics aggregates table
CREATE TABLE IF NOT EXISTS analytics_aggregates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_start TIMESTAMPTZ NOT NULL,
    period_end TIMESTAMPTZ NOT NULL,
    period_type VARCHAR(10) NOT NULL CHECK (period_type IN ('hour', 'day', 'week', 'month')),
    total_requests BIGINT NOT NULL DEFAULT 0,
    blocked_requests BIGINT NOT NULL DEFAULT 0,
    unique_ips INTEGER NOT NULL DEFAULT 0,
    top_threat_types JSONB,
    top_countries JSONB,
    avg_threat_score DECIMAL(5,2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Rate limiting table
CREATE TABLE IF NOT EXISTS rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier VARCHAR(255) NOT NULL,
    window_size INTEGER NOT NULL,
    max_requests INTEGER NOT NULL,
    current_count INTEGER NOT NULL DEFAULT 0,
    window_start TIMESTAMPTZ NOT NULL,
    reset_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(identifier, window_start)
);

-- Configuration table
CREATE TABLE IF NOT EXISTS configuration (
    key VARCHAR(255) PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by VARCHAR(100) NOT NULL
);

EOF

    echo_success "Database schema created"
}

# Create indexes for performance
create_indexes() {
    echo_status "Creating database indexes..."
    
    PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U $POSTGRES_USER -d $POSTGRES_DB << 'EOF'

-- Security events indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_timestamp ON security_events (timestamp);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_ip ON security_events (ip);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_threat_type ON security_events (threat_type);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_blocked ON security_events (blocked);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_node_id ON security_events (node_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_session_id ON security_events (session_id);

-- Sessions indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sessions_session_id ON sessions (session_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sessions_ip ON sessions (ip);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sessions_expires_at ON sessions (expires_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sessions_last_seen ON sessions (last_seen);

-- Rules indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_waf_rules_enabled ON waf_rules (enabled);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_waf_rules_priority ON waf_rules (priority);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_threat_patterns_enabled ON threat_patterns (enabled);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_threat_patterns_type ON threat_patterns (type);

-- Analytics indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_analytics_period ON analytics_aggregates (period_start, period_end, period_type);

-- Rate limiting indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_rate_limits_identifier ON rate_limits (identifier);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_rate_limits_reset_at ON rate_limits (reset_at);

EOF

    echo_success "Database indexes created"
}

# Migrate data from SQLite (if exists)
migrate_data() {
    if [ ! -f "$SQLITE_DB_PATH" ]; then
        echo_warning "SQLite database not found at $SQLITE_DB_PATH. Skipping data migration."
        return
    fi
    
    echo_status "Migrating data from SQLite to PostgreSQL..."
    
    # Check if sqlite3 is available
    if ! command -v sqlite3 &> /dev/null; then
        echo_warning "sqlite3 command not found. Skipping data migration."
        return
    fi
    
    # Create temporary SQL files
    TEMP_DIR=$(mktemp -d)
    
    # Export security events
    sqlite3 "$SQLITE_DB_PATH" << 'EOF' > "$TEMP_DIR/security_events.csv"
.mode csv
.headers on
SELECT 
    datetime(timestamp, 'unixepoch') as timestamp,
    ip,
    user_agent,
    method,
    url,
    threat_type,
    threat_score,
    blocked,
    rule,
    'sqlite-migration' as node_id,
    session_id,
    geo_country,
    geo_city,
    geo_region,
    metadata
FROM security_events;
EOF

    # Import security events
    if [ -s "$TEMP_DIR/security_events.csv" ]; then
        echo_status "Importing security events..."
        PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U $POSTGRES_USER -d $POSTGRES_DB -c "\COPY security_events(timestamp,ip,user_agent,method,url,threat_type,threat_score,blocked,rule,node_id,session_id,geo_country,geo_city,geo_region,metadata) FROM '$TEMP_DIR/security_events.csv' WITH CSV HEADER;"
    fi
    
    # Export and import WAF rules
    sqlite3 "$SQLITE_DB_PATH" << 'EOF' > "$TEMP_DIR/waf_rules.csv"
.mode csv
.headers on
SELECT 
    name,
    condition,
    action,
    priority,
    enabled,
    datetime(created_at, 'unixepoch') as created_at,
    datetime(updated_at, 'unixepoch') as updated_at,
    'admin' as created_by,
    description
FROM waf_rules;
EOF

    if [ -s "$TEMP_DIR/waf_rules.csv" ]; then
        echo_status "Importing WAF rules..."
        PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U $POSTGRES_USER -d $POSTGRES_DB -c "\COPY waf_rules(name,condition,action,priority,enabled,created_at,updated_at,created_by,description) FROM '$TEMP_DIR/waf_rules.csv' WITH CSV HEADER;"
    fi
    
    # Clean up
    rm -rf "$TEMP_DIR"
    
    echo_success "Data migration completed"
}

# Insert default configuration
insert_default_data() {
    echo_status "Inserting default configuration..."
    
    PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U $POSTGRES_USER -d $POSTGRES_DB << 'EOF'

-- Default WAF rules
INSERT INTO waf_rules (name, condition, action, priority, enabled, created_by, description) VALUES
('SQL Injection Detection', 'body LIKE ''%UNION%'' OR body LIKE ''%SELECT%'' OR body LIKE ''%DROP%''', 'block', 1, true, 'system', 'Basic SQL injection pattern detection'),
('XSS Prevention', 'body LIKE ''%<script%'' OR body LIKE ''%javascript:%'' OR body LIKE ''%onload=%''', 'block', 2, true, 'system', 'Cross-site scripting attack prevention'),
('Path Traversal', 'url LIKE ''%../%'' OR url LIKE ''%..\\%''', 'block', 3, true, 'system', 'Directory traversal attack prevention'),
('Large Request Body', 'content_length > 10485760', 'block', 4, true, 'system', 'Block requests larger than 10MB'),
('Suspicious User Agents', 'user_agent LIKE ''%sqlmap%'' OR user_agent LIKE ''%nmap%'' OR user_agent LIKE ''%nikto%''', 'log', 5, true, 'system', 'Log suspicious security scanner user agents')
ON CONFLICT (name) DO NOTHING;

-- Default threat patterns
INSERT INTO threat_patterns (name, pattern, type, severity, enabled, created_by, description) VALUES
('SQL Injection Pattern', 'UNION.*SELECT|DROP.*TABLE|INSERT.*INTO', 'regex', 'high', true, 'system', 'Common SQL injection patterns'),
('XSS Pattern', '<script[^>]*>.*?</script>|javascript:|on\w+\s*=', 'regex', 'medium', true, 'system', 'Cross-site scripting patterns'),
('Command Injection', ';.*?\||&&.*?\||`.*?`|\$\(.*?\)', 'regex', 'high', true, 'system', 'Command injection patterns'),
('LDAP Injection', '\*\)\(.*?\|\(.*?\&\(.*?\)', 'regex', 'medium', true, 'system', 'LDAP injection patterns'),
('XML Injection', '<!ENTITY.*?>|<!DOCTYPE.*?>', 'regex', 'medium', true, 'system', 'XML external entity patterns')
ON CONFLICT (name) DO NOTHING;

-- Default configuration
INSERT INTO configuration (key, value, description, updated_by) VALUES
('global_settings', '{"maxRequestSize": "10MB", "enableMLDetection": true, "geoBlockCountries": [], "rateLimitDefault": {"window": 60000, "max": 100}}', 'Global security settings', 'system'),
('ml_settings', '{"anomalyThreshold": 0.8, "enableBotDetection": true, "enableGeoBlocking": false, "threatIntelligenceEnabled": true}', 'Machine learning detection settings', 'system'),
('monitoring_settings', '{"enableMetrics": true, "logLevel": "info", "alertThresholds": {"errorRate": 0.05, "responseTime": 1000}}', 'Monitoring and alerting configuration', 'system')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();

EOF

    echo_success "Default configuration inserted"
}

# Optimize PostgreSQL settings
optimize_postgres() {
    echo_status "Applying PostgreSQL optimizations..."
    
    PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U $POSTGRES_USER -d $POSTGRES_DB << 'EOF'

-- Enable auto-vacuum for better performance
ALTER TABLE security_events SET (autovacuum_enabled = true, autovacuum_vacuum_scale_factor = 0.1);
ALTER TABLE sessions SET (autovacuum_enabled = true, autovacuum_vacuum_scale_factor = 0.2);

-- Set table statistics for better query planning
ALTER TABLE security_events ALTER COLUMN ip SET STATISTICS 1000;
ALTER TABLE security_events ALTER COLUMN threat_type SET STATISTICS 1000;
ALTER TABLE security_events ALTER COLUMN timestamp SET STATISTICS 1000;

-- Analyze tables for query optimizer
ANALYZE security_events;
ANALYZE waf_rules;
ANALYZE threat_patterns;
ANALYZE sessions;

EOF

    echo_success "PostgreSQL optimizations applied"
}

# Verify migration
verify_migration() {
    echo_status "Verifying migration..."
    
    # Check table counts
    local tables=("security_events" "waf_rules" "threat_patterns" "sessions" "configuration")
    
    for table in "${tables[@]}"; do
        local count=$(PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U $POSTGRES_USER -d $POSTGRES_DB -t -c "SELECT COUNT(*) FROM $table;")
        echo_status "Table $table: $count rows"
    done
    
    # Test basic functionality
    PGPASSWORD=$POSTGRES_PASSWORD psql -h $POSTGRES_HOST -p $POSTGRES_PORT -U $POSTGRES_USER -d $POSTGRES_DB -c "SELECT 'Migration verification successful' as status;" > /dev/null
    
    echo_success "Migration verification completed"
}

# Create backup of SQLite database
backup_sqlite() {
    if [ -f "$SQLITE_DB_PATH" ]; then
        local backup_path="${SQLITE_DB_PATH}.backup.$(date +%Y%m%d_%H%M%S)"
        cp "$SQLITE_DB_PATH" "$backup_path"
        echo_success "SQLite database backed up to: $backup_path"
    fi
}

# Generate connection string for applications
generate_connection_string() {
    echo_status "Generating connection configuration..."
    
    cat > "postgresql-config.env" << EOF
# PostgreSQL Configuration for AppShield
POSTGRES_HOST=$POSTGRES_HOST
POSTGRES_PORT=$POSTGRES_PORT
POSTGRES_DB=$POSTGRES_DB
POSTGRES_USER=$POSTGRES_USER
POSTGRES_PASSWORD=$POSTGRES_PASSWORD

# Connection string for applications
DATABASE_URL=postgresql://$POSTGRES_USER:$POSTGRES_PASSWORD@$POSTGRES_HOST:$POSTGRES_PORT/$POSTGRES_DB

# SSL configuration (recommended for production)
POSTGRES_SSL=false
POSTGRES_SSLMODE=prefer
EOF

    echo_success "Configuration saved to postgresql-config.env"
}

# Main migration process
main() {
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║                    AppShield PostgreSQL Migration            ║"
    echo "║              From SQLite to Enterprise PostgreSQL            ║"
    echo "╚══════════════════════════════════════════════════════════════╝"
    echo
    
    check_postgres
    backup_sqlite
    setup_database
    create_schema
    create_indexes
    migrate_data
    insert_default_data
    optimize_postgres
    verify_migration
    generate_connection_string
    
    echo
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║                     Migration Completed!                     ║"
    echo "╚══════════════════════════════════════════════════════════════╝"
    echo
    echo_success "PostgreSQL migration completed successfully!"
    echo_status "Database: $POSTGRES_HOST:$POSTGRES_PORT/$POSTGRES_DB"
    echo_status "Configuration saved to: postgresql-config.env"
    echo
    echo_warning "Next steps:"
    echo "1. Update your application configuration to use PostgreSQL"
    echo "2. Test the application with the new database"
    echo "3. Remove SQLite database file after verification"
    echo "4. Configure regular backups for PostgreSQL"
    echo
}

# Run main function
main "$@"