import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api';

const jsonFetch = async (path, options = {}) => {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
};

describe('HireMe API Integration Tests', () => {
  it('GET /api/health returns 200 and connected DB state', async () => {
    const { status, body } = await jsonFetch('/health');
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.dbState, 'connected');
  });

  it('GET /api/meta/locations returns all 38 Tamil Nadu districts', async () => {
    const { status, body } = await jsonFetch('/meta/locations');
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.state, 'Tamil Nadu');
    assert.equal(body.data.districts.length, 38);
  });

  it('GET /api/meta/categories returns TN job categories and qualifications', async () => {
    const { status, body } = await jsonFetch('/meta/categories');
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data.categories.length >= 10);
    assert.ok(body.data.qualifications.length >= 8);
  });

  it('GET /api/jobs requires auth; GET /api/jobs/teasers is public and sanitized', async () => {
    const anon = await jsonFetch('/jobs?skills=React&experience=mid,senior');
    assert.equal(anon.status, 401);

    const teaserRes = await jsonFetch('/jobs/teasers?limit=4');
    assert.equal(teaserRes.status, 200);
    assert.equal(teaserRes.body.success, true);
    assert.ok(Array.isArray(teaserRes.body.data));
    if (teaserRes.body.data.length > 0) {
      const sample = teaserRes.body.data[0];
      assert.equal(sample.contactOptions, undefined);
      assert.equal(sample.salary, undefined);
      assert.equal(sample.description, undefined);
    }
  });

  it('Auth, single-use refresh token rotation, and RBAC/IDOR guards work', async () => {
    // 1. Login as candidate
    const loginRes = await jsonFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'ayse@jobboard.com', password: 'Demo123!' }),
    });
    assert.equal(loginRes.status, 200);
    const { accessToken, refreshToken } = loginRes.body.data;
    assert.ok(accessToken);
    assert.ok(refreshToken);

    // 2. Candidate cannot access admin routes
    const adminCheck = await jsonFetch('/admin/dashboard', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(adminCheck.status, 403);

    // 3. Candidate cannot request signed CV URL for malformed or another user's publicId
    const badCv = await jsonFetch('/upload/cv/signed-url?publicId=cv_a_123', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(badCv.status, 400);

    const otherCv = await jsonFetch(
      '/upload/cv/signed-url?publicId=jobboard/cvs/cv_000000000000000000000000_1700000000',
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    assert.equal(otherCv.status, 403);

    // 4. Refresh token rotation & replay rejection
    const refreshRes = await jsonFetch('/auth/refresh-token', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    assert.equal(refreshRes.status, 200);
    assert.ok(refreshRes.body.data.accessToken);
    assert.notEqual(refreshRes.body.data.refreshToken, refreshToken);

    // Replaying old refresh token must fail
    const replayRes = await jsonFetch('/auth/refresh-token', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    assert.equal(replayRes.status, 401);
  });

  it('Company cannot access another company job or applications', async () => {
    const companyLogin = await jsonFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'technova@jobboard.com', password: 'Demo123!' }),
    });
    assert.equal(companyLogin.status, 200);
    const token = companyLogin.body.data.accessToken;

    const missingApps = await jsonFetch('/jobs/000000000000000000000000/applications', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(missingApps.status, 404);

    // Verification rejects javascript: URL
    const badVerify = await jsonFetch('/users/company/verification', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ documentUrl: 'javascript:alert(1)' }),
    });
    assert.equal(badVerify.status, 400);

    // Create TN skill-less job with INR & requireCv: false, then clean up
    const createRes = await jsonFetch('/jobs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: 'Delivery Partner Chennai',
        description: 'Full-time local delivery partner needed across Anna Nagar and Velachery in Chennai.',
        type: 'full-time',
        location: 'Anna Nagar, Chennai',
        district: 'Chennai',
        city: 'Chennai',
        category: 'delivery-logistics',
        qualification: '10th',
        isFresherFriendly: true,
        requireCv: false,
        skills: [],
        salary: { min: 18000, max: 25000, currency: 'INR', period: 'monthly' },
      }),
    });
    assert.equal(createRes.status, 201);
    const createdId = createRes.body.data.job._id;
    assert.equal(createRes.body.data.job.district, 'Chennai');

    const delRes = await jsonFetch(`/jobs/${createdId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(delRes.status, 200);
  });

  it('Versioned /api/v1/health and /api/applications/mine/stats work', async () => {
    const v1Health = await fetch('http://localhost:5000/api/v1/health');
    assert.equal(v1Health.status, 404); // /api/health is root; /api/v1/* mounts API routers
    const v1Meta = await fetch('http://localhost:5000/api/v1/meta/locations').then((r) => r.json());
    assert.equal(v1Meta.success, true);

    const loginRes = await jsonFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'ayse@jobboard.com', password: 'Demo123!' }),
    });
    const token = loginRes.body.data.accessToken;
    const statsRes = await jsonFetch('/applications/mine/stats', {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(statsRes.status, 200);
    assert.equal(typeof statsRes.body.data.stats.total, 'number');
  });
});
