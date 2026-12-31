// Simple test script to verify authentication flow
const axios = require('axios');

// Configure axios
axios.defaults.baseURL = 'http://localhost:5001';

async function testAuth() {
  try {
    console.log('Testing authentication flow...');
    
    // First, try to access a protected endpoint without token
    console.log('\n1. Testing access without token:');
    try {
      const response1 = await axios.get('/api/user/get-all-approved-doctors');
      console.log('❌ Unexpected success without token');
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Correctly rejected without token');
      } else {
        console.log('❌ Unexpected error:', error.message);
      }
    }
    
    // Login to get a token
    console.log('\n2. Logging in to get token:');
    try {
      const loginResponse = await axios.post('/api/user/login', {
        email: 'admin@example.com',
        password: 'admin123'
      });
      
      if (loginResponse.data.success) {
        console.log('✅ Login successful');
        const token = loginResponse.data.data;
        console.log('Token:', token.substring(0, 20) + '...');
        
        // Try to access a protected endpoint with token
        console.log('\n3. Testing access with token:');
        try {
          const response2 = await axios.get('/api/user/get-all-approved-doctors', {
            headers: {
              Authorization: `Bearer ${token}`
            }
          });
          
          if (response2.data.success) {
            console.log('✅ Successfully accessed protected endpoint');
            console.log('Doctors count:', response2.data.data.length);
          } else {
            console.log('❌ Failed to access protected endpoint');
          }
        } catch (error) {
          console.log('❌ Error accessing protected endpoint:', error.message);
        }
      } else {
        console.log('❌ Login failed:', loginResponse.data.message);
      }
    } catch (error) {
      console.log('❌ Login error:', error.message);
    }
  } catch (error) {
    console.log('❌ Test error:', error.message);
  }
}

testAuth();