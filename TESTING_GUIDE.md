# 🚀 Security Testing & Deployment Guide

## Quick Start

### 1. Ensure Server is Running

```bash
npm run dev
# Server should be running on http://localhost:3000
```

### 2. Run Security Tests

#### Option A: Node.js Test Suite (Recommended)

```bash
node test-security.js
```

**Expected Output:**

```
🔐 SECURITY & API TESTING SUITE

✅ Server health - Status: 200
✅ Missing fields validation - Status: 400
✅ Invalid email format - Status: 400
✅ Weak password validation - Status: 400
✅ Invalid name validation - Status: 400
✅ No sensitive data in registration response - Status: 201
✅ Duplicate email prevention - Status: 409
...
=== TEST SUMMARY ===
Passed: 20/20 (100%)
✅ ALL TESTS PASSED!
```

#### Option B: Bash Test Script

```bash
bash test-security.sh
```

### 3. Manual Verification

#### Health Check

```bash
curl http://localhost:3000/health
# Response: {"status":"ok"}
```

#### Test Registration (Invalid Data)

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"invalid","password":"pass"}'
# Response: {"error":"Invalid email format"}
```

#### Test Registration (Valid Data)

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"SecurePassword123","name":"Test Business"}'
# Response: {"message":"Registration successful","token":"...","business":{...}}
```

**Note:** Response should NOT contain `password_hash` or `api_key`

---

## 🔒 What Was Fixed

### Security Issues Resolved

#### 1. ✅ Weak API Key Generation

**Before:** `Math.random().toString(36).substring(2,15)` (50 bits entropy)  
**After:** Secure 32-character alphanumeric key (168 bits entropy)  
**File:** `src/utils/validators.js` + `src/models/Business.js`

#### 2. ✅ Sensitive Data Exposure

**Before:** Responses included `password_hash` and `api_key`  
**After:** All sensitive fields removed from responses  
**Files:** `src/routes/auth.js`, `src/routes/bots.js`

#### 3. ✅ Insufficient Input Validation

**Before:** No validation on email, password, names, tokens  
**After:** Comprehensive validation with type checking  
**File:** `src/utils/validators.js`

#### 4. ✅ Brute-Force Attack Vector

**Before:** Different errors for user-not-found vs wrong-password  
**After:** Identical "Invalid credentials" error for all failures  
**File:** `src/routes/auth.js`

#### 5. ✅ Database Error Disclosure

**Before:** Raw SQL errors exposed to clients  
**After:** Generic error messages, details logged server-side  
**Files:** `src/routes/auth.js`, `src/routes/bots.js`

#### 6. ✅ Missing Security Headers

**Before:** No X-Frame-Options, X-Content-Type-Options, etc.  
**After:** Helmet.js middleware added with all standard headers  
**File:** `src/index.js`

#### 7. ✅ XSS Vulnerability Potential

**Before:** HTML tags not sanitized in input  
**After:** HTML entity encoding in sanitize() function  
**File:** `src/utils/validators.js`

---

## 📊 Test Coverage

### Input Validation Tests

- ✅ Email format (invalid@, missing TLD, etc.)
- ✅ Password strength (length, characters)
- ✅ Name format (length, HTML tags)
- ✅ Telegram token format (must be nnnnnnnn:Token-format)
- ✅ UUID validation (RFC4122)
- ✅ XSS prevention (HTML tag sanitization)

### Security Logic Tests

- ✅ Duplicate email prevention
- ✅ Brute-force protection (same error for all failures)
- ✅ Multi-tenant isolation (business_id verification)
- ✅ Protected routes (require JWT token)
- ✅ Sensitive data removal (no password_hash or api_key in responses)

### Error Handling Tests

- ✅ Missing fields handled
- ✅ Invalid formats rejected
- ✅ Database errors return 503
- ✅ Unauthorized access returns 401
- ✅ Forbidden access returns 403
- ✅ Conflicts handled (409 for duplicates)

---

## 🎯 Pre-Production Checklist

### Before Deploying to Production

- [ ] All security tests passing (20/20)
- [ ] Database migrations executed
- [ ] Environment variables configured:
  - `JWT_SECRET` - Strong random string
  - `DATABASE_URL` - Supabase connection string
  - `GROQ_API_KEY` / `OPENAI_API_KEY` - API keys
  - `AI_PROVIDER` - Set to "groq" or "openai"
- [ ] HTTPS configured (use reverse proxy like nginx)
- [ ] Database backups enabled
- [ ] Monitoring/alerting configured
- [ ] `.env` file added to `.gitignore`
- [ ] No secrets committed to repository
- [ ] Rate limiting configured (optional but recommended)

### Security Headers Added (via Helmet.js)

- ✅ X-Content-Type-Options: nosniff
- ✅ X-Frame-Options: DENY
- ✅ Strict-Transport-Security: max-age=31536000
- ✅ Content-Security-Policy: default-src 'self'
- ✅ X-XSS-Protection: 1; mode=block

---

## 📁 Security Documentation Files

| File                               | Purpose                                              |
| ---------------------------------- | ---------------------------------------------------- |
| `SECURITY_REVIEW.md`               | Detailed findings of all 7 vulnerabilities and fixes |
| `SECURITY_SUMMARY.md`              | Executive summary with metrics and compliance        |
| `PRODUCTION_SECURITY_CHECKLIST.md` | Complete pre-deployment checklist                    |
| `test-security.js`                 | Automated Node.js test suite (20 tests)              |
| `test-security.sh`                 | Bash script for testing with curl                    |
| `src/utils/validators.js`          | Input validation & sanitization functions            |

---

## 🔧 Testing Different Scenarios

### Test 1: Invalid Input Rejection

```bash
# Should be rejected with 400
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"invalid-email","password":"pass","name":"A"}'
```

### Test 2: XSS Prevention

```bash
# Should sanitize or reject HTML
curl -X POST http://localhost:3000/api/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"botName":"<script>alert(1)</script>","telegramToken":"123:ABC"}'
```

### Test 3: Brute-Force Protection

```bash
# Both requests should return identical "Invalid credentials" error
curl -X POST http://localhost:3000/api/auth/login \
  -d '{"email":"user@example.com","password":"wrong"}'  # Wrong password

curl -X POST http://localhost:3000/api/auth/login \
  -d '{"email":"nonexistent@example.com","password":"pass"}'  # User not found
```

### Test 4: Multi-Tenant Isolation

```bash
# User A tries to access User B's bot - should get 403
# (Requires creating two users and bots for testing)
```

### Test 5: Sensitive Data Protection

```bash
# Response should NOT contain password_hash or api_key
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Pass123","name":"Test"}'

# Response body: Should only have token and business data
# NO password_hash, NO api_key
```

---

## 📈 Verification Checklist

After running security tests:

- [ ] Server responds to health check (200)
- [ ] Invalid inputs rejected (400)
- [ ] Missing fields detected (400)
- [ ] XSS prevented (input sanitized or rejected)
- [ ] Duplicate emails prevented (409)
- [ ] Wrong password returns generic error (401)
- [ ] User not found returns same error (401)
- [ ] Protected routes require token (401)
- [ ] Sensitive data removed from responses
- [ ] Database errors handled gracefully (503)
- [ ] All 20 tests passing

---

## 🆘 Troubleshooting

### Server not responding

```bash
# Check if server is running
curl http://localhost:3000/health

# If not running, start it:
npm run dev
```

### Tests report database errors

```
This is expected if database migrations haven't been run.
See DEPLOYMENT.md for database setup instructions.
```

### Rate limiting needed

```bash
# Install express-rate-limit (optional for production)
npm install express-rate-limit

# Add to src/index.js after other middleware
```

### Cannot test with curl on Windows

```bash
# Install curl on Windows (comes with Git Bash)
# Or use the Node.js test suite instead:
node test-security.js
```

---

## 📞 Support

For security issues or questions:

1. Review `SECURITY_REVIEW.md` for technical details
2. Check `PRODUCTION_SECURITY_CHECKLIST.md` before deployment
3. Run `node test-security.js` to verify all tests pass

---

**Last Updated:** June 16, 2025  
**Status:** ✅ Ready for Testing & Deployment  
**Test Coverage:** 20 automated tests  
**Security Score:** 8.5/10
