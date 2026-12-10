import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';

describe('W06 Feature Set 5 (Task 2): Schedule and Trip Relationship Tests', () => {
  test('a known seeded schedule references a real trip returned by GET /api/trips/:id', async () => {
    const seededSchedule = await getDb().collection('schedules').findOne({ id: 1 });

    expect(seededSchedule).not.toBeNull();
    expect(seededSchedule.tripId).toBe('alpine-panorama');

    const tripResponse = await request(app).get(`/api/trips/${seededSchedule.tripId}`);

    expect(tripResponse.status).toBe(200);
    expect(tripResponse.headers['content-type']).toContain('application/json');
    expect(tripResponse.body).toMatchObject({
      id: 'alpine-panorama',
      name: 'Alpine Panorama Express',
      region: 'central'
    });
  });

  test('every seeded schedule references an existing trip in the trips collection', async () => {
    const db = getDb();
    const [schedules, trips] = await Promise.all([
      db.collection('schedules').find({}).toArray(),
      db.collection('trips').find({}).toArray()
    ]);

    expect(schedules).toHaveLength(14);
    const validTripIds = new Set(trips.map((trip) => trip.id));

    expect(schedules.every((schedule) => validTripIds.has(schedule.tripId))).toBe(true);
  });

  test('GET /api/trips/:id/schedules returns only schedules connected to the selected trip', async () => {
    const alpineRes = await request(app).get('/api/trips/alpine-panorama/schedules');

    expect(alpineRes.status).toBe(200);
    expect(alpineRes.headers['content-type']).toContain('application/json');
    expect(alpineRes.body).toHaveLength(2);
    expect(alpineRes.body.every((schedule) => schedule.tripId === 'alpine-panorama')).toBe(true);
    expect(alpineRes.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 1,
          tripId: 'alpine-panorama',
          departureTime: '08:30',
          arrivalTime: '13:00',
          status: true
        }),
        expect.objectContaining({
          id: 2,
          tripId: 'alpine-panorama',
          departureTime: '13:15',
          arrivalTime: '17:45',
          status: true
        })
      ])
    );

    const romanticRes = await request(app).get('/api/trips/romantic-gorge/schedules');
    expect(romanticRes.status).toBe(200);
    expect(romanticRes.body).toHaveLength(4);
    expect(romanticRes.body.every((schedule) => schedule.tripId === 'romantic-gorge')).toBe(true);
  });

  test('returns disjoint schedule sets across different trips and an empty array for a non-existent trip', async () => {
    const [alpineRes, sakuraRes, missingRes] = await Promise.all([
      request(app).get('/api/trips/alpine-panorama/schedules'),
      request(app).get('/api/trips/sakura-valley/schedules'),
      request(app).get('/api/trips/non-existent-trip/schedules')
    ]);

    expect(alpineRes.status).toBe(200);
    expect(sakuraRes.status).toBe(200);
    expect(sakuraRes.body).toHaveLength(2);
    expect(sakuraRes.body.every((schedule) => schedule.tripId === 'sakura-valley')).toBe(true);

    const alpineIds = new Set(alpineRes.body.map((schedule) => schedule.id));
    expect(sakuraRes.body.every((schedule) => !alpineIds.has(schedule.id))).toBe(true);

    expect(missingRes.status).toBe(200);
    expect(missingRes.body).toEqual([]);
  });

  test('adding a schedule for one trip updates only that trip schedule list', async () => {
    const schedulesCollection = getDb().collection('schedules');

    await schedulesCollection.insertOne({
      id: 901,
      tripId: 'winter-wetlands',
      departureTime: '16:00',
      arrivalTime: '18:00',
      daysOfWeek: ['saturday', 'sunday'],
      status: true
    });

    try {
      const winterRes = await request(app).get('/api/trips/winter-wetlands/schedules');
      expect(winterRes.status).toBe(200);
      expect(winterRes.body).toHaveLength(2);
      expect(winterRes.body.every((schedule) => schedule.tripId === 'winter-wetlands')).toBe(true);
      expect(winterRes.body).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: 901,
            tripId: 'winter-wetlands',
            departureTime: '16:00'
          })
        ])
      );

      const alpineRes = await request(app).get('/api/trips/alpine-panorama/schedules');
      expect(alpineRes.status).toBe(200);
      expect(alpineRes.body).toHaveLength(2);
      expect(alpineRes.body.some((schedule) => schedule.id === 901)).toBe(false);
    } finally {
      await schedulesCollection.deleteOne({ id: 901 });
    }
  });
});
