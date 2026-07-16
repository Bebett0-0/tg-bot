# 🔒 Production Security Checklist

Before deploying to production, ensure all items are completed.

## 📋 Pre-Deployment Security Checklist

### Environment & Infrastructure

- [ ] **HTTPS Only** - All traffic must be encrypted with valid SSL/TLS certificate
  - Use Let's Encrypt for free certificates
  - Configure auto-renewal
  - Test with SSL Labs (https://www.ssllabs.com/ssltest/)

- [ ] **Environment Variables** - All sensitive data in `.env` file
  - `JWT_SECRET` - Generate strong secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
  - `DATABASE_URL` - Never hardcoded
  - `GROQ_API_KEY` / `OPENAI_API_KEY` - Stored securely
  - `.env` added to `.gitignore`

- [ ] **Firewall Rules** - Restrict access
  - Only allow port 443 (HTTPS)
  - Only allow port 80 for HTTP→HTTPS redirect
  - Restrict database access to application server only

- [ ] **DDoS Protection** - Use CDN or DDoS mitigation service
  - Cloudflare, AWS Shield, or similar
  - Rate limiting enabled

### Database Security

- [ ] **Database Backup**
  - Automated daily backups
  - Test restore process
  - Store backups in separate secure location

- [ ] **Database Access Control**
  - Use strong database password (30+ chars, mixed case, numbers, symbols)
  - Connection pool configured properly
  - Connection SSL/TLS enabled
  - SQL injection protection verified (using parameterized queries)

- [ ] **Row Level Security (RLS)** - Supabase RLS policies
  - Verify all tables have RLS enabled
  - Test policies with different users
  - Document policy logic

- [ ] **Encryption at Rest**
  - Database encryption enabled
  - Backup encryption enabled

### Application Security

#### Dependencies

- [ ] **Audit Dependencies**

  ```bash
  npm audit
  # Fix all HIGH and CRITICAL vulnerabilities
  npm audit fix
  ```

- [ ] **Keep Dependencies Updated**
  - Set up automated dependency updates (Dependabot)
  - Review and test updates regularly
  - Use tools like `npm-check-updates`

- [ ] **Security Headers Middleware** - Add Helmet.js
  ```bash
  npm install helmet@^7.0.0
  ```
  ```javascript
  const helmet = require("helmet");
  app.use(helmet());
  ```

#### API Security

- [ ] **Rate Limiting** - Prevent brute-force and DDoS

  ```bash
  npm install express-rate-limit
  ```

  - Login attempts: 5 per 15 minutes per IP
  - API endpoints: 100 per 15 minutes per user
  - Registration: 3 per hour per IP

- [ ] **CORS Configuration**
  - Only allow trusted domains
  - Don't use `*` in production
  - Specify allowed headers and methods

- [ ] **Request Size Limiting**
  - JSON payload limit: 1MB
  - URL parameter limit
  - Prevent buffer overflow attacks

- [ ] **Input Validation** - ✅ ALREADY IMPLEMENTED
  - Verify all validators are applied
  - Test boundary conditions
  - Test with malicious input

- [ ] **Output Sanitization** - ✅ ALREADY IMPLEMENTED
  - No sensitive data in responses
  - HTML entities encoded
  - No stack traces in error messages

#### Authentication & Authorization

- [ ] **JWT Best Practices**
  - Token expiration: 30 days ✅
  - Refresh token mechanism (optional but recommended)
  - Secure token storage on frontend (NOT localStorage for sensitive apps)
  - Algorithm: `HS256` or better

- [ ] **Password Policy**
  - Minimum 8 characters (currently 6) - CONSIDER INCREASING
  - Require complexity (uppercase, lowercase, number, symbol)
  - Hash algorithm: bcryptjs ✅
  - Salt rounds: 10+ ✅

- [ ] **Multi-Tenant Isolation** - ✅ VERIFIED
  - All queries include business_id filter
  - No data leakage between tenants
  - Test with multiple users accessing different businesses

- [ ] **API Key Security** - ✅ IMPROVED
  - Secure generation (32 chars alphanumeric)
  - Key rotation mechanism
  - Monitor key usage
  - Ability to revoke keys

- [ ] **2FA Support** (Optional but recommended)
  - Time-based OTP (TOTP)
  - SMS OTP
  - WebAuthn/FIDO2

#### Error Handling & Logging

- [ ] **Error Handling**
  - No stack traces in responses ✅
  - Generic error messages
  - Proper HTTP status codes
  - Errors logged server-side

- [ ] **Logging**
  - Use structured logging (e.g., winston, pino)
  - Log all security events:
    - Login attempts (success/failure)
    - Failed authentication
    - Unauthorized access attempts
    - Administrative actions
  - Log retention: 90 days minimum
  - Don't log sensitive data (passwords, tokens, API keys)

- [ ] **Monitoring & Alerting**
  - Monitor for suspicious patterns:
    - Multiple failed login attempts
    - Unusual API usage
    - Database connection errors
  - Alert on critical events

#### Sensitive Data Protection

- [ ] **Data at Rest**
  - Encrypt sensitive fields in database
  - Database encryption enabled
  - Backup encryption enabled

- [ ] **Data in Transit**
  - HTTPS for all communication ✅ (after deployment)
  - Don't transmit sensitive data in URLs
  - Use POST for sensitive operations

- [ ] **Data Handling**
  - Never log passwords, tokens, API keys
  - Clear sensitive data after use
  - Implement data retention policies
  - GDPR compliance (if applicable)

### Frontend Security

- [ ] **CSRF Protection**
  - Use CSRF tokens for state-changing operations
  - Or use SameSite cookie attribute

- [ ] **Content Security Policy (CSP)**
  - Prevent inline scripts
  - Prevent external script injection
  - Implemented with Helmet.js

- [ ] **XSS Protection** - ✅ IMPLEMENTED
  - Output encoding
  - Input sanitization
  - HTTPOnly cookies for tokens

- [ ] **Token Storage**
  - Use HTTPOnly cookies (recommended)
  - Or secure in-memory storage with refresh tokens
  - Never localStorage for sensitive apps

- [ ] **Dependency Scanning**
  ```bash
  npm audit
  npm outdated
  ```

### Telegram Bot Security

- [ ] **Token Security**
  - Never commit token to repository
  - Rotate token if compromised
  - Use environment variables
  - Validate token format before using

- [ ] **Message Validation**
  - Validate Telegram webhook signature
  - Verify updates come from Telegram

- [ ] **Rate Limiting**
  - Respect Telegram rate limits
  - Implement exponential backoff for retries

### Third-Party Integrations

- [ ] **API Key Management**
  - Store in environment variables
  - Rotate keys regularly
  - Monitor usage
  - Revoke unused keys

- [ ] **Groq/OpenAI Integration**
  - Monitor API usage
  - Set spending limits
  - Validate responses
  - Rate limiting

### Deployment

- [ ] **Server Hardening**
  - Disable unnecessary services
  - Apply security patches
  - Configure firewall
  - Intrusion detection

- [ ] **Process Manager**
  - Use PM2 or systemd (not nodemon in production)
  - Enable auto-restart
  - Monitor process health
  - Capture logs

- [ ] **Configuration**
  - Node.js security best practices
  - Memory limits set appropriately
  - CPU limits set appropriately

- [ ] **Testing**
  - Run security test suite: `node test-security.js`
  - Run manual penetration testing
  - OWASP Top 10 verification

### Documentation

- [ ] **Security Documentation**
  - Update SECURITY_REVIEW.md with production notes
  - Document security procedures
  - Create incident response plan
  - Create recovery procedures

- [ ] **API Documentation**
  - Document authentication method
  - Document rate limits
  - Document error codes
  - Document security considerations

## 🧪 Security Testing

### Automated Tests

```bash
# Run security test suite
node test-security.js

# Or bash version
bash test-security.sh

# Audit dependencies
npm audit

# Check for vulnerable packages
npm audit --omit=dev
```

### Manual Testing Scenarios

#### 1. Brute Force Protection

```bash
# Attempt multiple failed logins
for i in {1..10}; do
  curl -X POST http://localhost:3000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"wrong"}'
done
```

#### 2. SQL Injection Attempt

```bash
# Should be prevented by Supabase parameterized queries
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test\"; DROP TABLE businesses; --@example.com","password":"password123","name":"Test"}'
```

#### 3. XSS Attempt in Bot Name

```bash
curl -X POST http://localhost:3000/api/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"botName":"<img src=x onerror=alert(1)>","telegramToken":"123:ABC"}'
```

#### 4. Multi-Tenant Data Isolation

```bash
# Create bot as user A, attempt to access as user B
# Verify 403 Forbidden response
```

## 📊 Security Metrics

### Track These Metrics

- [ ] Failed login attempts per user/IP
- [ ] API error rate
- [ ] Database error rate
- [ ] Unauthorized access attempts
- [ ] Token generation rate
- [ ] Rate limit violations

### Performance Security

- [ ] Response time < 500ms (ensure no slowness = no enumeration)
- [ ] CPU usage under control
- [ ] Memory usage stable

## 🔄 Ongoing Security

### Regular Maintenance

- [ ] **Weekly**: Check monitoring alerts
- [ ] **Monthly**: Review security logs
- [ ] **Quarterly**: Dependency updates and audit
- [ ] **Quarterly**: Security review
- [ ] **Annually**: Full penetration test

### Incident Response Plan

1. Detect incident (automated alerts, manual report)
2. Isolate affected systems
3. Investigate and determine scope
4. Notify affected users if needed
5. Fix the vulnerability
6. Deploy fix
7. Verify fix
8. Document lessons learned

### Security Updates

- [ ] Monitor security advisories for dependencies
- [ ] Subscribe to Node.js security updates
- [ ] Subscribe to Telegram Bot API updates
- [ ] Subscribe to Supabase security updates

## ✅ Sign-Off

- [ ] All checklist items reviewed
- [ ] Security team approval
- [ ] Legal/Compliance review
- [ ] Ready for production deployment

**Approved by:** ******\_\_\_******  
**Date:** ******\_\_\_******  
**Version:** 1.0

---

## 📚 References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express.js Security](https://expressjs.com/en/advanced/best-practice-security.html)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
- [Telegram Bot API Security](https://core.telegram.org/bots/api#security-recommendations)

---

**Last Updated:** 2026-06-16  
**Status:** Ready for Production Deployment
