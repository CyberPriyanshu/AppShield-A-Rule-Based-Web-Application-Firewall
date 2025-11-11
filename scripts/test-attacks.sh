#!/bin/bash
# test-attacks.sh
# This script tests the WAF against various attack payloads
# 
# PREREQUISITES:
# - WAF proxy must be running on http://localhost:8088
# - Vulnerable app must be running on http://localhost:3001
#
# HOW TO RUN:
# chmod +x scripts/test-attacks.sh
# ./scripts/test-attacks.sh
#
# EXPECTED OUTPUT:
# Each attack should return HTTP 403 with blocked message
# Benign requests should return HTTP 200

echo "=== AppShield WAF Attack Testing Script ==="
echo ""
echo "Testing against: http://localhost:8088"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
PASS=0
FAIL=0

# Function to test attack
test_attack() {
  local name="$1"
  local url="$2"
  local expected_status="$3"
  
  echo -n "Testing: $name... "
  
  response=$(curl -s -o /dev/null -w "%{http_code}" "$url")
  
  if [ "$response" -eq "$expected_status" ]; then
    echo -e "${GREEN}PASS${NC} (HTTP $response)"
    ((PASS++))
  else
    echo -e "${RED}FAIL${NC} (Expected $expected_status, got $response)"
    ((FAIL++))
  fi
}

echo "=== 1. BENIGN REQUESTS (should return 200) ==="
test_attack "Benign GET request" "http://localhost:8088/api/test" 200
test_attack "Benign POST request" "http://localhost:8088/api/data" 200
echo ""

echo "=== 2. SQL INJECTION ATTACKS (should return 403) ==="
test_attack "SQLi - OR 1=1" "http://localhost:8088/api/test?id=1' OR '1'='1" 403
test_attack "SQLi - UNION SELECT" "http://localhost:8088/api/test?id=1 UNION SELECT * FROM users--" 403
test_attack "SQLi - DROP TABLE" "http://localhost:8088/api/test?q='; DROP TABLE users--" 403
test_attack "SQLi - Comment bypass" "http://localhost:8088/api/test?id=1'/**/OR/**/1=1--" 403
echo ""

echo "=== 3. XSS ATTACKS (should return 403) ==="
test_attack "XSS - Script tag" "http://localhost:8088/api/test?comment=<script>alert('XSS')</script>" 403
test_attack "XSS - IMG onerror" "http://localhost:8088/api/test?comment=<img src=x onerror=alert(1)>" 403
test_attack "XSS - javascript:" "http://localhost:8088/api/test?url=javascript:alert(1)" 403
test_attack "XSS - event handler" "http://localhost:8088/api/test?html=<body onload=alert(1)>" 403
echo ""

echo "=== 4. PATH TRAVERSAL ATTACKS (should return 403) ==="
test_attack "Path Traversal - ../" "http://localhost:8088/api/test?file=../../etc/passwd" 403
test_attack "Path Traversal - encoded" "http://localhost:8088/api/test?file=%2e%2e%2f%2e%2e%2fetc%2fpasswd" 403
test_attack "Path Traversal - backslash" "http://localhost:8088/api/test?file=..\\..\\windows\\system32" 403
echo ""

echo "=== 5. COMMAND INJECTION ATTACKS (should return 403) ==="
test_attack "Command Injection - semicolon" "http://localhost:8088/api/test?cmd=ls;cat /etc/passwd" 403
test_attack "Command Injection - pipe" "http://localhost:8088/api/test?cmd=ls | cat /etc/passwd" 403
test_attack "Command Injection - backticks" "http://localhost:8088/api/test?cmd=\`cat /etc/passwd\`" 403
echo ""

echo "========================================="
echo -e "Results: ${GREEN}${PASS} PASSED${NC}, ${RED}${FAIL} FAILED${NC}"
echo ""

if [ $FAIL -eq 0 ]; then
  echo -e "${GREEN}✓ ALL TESTS PASSED${NC}"
  echo "Phase A Functional Requirements: VERIFIED"
  exit 0
else
  echo -e "${RED}✗ SOME TESTS FAILED${NC}"
  echo "Please check WAF configuration and rule engine"
  exit 1
fi
