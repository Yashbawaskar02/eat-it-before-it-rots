import axios from 'axios';

const API_URL = 'http://localhost:5000/api';
let cookie = '';
let accessToken = '';

const api = axios.create({
  baseURL: API_URL,
  validateStatus: () => true // Prevent axios from throwing on 4xx/5xx
});

// Helper to pass the cookie manually since axios doesn't store cookies automatically in Node
api.interceptors.request.use(config => {
  if (cookie) {
    config.headers.Cookie = cookie;
  }
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(response => {
  const setCookie = response.headers['set-cookie'];
  if (setCookie) {
    cookie = setCookie[0].split(';')[0];
  }
  return response;
});

async function runTests() {
  console.log('--- Starting Backend API Tests ---');
  const uniqueId = Date.now();
  const email = `testuser_${uniqueId}@example.com`;
  const password = 'Password123!';

  try {
    // 1. Register User
    console.log(`\n1. Registering user ${email}...`);
    let res = await api.post('/auth/register', {
      name: 'Test User',
      email,
      password
    });
    if (res.status === 201) console.log('✅ Registration successful');
    else console.error('❌ Registration failed:', res.data);

    // 2. Login
    console.log('\n2. Logging in...');
    res = await api.post('/auth/login', { email, password });
    if (res.status === 200) {
      console.log('✅ Login successful');
      accessToken = res.data.accessToken;
      console.log('Access Token acquired.');
    } else {
      console.error('❌ Login failed:', res.data);
      return;
    }

    // 3. Add Pantry Item
    console.log('\n3. Adding a Pantry Item...');
    res = await api.post('/pantry', {
      name: 'Test Milk',
      brand: 'Dairy Co',
      category: 'Dairy',
      location: 'Fridge',
      quantity: 1,
      unit: 'L',
      expiryDate: new Date(Date.now() + 86400000 * 3).toISOString() // 3 days from now
    });
    let itemId;
    if (res.status === 201) {
      console.log('✅ Item added successfully');
      itemId = res.data.id;
    } else {
      console.error('❌ Failed to add item:', res.data);
    }

    // 4. Get Pantry Stats
    console.log('\n4. Fetching Pantry Stats...');
    res = await api.get('/pantry/stats');
    if (res.status === 200) {
      console.log('✅ Stats fetched successfully:');
      console.log('Total Items:', res.data.totalItems);
      console.log('Expiring Soon:', res.data.expiringSoon);
    } else {
      console.error('❌ Failed to fetch stats:', res.data);
    }

    // 5. Test Refresh Token
    console.log('\n5. Testing Refresh Token...');
    accessToken = ''; // clear token to test refresh
    res = await api.post('/auth/refresh');
    if (res.status === 200) {
      console.log('✅ Token refreshed successfully via cookie');
      accessToken = res.data.accessToken;
    } else {
      console.error('❌ Token refresh failed:', res.data);
    }

    // 6. Delete Pantry Item
    if (itemId) {
      console.log('\n6. Deleting Pantry Item...');
      res = await api.delete(`/pantry/${itemId}`);
      if (res.status === 200) console.log('✅ Item deleted');
      else console.error('❌ Failed to delete item:', res.data);
    }

    // 7. Logout
    console.log('\n7. Logging out...');
    res = await api.post('/auth/logout');
    if (res.status === 200) console.log('✅ Logout successful');
    else console.error('❌ Logout failed:', res.data);

    console.log('\n--- All Tests Completed ---');

  } catch (error) {
    console.error('\n❌ Unexpected error during testing:', error);
  }
}

runTests();
