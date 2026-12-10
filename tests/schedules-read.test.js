import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';

describe('W06 Feature Set 5 (Task 1): Schedules API Read Tests', () => {
  test('GET /api/schedules returns 200 with all seeded schedules and expected fields', async () => {
    const response = await request(app).get('/api/schedules');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(14);

    expect(response.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 1,
          tripId: 'alpine-panorama',
          departureTime: '08:30',
          arrivalTime: '13:00',
          daysOfWeek: expect.arrayContaining(['monday', 'friday']),
          status: true
        }),
        expect.objectContaining({
          id: 5,
          tripId: 'sakura-valley',
          departureTime: '10:00',
          arrivalTime: '12:30',
          status: true
        })
      ])
    );
  });

  test('GET /api/schedules/:id returns 200 with the matching seeded schedule', async () => {
    const response = await request(app).get('/api/schedules/1');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toMatchObject({
      id: 1,
      tripId: 'alpine-panorama',
      departureTime: '08:30',
      arrivalTime: '13:00',
      daysOfWeek: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
      status: true
    });
  });

  test('GET /api/schedules/:id returns 404 when the schedule id does not exist', async () => {
    const response = await request(app).get('/api/schedules/99999');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toEqual({
      error: 'Schedule not found'
    });
  });

  test('GET /api/schedules/:id returns 400 for non-numeric or non-positive schedule ids', async () => {
    const invalidIds = ['not-a-number', '0', '-3', '1.5'];

    for (const invalidId of invalidIds) {
      const response = await request(app).get(`/api/schedules/${invalidId}`);
      expect(response.status).toBe(400);
      expect(response.headers['content-type']).toContain('application/json');
      expect(response.body).toHaveProperty('error');
    }
  });

  test('GET /api/schedules and GET /api/schedules/:id return a schedule inserted into the temporary test database', async () => {
    await getDb().collection('schedules').insertOne({
      id: 900,
      tripId: 'alpine-panorama',
      departureTime: '06:00',
      arrivalTime: '10:30',
      daysOfWeek: ['saturday', 'sunday'],
      status: true
    });

    const listResponse = await request(app).get('/api/schedules');
    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toHaveLength(15);

    const detailResponse = await request(app).get('/api/schedules/900');
    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body).toMatchObject({
      id: 900,
      tripId: 'alpine-panorama',
      departureTime: '06:00',
      arrivalTime: '10:30'
    });
  });
});
