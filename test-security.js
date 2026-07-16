#!/usr/bin/env node

/**
 * Security & API Testing Suite
 * Tests all endpoints for security vulnerabilities and correctness
 *
 * Usage: node test-security.js
 */

const http = require("http");

const BASE_URL = "http://localhost:3000";
let testResults = [];
let authToken = null;
let businessData = null;

// Color codes for console output
const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
};

function log(message, color = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function makeRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        "Content-Type": "application/json",
      },
    };

    if (authToken) {
      options.headers.Authorization = `Bearer ${authToken}`;
    }

    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: parsed,
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: data,
          });
        }
      });
    });

    req.on("error", reject);

    if (body) {
      req.write(JSON.stringify(body));
    }

    req.end();
  });
}

function addResult(testName, passed, message = "") {
  testResults.push({
    name: testName,
    passed,
    message,
  });
  const icon = passed ? "✅" : "❌";
  const msgText = message ? ` - ${message}` : "";
  log(`${icon} ${testName}${msgText}`, passed ? "green" : "red");
}

// Tests
async function runTests() {
  log("\n🔐 SECURITY & API TESTING SUITE\n", "cyan");

  // Test 1: Health check
  log("=== Health Check ===", "blue");
  try {
    const res = await makeRequest("GET", "/health");
    addResult("Server health", res.status === 200, `Status: ${res.status}`);
  } catch (e) {
    addResult("Server health", false, "Connection failed");
    log("Cannot connect to server. Make sure it's running on port 3000", "red");
    process.exit(1);
  }

  // Test 2: Invalid registration (missing fields)
  log("\n=== Registration Security Tests ===", "blue");
  const res1 = await makeRequest("POST", "/api/auth/register", {});
  addResult(
    "Missing fields validation",
    res1.status === 400,
    `Status: ${res1.status}`,
  );

  // Test 3: Invalid email format
  const res2 = await makeRequest("POST", "/api/auth/register", {
    email: "invalid-email",
    password: "password123",
    name: "Test User",
  });
  addResult(
    "Invalid email format",
    res2.status === 400 && res2.body.error.includes("Invalid email"),
    `Status: ${res2.status}`,
  );

  // Test 4: Weak password (too short)
  const res3 = await makeRequest("POST", "/api/auth/register", {
    email: "test@example.com",
    password: "pass",
    name: "Test User",
  });
  addResult(
    "Weak password validation",
    res3.status === 400 && res3.body.error.includes("Password"),
    `Status: ${res3.status}`,
  );

  // Test 5: Invalid name (too short)
  const res4 = await makeRequest("POST", "/api/auth/register", {
    email: "test@example.com",
    password: "password123",
    name: "A",
  });
  addResult(
    "Invalid name validation",
    res4.status === 400 && res4.body.error.includes("name"),
    `Status: ${res4.status}`,
  );

  // Test 6: Successful registration
  log("\n=== Valid Registration ===", "blue");
  const uniqueEmail = `test-${Date.now()}@example.com`;
  const res5 = await makeRequest("POST", "/api/auth/register", {
    email: uniqueEmail,
    password: "SecurePassword123",
    name: "Test Business",
  });

  // Check if response contains sensitive data
  if (res5.body.business) {
    const hasSensitiveData =
      res5.body.business.password_hash || res5.body.business.api_key;
    addResult(
      "No sensitive data in registration response",
      !hasSensitiveData && res5.status === 201,
      `Status: ${res5.status}, Has password_hash: ${!!res5.body.business.password_hash}, Has api_key: ${!!res5.body.business.api_key}`,
    );
  } else {
    addResult(
      "Registration response format",
      res5.status === 201,
      `Status: ${res5.status}`,
    );
  }

  if (res5.status === 201) {
    businessData = res5.body.business;
  }

  // Test 7: Duplicate email registration
  const res6 = await makeRequest("POST", "/api/auth/register", {
    email: uniqueEmail,
    password: "password456",
    name: "Another Business",
  });
  addResult(
    "Duplicate email prevention",
    res6.status === 409,
    `Status: ${res6.status}`,
  );

  // Test 8: Login tests
  log("\n=== Login Security Tests ===", "blue");

  // Test 8a: Login with wrong password
  const res7 = await makeRequest("POST", "/api/auth/login", {
    email: uniqueEmail,
    password: "WrongPassword",
  });
  addResult(
    "Login with wrong password",
    res7.status === 401 && res7.body.error === "Invalid credentials",
    `Status: ${res7.status}`,
  );

  // Test 8b: Login with non-existent user
  const res8 = await makeRequest("POST", "/api/auth/login", {
    email: "nonexistent@example.com",
    password: "password123",
  });
  addResult(
    "Login with non-existent user (brute-force protection)",
    res8.status === 401 && res8.body.error === res7.body.error,
    `Status: ${res8.status}, Same error: ${res7.body.error === res8.body.error}`,
  );

  // Test 8c: Invalid email format in login
  const res9 = await makeRequest("POST", "/api/auth/login", {
    email: "invalid@",
    password: "password123",
  });
  addResult(
    "Login with invalid email format",
    res9.status === 400,
    `Status: ${res9.status}`,
  );

  // Test 8d: Successful login
  const res10 = await makeRequest("POST", "/api/auth/login", {
    email: uniqueEmail,
    password: "SecurePassword123",
  });

  if (res10.status === 200 && res10.body.token) {
    authToken = res10.body.token;
    const hasSensitiveData =
      res10.body.business.password_hash || res10.body.business.api_key;
    addResult(
      "Successful login",
      res10.status === 200 && !!authToken,
      `Status: ${res10.status}`,
    );
    addResult(
      "No sensitive data in login response",
      !hasSensitiveData,
      `Has password_hash: ${!!res10.body.business.password_hash}, Has api_key: ${!!res10.body.business.api_key}`,
    );
  } else {
    addResult("Successful login", false, `Status: ${res10.status}`);
  }

  // Test 9: Protected routes
  log("\n=== Protected Routes Tests ===", "blue");

  // Test 9a: GET /me without token
  const res11 = await makeRequest("GET", "/api/auth/me");
  authToken = null; // Clear token temporarily
  const res11NoAuth = await makeRequest("GET", "/api/auth/me");
  authToken = res10.body.token; // Restore token
  addResult(
    "Protected route without token",
    res11NoAuth.status === 401,
    `Status: ${res11NoAuth.status}`,
  );

  // Test 9b: GET /me with token
  if (authToken) {
    const res12 = await makeRequest("GET", "/api/auth/me");
    const hasSensitiveData = res12.body.password_hash || res12.body.api_key;
    addResult(
      "GET /me returns user data",
      res12.status === 200 && res12.body.email === uniqueEmail,
      `Status: ${res12.status}`,
    );
    addResult(
      "No sensitive data in /me response",
      !hasSensitiveData,
      `Has password_hash: ${!!res12.body.password_hash}, Has api_key: ${!!res12.body.api_key}`,
    );
  }

  // Test 10: Bot creation tests
  log("\n=== Bot Creation Security Tests ===", "blue");

  if (authToken) {
    // Test 10a: Missing fields
    const res13 = await makeRequest("POST", "/api/bots", {});
    addResult(
      "Bot creation missing fields",
      res13.status === 400,
      `Status: ${res13.status}`,
    );

    // Test 10b: Invalid telegram token
    const res14 = await makeRequest("POST", "/api/bots", {
      telegramToken: "invalid-token",
      botName: "Test Bot",
    });
    addResult(
      "Bot creation with invalid token format",
      res14.status === 400,
      `Status: ${res14.status}`,
    );

    // Test 10c: Invalid bot name (too short)
    const res15 = await makeRequest("POST", "/api/bots", {
      telegramToken: "123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZ",
      botName: "A",
    });
    addResult(
      "Bot creation with invalid name",
      res15.status === 400,
      `Status: ${res15.status}`,
    );

    // Test 10d: Valid bot creation
    const res16 = await makeRequest("POST", "/api/bots", {
      telegramToken: `${Date.now()}:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefg`,
      botName: "Test Bot Name",
      description: "<script>alert('xss')</script>",
    });

    addResult(
      "Valid bot creation",
      res16.status === 201,
      `Status: ${res16.status}`,
    );

    // Test 10e: Duplicate token prevention
    if (res16.status === 201) {
      const res17 = await makeRequest("POST", "/api/bots", {
        telegramToken: `${Date.now()}:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefg`,
        botName: "Another Bot",
      });
      addResult(
        "Duplicate telegram token prevention",
        res17.status === 409,
        `Status: ${res17.status}`,
      );
    }
  }

  // Test 11: Database error handling
  log("\n=== Database Error Handling ===", "blue");
  const res18 = await makeRequest("GET", "/api/bots");
  const isDatabaseError = res18.status === 503 || res18.status === 200;
  addResult(
    "Database error returns 503 or success",
    isDatabaseError,
    `Status: ${res18.status}`,
  );

  // Print summary
  log("\n=== TEST SUMMARY ===\n", "cyan");
  const passed = testResults.filter((r) => r.passed).length;
  const total = testResults.length;
  const percentage = Math.round((passed / total) * 100);

  log(
    `Passed: ${passed}/${total} (${percentage}%)`,
    percentage === 100 ? "green" : "yellow",
  );

  if (percentage === 100) {
    log("\n✅ ALL TESTS PASSED!\n", "green");
  } else {
    log(`\n⚠️  ${total - passed} tests failed\n`, "yellow");
  }

  // Print detailed results
  log("Detailed Results:\n", "blue");
  testResults.forEach((result) => {
    const icon = result.passed ? "✅" : "❌";
    const color = result.passed ? "green" : "red";
    log(`${icon} ${result.name}`, color);
    if (result.message) {
      log(`   ${result.message}`, color);
    }
  });
}

// Run tests
runTests().catch((err) => {
  log(`\nTest runner error: ${err.message}`, "red");
  process.exit(1);
});
