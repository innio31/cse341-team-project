import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';

describe('W05 Feature Set 1 (PR 2): Trips Filtering and Keyword Search', () => {
  test('filters trips by region (case-insensitive) and includes query metadata', async () => {
    const response = await request(app).get('/api/trips?region=Kansai');

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data.every((t) => t.region === 'kansai')).toBe(true);
    expect(response.body.query).toEqual({
      q: null,
      region: 'kansai',
      season: null
    });
    expect(response.body.pagination.totalItems).toBe(2);
    expect(response.body.availableFilters.regions).toEqual([
      'central',
      'hokkaido',
      'kansai',
      'northern'
    ]);
  });

  test('filters trips by bestSeason via season parameter', async () => {
    const response = await request(app).get('/api/trips?season=AUTUMN');

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(3);
    expect(response.body.data.every((t) => t.bestSeason === 'autumn')).toBe(true);
    expect(response.body.query).toEqual({
      q: null,
      region: null,
      season: 'autumn'
    });
    expect(response.body.pagination.totalItems).toBe(3);
  });

  test('searches keywords across both trip names and descriptions safely', async () => {
    // Matches "Alpine Panorama Express" by name and "Kurobe Gorge Explorer" by description ("Alps")
    const nameDescRes = await request(app).get('/api/trips?q=Alps');
    expect(nameDescRes.status).toBe(200);
    expect(nameDescRes.body.data.map((t) => t.id).sort()).toEqual([
      'alpine-panorama',
      'gorge-explorer'
    ]);
    expect(nameDescRes.body.query.q).toBe('Alps');

    // Matches only description ("red-crowned cranes")
    const descOnlyRes = await request(app).get('/api/trips?q=cranes');
    expect(descOnlyRes.status).toBe(200);
    expect(descOnlyRes.body.data).toHaveLength(1);
    expect(descOnlyRes.body.data[0].id).toBe('winter-wetlands');

    // Regex special characters are escaped safely and do not match everything
    const specialCharsRes = await request(app).get('/api/trips?q=.*');
    expect(specialCharsRes.status).toBe(200);
    expect(specialCharsRes.body.data).toEqual([]);
    expect(specialCharsRes.body.pagination.totalItems).toBe(0);
  });

  test('combines region, season, keyword search, and pagination with accurate filtered totals', async () => {
    // Insert 4 extra central autumn mountain trips so filtered set spans 2 pages with limit=2
    await getDb().collection('trips').insertMany([
      {
        id: 'central-mountain-1',
        name: 'Central Mountain Rail 1',
        description: 'Scenic mountain views in central Japan.',
        region: 'central',
        startStation: 'nagoya',
        endStation: 'toyama',
        duration: '2 hours',
        distance: 90,
        highlights: ['Mountains'],
        bestSeason: 'autumn',
        operatingMonths: [9, 10, 11],
        imageUrl: '/images/routes/alpine-panorama.png'
      },
      {
        id: 'central-mountain-2',
        name: 'Central Mountain Rail 2',
        description: 'More mountain peaks and valleys.',
        region: 'central',
        startStation: 'nagoya',
        endStation: 'toyama',
        duration: '2.5 hours',
        distance: 110,
        highlights: ['Peaks'],
        bestSeason: 'autumn',
        operatingMonths: [9, 10, 11],
        imageUrl: '/images/routes/alpine-panorama.png'
      }
    ]);

    // Matching trips: alpine-panorama ("mountain views"), central-mountain-1, central-mountain-2 -> 3 total
    const page1 = await request(app).get(
      '/api/trips?region=central&season=autumn&q=mountain&page=1&limit=2'
    );
    const page2 = await request(app).get(
      '/api/trips?region=central&season=autumn&q=mountain&page=2&limit=2'
    );

    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.query).toEqual({
      q: 'mountain',
      region: 'central',
      season: 'autumn'
    });
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 2,
      totalItems: 3,
      totalPages: 2,
      hasNextPage: true,
      hasPreviousPage: false
    });

    expect(page2.status).toBe(200);
    expect(page2.body.data).toHaveLength(1);
    expect(page2.body.pagination).toEqual({
      page: 2,
      limit: 2,
      totalItems: 3,
      totalPages: 2,
      hasNextPage: false,
      hasPreviousPage: true
    });
  });

  test('returns 200 with empty array and zero totals when no trips match valid filters', async () => {
    const response = await request(app).get('/api/trips?region=hokkaido&season=spring');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.query).toEqual({
      q: null,
      region: 'hokkaido',
      season: 'spring'
    });
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 10,
      totalItems: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false
    });
  });

  test('returns 400 with structured errors for invalid region, season, or q values', async () => {
    const tooLong = 'a'.repeat(101);
    const invalidCases = [
      { query: '?region=atlantis', field: 'region' },
      { query: '?season=monsoon', field: 'season' },
      { query: '?q=%20%20%20', field: 'q' },
      { query: `?q=${tooLong}`, field: 'q' }
    ];

    for (const testCase of invalidCases) {
      const response = await request(app).get(`/api/trips${testCase.query}`);
      expect(response.status).toBe(400);
      expect(Array.isArray(response.body.errors)).toBe(true);
      expect(response.body.errors.some((e) => e.field === testCase.field)).toBe(true);
    }
  });

  test('renders /trips page with region filter, season filter, and keyword search input', async () => {
    const response = await request(app).get('/trips');

    expect(response.status).toBe(200);
    expect(response.text).toContain('id="region-filter"');
    expect(response.text).toContain('id="season-filter"');
    expect(response.text).toContain('id="keyword-search"');
  });
});
