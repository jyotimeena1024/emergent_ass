import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

// Always isolate automated tests into a dedicated database
process.env.MONGODB_DB = 'mini_crm_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key';

import { connectDB } from '../config/db.js';
import app from '../app.js';
import User from '../models/User.js';
import Contact from '../models/Contact.js';
import Deal from '../models/Deal.js';
import Note from '../models/Note.js';
import Reminder from '../models/Reminder.js';

async function clearTestDatabase() {
  await Promise.all([
    Reminder.deleteMany({}),
    Note.deleteMany({}),
    Deal.deleteMany({}),
    Contact.deleteMany({}),
    User.deleteMany({}),
  ]);
}

describe('Mini CRM API', () => {
  let tokenUserA = '';
  let tokenUserB = '';
  let contactId = '';

  before(async () => {
    await connectDB();
    await clearTestDatabase();
  });

  after(async () => {
    await clearTestDatabase();
    await mongoose.disconnect();
  });

  it('GET /api/health returns connected status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.db, 'connected');
  });

  it('registers users, validates inputs, logs in, and protects /me', async () => {
    const badPw = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'a@test.com', password: '123' });
    assert.equal(badPw.status, 400);

    const regA = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@test.com', password: 'password123' });
    assert.equal(regA.status, 201);
    assert.ok(regA.body.token);
    tokenUserA = regA.body.token;

    const dup = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@test.com', password: 'password123' });
    assert.equal(dup.status, 409);

    const regB = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Bob', email: 'bob@test.com', password: 'password123' });
    assert.equal(regB.status, 201);
    tokenUserB = regB.body.token;

    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@test.com', password: 'wrongpassword' });
    assert.equal(badLogin.status, 401);

    const okLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@test.com', password: 'password123' });
    assert.equal(okLogin.status, 200);
    assert.ok(okLogin.body.token);

    const noTokenMe = await request(app).get('/api/auth/me');
    assert.equal(noTokenMe.status, 401);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenUserA}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'alice@test.com');
  });

  it('performs Contact CRUD, search, validation, and user isolation', async () => {
    const unauth = await request(app).get('/api/contacts');
    assert.equal(unauth.status, 401);

    const badEmail = await request(app)
      .post('/api/contacts')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ name: 'Invalid Lead', email: 'not-an-email' });
    assert.equal(badEmail.status, 400);

    const created = await request(app)
      .post('/api/contacts')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ name: 'Priya Nair', email: 'priya@acme.io', company: 'Acme Labs' });
    assert.equal(created.status, 201);
    contactId = created.body.contact._id;

    const searched = await request(app)
      .get('/api/contacts?q=acme')
      .set('Authorization', `Bearer ${tokenUserA}`);
    assert.equal(searched.status, 200);
    assert.equal(searched.body.contacts.length, 1);

    const updated = await request(app)
      .put(`/api/contacts/${contactId}`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ jobTitle: 'Head of Ops' });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.contact.jobTitle, 'Head of Ops');

    const crossUserGet = await request(app)
      .get(`/api/contacts/${contactId}`)
      .set('Authorization', `Bearer ${tokenUserB}`);
    assert.equal(crossUserGet.status, 404);
  });

  it('creates deals, validates stages/values, and moves stages', async () => {
    const badStage = await request(app)
      .post('/api/deals')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ contactId, title: 'Bad Stage Deal', stage: 'Archived' });
    assert.equal(badStage.status, 400);

    const negValue = await request(app)
      .post('/api/deals')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ contactId, title: 'Neg Deal', value: -100 });
    assert.equal(negValue.status, 400);

    const dealRes = await request(app)
      .post('/api/deals')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ contactId, title: 'Annual Contract', value: 8000, stage: 'Lead' });
    assert.equal(dealRes.status, 201);
    const dealId = dealRes.body.deal._id;

    const moved = await request(app)
      .patch(`/api/deals/${dealId}`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ stage: 'Won' });
    assert.equal(moved.status, 200);
    assert.equal(moved.body.deal.stage, 'Won');
  });

  it('creates notes and reminders and filters overdue follow-ups', async () => {
    const emptyNote = await request(app)
      .post(`/api/contacts/${contactId}/notes`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ content: '   ' });
    assert.equal(emptyNote.status, 400);

    const noteRes = await request(app)
      .post(`/api/contacts/${contactId}/notes`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ content: 'Needs onboarding walkthrough next week.' });
    assert.equal(noteRes.status, 201);

    const pastDate = new Date(Date.now() - 3600_000).toISOString();
    const futureDate = new Date(Date.now() + 3600_000).toISOString();

    const overdueCreate = await request(app)
      .post('/api/reminders')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ contactId, title: 'Follow up on quote', dueDate: pastDate });
    assert.equal(overdueCreate.status, 201);

    await request(app)
      .post('/api/reminders')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ contactId, title: 'Next week check-in', dueDate: futureDate });

    const overdueList = await request(app)
      .get('/api/reminders?filter=overdue')
      .set('Authorization', `Bearer ${tokenUserA}`);
    assert.equal(overdueList.status, 200);
    assert.equal(overdueList.body.reminders.length, 1);
    assert.equal(overdueList.body.overdueCount, 1);

    await request(app)
      .patch(`/api/reminders/${overdueCreate.body.reminder._id}`)
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ completed: true });

    const overdueAfter = await request(app)
      .get('/api/reminders?filter=overdue')
      .set('Authorization', `Bearer ${tokenUserA}`);
    assert.equal(overdueAfter.body.reminders.length, 0);
    assert.equal(overdueAfter.body.overdueCount, 0);
  });

  it('handles AI validation and missing GEMINI_API_KEY errors cleanly', async () => {
    const secondContact = await request(app)
      .post('/api/contacts')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({ name: 'No Notes Contact' });

    const noNotesRes = await request(app)
      .post(`/api/ai/contacts/${secondContact.body.contact._id}/summarize-notes`)
      .set('Authorization', `Bearer ${tokenUserA}`);
    assert.equal(noNotesRes.status, 400);

    const savedKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = '';
    try {
      const missingKeySum = await request(app)
        .post(`/api/ai/contacts/${contactId}/summarize-notes`)
        .set('Authorization', `Bearer ${tokenUserA}`);
      assert.equal(missingKeySum.status, 503);
      assert.match(missingKeySum.body.error, /GEMINI_API_KEY/i);

      const missingKeyDraft = await request(app)
        .post(`/api/ai/contacts/${contactId}/draft-email`)
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ tone: 'professional' });
      assert.equal(missingKeyDraft.status, 503);
    } finally {
      process.env.GEMINI_API_KEY = savedKey;
    }
  });
});
