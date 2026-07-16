#!/bin/bash

# Security Testing Script for Bot SaaS Platform
# Tests API endpoints for vulnerabilities and correctness

BASE_URL="http://localhost:3000"
RESULTS=()
TOKEN=""
EMAIL=""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_header() {
    echo -e "\n${BLUE}=== $1 ===${NC}\n"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
    RESULTS+=("✅ $1")
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
    RESULTS+=("❌ $1")
}

print_info() {
    echo -e "${YELLOW}ℹ️  $1${NC}"
}

# Test 1: Health check
print_header "1. Health Check"
RESPONSE=$(curl -s -X GET "$BASE_URL/health")
if echo "$RESPONSE" | grep -q "ok"; then
    print_success "Server is responding"
else
    print_error "Server health check failed"
    echo "Make sure server is running on port 3000"
    exit 1
fi

# Test 2: Registration with invalid data
print_header "2. Registration Validation Tests"

# Missing fields
RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
    -H "Content-Type: application/json" \
    -d '{}')
if echo "$RESPONSE" | grep -q "error"; then
    print_success "Missing fields validation"
else
    print_error "Missing fields should return error"
fi

# Invalid email
RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
    -H "Content-Type: application/json" \
    -d '{"email":"invalid-email","password":"password123","name":"Test"}')
if echo "$RESPONSE" | grep -q "Invalid email"; then
    print_success "Invalid email format rejected"
else
    print_error "Invalid email should be rejected"
fi

# Weak password
RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"pass","name":"Test"}')
if echo "$RESPONSE" | grep -q "Password"; then
    print_success "Weak password rejected"
else
    print_error "Weak password should be rejected"
fi

# Invalid name (too short)
RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"password123","name":"A"}')
if echo "$RESPONSE" | grep -q "name"; then
    print_success "Invalid name length rejected"
else
    print_error "Invalid name should be rejected"
fi

# XSS attempt in name
RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"password123","name":"<script>alert(1)</script>"}')
if echo "$RESPONSE" | grep -q "Invalid\|name"; then
    print_success "XSS attempt in registration rejected or sanitized"
else
    print_error "XSS attempt should be handled"
fi

# Test 3: Successful registration
print_header "3. Valid Registration"
TIMESTAMP=$(date +%s%N)
EMAIL="test-$TIMESTAMP@example.com"

RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"SecurePassword123\",\"name\":\"Test Business\"}")

if echo "$RESPONSE" | grep -q "password_hash"; then
    print_error "Response contains password_hash (sensitive data leak)"
else
    print_success "No password_hash in registration response"
fi

if echo "$RESPONSE" | grep -q "api_key"; then
    print_error "Response contains api_key (sensitive data leak)"
else
    print_success "No api_key in registration response"
fi

if echo "$RESPONSE" | grep -q "token"; then
    TOKEN=$(echo "$RESPONSE" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    if [ ! -z "$TOKEN" ]; then
        print_success "Registration successful with token"
    fi
else
    print_info "No token in registration response (expected if auto-login not implemented)"
fi

# Test 4: Duplicate registration
print_header "4. Duplicate Prevention"
RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"password456\",\"name\":\"Another\"}")

if echo "$RESPONSE" | grep -q "409\|already"; then
    print_success "Duplicate email prevented"
else
    print_info "Response: $RESPONSE"
fi

# Test 5: Login tests
print_header "5. Login Security Tests"

# Login with wrong password
RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"WrongPassword\"}")

WRONG_PASS_ERROR=$(echo "$RESPONSE" | grep -o '"error":"[^"]*"')
if echo "$RESPONSE" | grep -q "Invalid credentials"; then
    print_success "Wrong password returns 'Invalid credentials'"
else
    print_error "Wrong password error message should be generic"
fi

# Login with non-existent user
RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"nonexistent@example.com","password":"password123"}')

USER_NOT_FOUND_ERROR=$(echo "$RESPONSE" | grep -o '"error":"[^"]*"')
if [ "$WRONG_PASS_ERROR" = "$USER_NOT_FOUND_ERROR" ]; then
    print_success "Brute-force protection: same error for wrong password and non-existent user"
else
    print_error "Error messages should be identical (brute-force protection)"
    print_info "Wrong password: $WRONG_PASS_ERROR"
    print_info "Non-existent: $USER_NOT_FOUND_ERROR"
fi

# Successful login
print_header "6. Successful Login"
RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"SecurePassword123\"}")

if echo "$RESPONSE" | grep -q "token"; then
    TOKEN=$(echo "$RESPONSE" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    print_success "Login successful, token received"
else
    print_error "Login failed - no token in response"
fi

if echo "$RESPONSE" | grep -q "password_hash"; then
    print_error "Response contains password_hash (sensitive data leak)"
else
    print_success "No password_hash in login response"
fi

if echo "$RESPONSE" | grep -q "api_key"; then
    print_error "Response contains api_key (sensitive data leak)"
else
    print_success "No api_key in login response"
fi

# Test 7: Protected routes
print_header "7. Protected Routes"

# Without token
RESPONSE=$(curl -s -X GET "$BASE_URL/api/auth/me")
if echo "$RESPONSE" | grep -q "401\|unauthorized"; then
    print_success "Protected route denies unauthenticated access"
else
    print_info "Response: $RESPONSE"
fi

# With token
if [ ! -z "$TOKEN" ]; then
    RESPONSE=$(curl -s -X GET "$BASE_URL/api/auth/me" \
        -H "Authorization: Bearer $TOKEN")
    
    if echo "$RESPONSE" | grep -q "$EMAIL"; then
        print_success "Authenticated request returns user data"
    fi
    
    if echo "$RESPONSE" | grep -q "password_hash"; then
        print_error "GET /me response contains password_hash"
    else
        print_success "GET /me response doesn't contain password_hash"
    fi
fi

# Test 8: Bot creation
print_header "8. Bot Creation Security"

if [ ! -z "$TOKEN" ]; then
    # Invalid token format
    RESPONSE=$(curl -s -X POST "$BASE_URL/api/bots" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $TOKEN" \
        -d '{"telegramToken":"invalid","botName":"Test"}')
    
    if echo "$RESPONSE" | grep -q "error"; then
        print_success "Invalid Telegram token rejected"
    fi
    
    # Invalid name (too short)
    RESPONSE=$(curl -s -X POST "$BASE_URL/api/bots" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $TOKEN" \
        -d '{"telegramToken":"123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefg","botName":"A"}')
    
    if echo "$RESPONSE" | grep -q "error"; then
        print_success "Invalid bot name rejected"
    fi
    
    # Valid bot creation
    BOT_TOKEN="$TIMESTAMP:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijk"
    RESPONSE=$(curl -s -X POST "$BASE_URL/api/bots" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $TOKEN" \
        -d "{\"telegramToken\":\"$BOT_TOKEN\",\"botName\":\"Test Bot\",\"description\":\"<script>alert('xss')</script>\"}")
    
    if echo "$RESPONSE" | grep -q "created\|201"; then
        print_success "Bot created successfully"
    else
        print_info "Response: $RESPONSE"
    fi
fi

# Test 9: Summary
print_header "SECURITY TEST SUMMARY"

PASSED=0
FAILED=0

for result in "${RESULTS[@]}"; do
    echo "$result"
    if echo "$result" | grep -q "✅"; then
        ((PASSED++))
    else
        ((FAILED++))
    fi
done

TOTAL=$((PASSED + FAILED))
PERCENTAGE=$((PASSED * 100 / TOTAL))

echo -e "\n${BLUE}Results: $PASSED/$TOTAL passed ($PERCENTAGE%)${NC}"

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✅ All security tests passed!${NC}"
else
    echo -e "${YELLOW}⚠️  $FAILED tests need attention${NC}"
fi
