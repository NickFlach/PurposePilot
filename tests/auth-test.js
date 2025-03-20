import fetch from 'node-fetch';
import { CookieJar } from 'tough-cookie';
import { promisify } from 'util';
import fetchCookie from 'fetch-cookie';

const API_URL = 'http://localhost:5000'; // Update with your server URL

// Setup cookie jar to maintain session
const cookieJar = new CookieJar();
const fetchWithCookies = fetchCookie(fetch, cookieJar);

async function testAuth() {
  console.log('=== Authentication Test ===');
  
  // Test data
  const testUser = {
    username: 'testuser_' + Math.floor(Math.random() * 10000),
    displayName: 'Test User',
    email: `testuser${Math.floor(Math.random() * 10000)}@example.com`,
    password: 'Password123!',
    confirmPassword: 'Password123!'
  };
  
  console.log(`Using test username: ${testUser.username}`);
  console.log(`Using test email: ${testUser.email}`);
  
  try {
    // Step 1: Registration test
    console.log('\n1. Testing registration...');
    const { confirmPassword, ...registerData } = testUser;
    
    const registerResponse = await fetchWithCookies(`${API_URL}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(registerData)
    });
    
    console.log(`Registration Status: ${registerResponse.status}`);
    
    if (!registerResponse.ok) {
      const errorText = await registerResponse.text();
      console.error(`Registration failed: ${errorText}`);
      return;
    }
    
    const registeredUser = await registerResponse.json();
    console.log('Registration successful!');
    console.log(registeredUser);
    
    // Step 2: Test GET /api/user (should return user data)
    console.log('\n2. Testing user data retrieval...');
    
    const userResponse = await fetchWithCookies(`${API_URL}/api/user`);
    
    console.log(`User data Status: ${userResponse.status}`);
    
    if (!userResponse.ok) {
      const errorText = await userResponse.text();
      console.error(`User data retrieval failed: ${errorText}`);
      return;
    }
    
    const userData = await userResponse.json();
    console.log('User data retrieved successfully!');
    console.log(userData);
    
    // Step 3: Test logout
    console.log('\n3. Testing logout...');
    
    const logoutResponse = await fetchWithCookies(`${API_URL}/api/logout`, {
      method: 'POST'
    });
    
    console.log(`Logout Status: ${logoutResponse.status}`);
    
    if (!logoutResponse.ok) {
      const errorText = await logoutResponse.text();
      console.error(`Logout failed: ${errorText}`);
      return;
    }
    
    console.log('Logout successful!');
    
    // Step 4: Check if user is logged out by trying to get user data
    console.log('\n4. Checking if logout was effective...');
    
    const loggedOutResponse = await fetchWithCookies(`${API_URL}/api/user`);
    
    console.log(`Status after logout: ${loggedOutResponse.status}`);
    
    if (loggedOutResponse.status !== 401) {
      console.error('Expected 401 Unauthorized after logout, but got different status!');
      return;
    }
    
    console.log('Logout verification successful!');
    
    // Step 5: Test login with the created account
    console.log('\n5. Testing login...');
    
    const loginResponse = await fetch(`${API_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        username: testUser.username, 
        password: testUser.password 
      }),
      credentials: 'include'
    });
    
    console.log(`Login Status: ${loginResponse.status}`);
    
    if (!loginResponse.ok) {
      const errorText = await loginResponse.text();
      console.error(`Login failed: ${errorText}`);
      return;
    }
    
    const loginData = await loginResponse.json();
    console.log('Login successful!');
    console.log(loginData);
    
    // Step 6: Check if user is logged in by retrieving user data
    console.log('\n6. Verifying login by retrieving user data...');
    
    const verifyLoginResponse = await fetch(`${API_URL}/api/user`, {
      credentials: 'include'
    });
    
    console.log(`Verification Status: ${verifyLoginResponse.status}`);
    
    if (!verifyLoginResponse.ok) {
      const errorText = await verifyLoginResponse.text();
      console.error(`Login verification failed: ${errorText}`);
      return;
    }
    
    const verifyData = await verifyLoginResponse.json();
    console.log('Login verification successful!');
    console.log(verifyData);
    
    console.log('\n=== All Authentication Tests Passed ===');
  } catch (error) {
    console.error('Error during tests:', error);
  }
}

testAuth();

export {};