import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';

const seedExtraTrips = async (count) => {
  const regions = ['central', 'northern', 'kansai', 'hokkaido'];
  const seasons = ['spring', 'summer', 'autumn', 'winter'];
  const extraTrips = [];

  for (let i = 1; i <= count; i += 1) {
    extraTrips.push({
      id: `extra-trip-${String(i).padStart(2, '0')}`,
      name: `Extra Scenic Route ${String(i).padStart(2, '0')}`,
      description: `Additional scenic trip number ${i} across Japan.`,
      region: regions[i % regions.length],
      startStation: 'tokyo',
      endStation: 'kyoto',
      duration: '3 hours',
      distance: 100 + i * 10,
      highlights: ['Scenic views'],
      bestSeason: seasons[i % seasons.length],
      operatingMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      imageUrl: '/images/routes/alpine-panorama.png'
    });
  }
 
  await getDb().collection('trips').insertMany(extraTrips);
};

describe('W05 Feature Set 1 (PR 1): Paginated Trips API and Page', () => {
  test('returns default paginated response with data, pagination metadata, and sort info', async () => {
    const response = await request(app).get('/api/trips');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('data');
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data).toHaveLength(6);
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 10,
      totalItems: 6,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false
    });
    expect(response.body.sort).toEqual({
      field: 'name',
      order: 'asc'
    });
  });

  test('paginates across multiple pages 10 items at a time without overlap', async () => {
    // Starter seed has 6 trips; adding 9 yields 15 total trips (2 pages at default limit 10)
    await seedExtraTrips(9);

    const page1 = await request(app).get('/api/trips?page=1');
    const page2 = await request(app).get('/api/trips?page=2');

    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(10);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 10,
      totalItems: 15,
      totalPages: 2,
      hasNextPage: true,
      hasPreviousPage: false
    });

    expect(page2.status).toBe(200);
    expect(page2.body.data).toHaveLength(5);
    expect(page2.body.pagination).toEqual({
      page: 2,
      limit: 10,
      totalItems: 15,
      totalPages: 2,
      hasNextPage: false,
      hasPreviousPage: true
    });

    const page1Ids = new Set(page1.body.data.map((t) => t.id));
    const page2Ids = page2.body.data.map((t) => t.id);
    expect(page2Ids.every((id) => !page1Ids.has(id))).toBe(true);
  });

  test('returns 200 with empty data array when requesting a page beyond totalPages', async () => {
    const response = await request(app).get('/api/trips?page=5&limit=10');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.pagination).toEqual({
      page: 5,
      limit: 10,
      totalItems: 6,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: true
    });
  });

  test('supports sorting by allowed fields and asc/desc order', async () => {
    const descRes = await request(app).get('/api/trips?sort=distance&order=desc&limit=3');
    expect(descRes.status).toBe(200);
    expect(descRes.body.data).toHaveLength(3);
    expect(descRes.body.sort).toEqual({ field: 'distance', order: 'desc' });

    const distances = descRes.body.data.map((t) => t.distance);
    expect(distances[0]).toBeGreaterThanOrEqual(distances[1]);
    expect(distances[1]).toBeGreaterThanOrEqual(distances[2]);
  });

  test('returns 400 with validation errors for invalid page, limit, sort, or order', async () => {
    const invalidCases = [
      { query: '?page=abc', field: 'page' },
      { query: '?page=0', field: 'page' },
      { query: '?limit=-5', field: 'limit' },
      { query: '?limit=51', field: 'limit' },
      { query: '?sort=password', field: 'sort' },
      { query: '?order=sideways', field: 'order' }
    ];

    for (const testCase of invalidCases) {
      const response = await request(app).get(`/api/trips${testCase.query}`);
      expect(response.status).toBe(400);
      expect(Array.isArray(response.body.errors)).toBe(true);
      expect(response.body.errors.some((e) => e.field === testCase.field)).toBe(true);
    }
  });

  test('renders /trips page with pagination controls', async () => {
    const response = await request(app).get('/trips');

    expect(response.status).toBe(200);
    expect(response.text).toContain('id="trips-pagination"');
    expect(response.text).toContain('id="pagination-prev"');
    expect(response.text).toContain('id="pagination-next"');
  });
});
