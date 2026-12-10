
import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('W06 Feature Set 1 (Task 1): Trips API Read Tests', () => {
    test('GET /api/trips returns 200 with all seeded trips and pagination metadata', async () => {
        const response = await request(app).get('/api/trips');

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('application/json');

        // The endpoint returns a paginated response object.
        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data).toHaveLength(6);

        // Verify known seeded trips and their important fields.
        expect(response.body.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    id: 'alpine-panorama',
                    name: 'Alpine Panorama Express',
                    region: 'central',
                    bestSeason: 'autumn',
                    startStation: 'nagoya',
                    endStation: 'toyama'
                }),
                expect.objectContaining({
                    id: 'coastal-breeze',
                    name: 'Coastal Breeze Line',
                    region: 'northern',
                    bestSeason: 'summer'
                })
            ])
        );

        // Verify pagination metadata.
        expect(response.body.pagination).toMatchObject({
            page: 1,
            totalItems: 6,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false
        });

        expect(response.body).toHaveProperty('sort');

        expect(response.body.sort).toEqual({
            field: 'name',
            order: 'asc'
        });
    });

    test('GET /api/trips/:id returns 200 with the matching seeded trip', async () => {
        const response = await request(app).get('/api/trips/alpine-panorama');

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('application/json');

        expect(response.body).toMatchObject({
            id: 'alpine-panorama',
            name: 'Alpine Panorama Express',
            description:
                'Journey through the Japanese Alps with stunning mountain views and traditional villages.',
            region: 'central',
            startStation: 'nagoya',
            endStation: 'toyama',
            duration: '4.5 hours',
            distance: 180,
            bestSeason: 'autumn',
            highlights: expect.arrayContaining([
                'Mount Tateyama views',
                'Hida River gorge'
            ])
        });
    });

    test('GET /api/trips/:id returns 404 when the trip does not exist', async () => {
        const response = await request(app).get('/api/trips/non-existent-trip');

        expect(response.status).toBe(404);
        expect(response.headers['content-type']).toContain('application/json');

        expect(response.body).toEqual({
            error: 'Trip not found'
        });
    });
});
