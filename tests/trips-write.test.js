
import { describe, expect, test } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../app.js';
import { createUser, getRoleByName } from '../src/models/users.js';

const seedAccount = async ({
    displayName,
    username,
    email,
    password,
    roleName
}) => {
    const roleDoc = await getRoleByName(roleName);
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await createUser({
        displayName,
        username,
        email,
        passwordHash,
        role: roleDoc._id
    });

    return user._id.toString();
};

const loginAs = async (identifier, password) => {
    const agent = request.agent(app);

    const loginRes = await agent
        .post('/login')
        .type('form')
        .send({ identifier, password });

    expect(loginRes.status).toBe(302);
    return agent;
};

const createTestTrip = (id = 'test-trip') => ({
    id,
    name: 'Test Scenic Trip',
    description: 'A scenic test journey',
    region: 'South West',
    bestSeason: 'Winter',
    distance: 250
});

const createAdmin = async () => {
    await seedAccount({
        displayName: 'Trips Admin',
        username: 'tripsadmin',
        email: 'tripsadmin@example.com',
        password: 'Password123!',
        roleName: 'admin'
    });

    return loginAs('tripsadmin@example.com', 'Password123!');
};

const createCustomer = async () => {
    await seedAccount({
        displayName: 'Trips Customer',
        username: 'tripscustomer',
        email: 'tripscustomer@example.com',
        password: 'Password123!',
        roleName: 'customer'
    });

    return loginAs('tripscustomer@example.com', 'Password123!');
};

describe('Trips API Write Operations (W06 Task 2)', () => {
    test('returns 401 for unauthenticated trip write requests', async () => {
        const trip = createTestTrip();

        const createRes = await request(app)
            .post('/api/trips')
            .send(trip);

        const updateRes = await request(app)
            .put('/api/trips/existing-trip')
            .send({ name: 'Updated Trip' });

        const deleteRes = await request(app)
            .delete('/api/trips/existing-trip');

        expect(createRes.status).toBe(401);
        expect(updateRes.status).toBe(401);
        expect(deleteRes.status).toBe(401);
    });

    test('returns 403 when a customer attempts trip write operations', async () => {
        const agent = await createCustomer();

        const createRes = await agent
            .post('/api/trips')
            .send(createTestTrip('customer-trip'));

        const updateRes = await agent
            .put('/api/trips/existing-trip')
            .send({ name: 'Updated Trip' });

        const deleteRes = await agent
            .delete('/api/trips/existing-trip');

        expect(createRes.status).toBe(403);
        expect(updateRes.status).toBe(403);
        expect(deleteRes.status).toBe(403);
    });

    test('allows an administrator to create a trip', async () => {
        const agent = await createAdmin();
        const trip = createTestTrip('admin-created-trip');

        const response = await agent
            .post('/api/trips')
            .send(trip);

        expect(response.status).toBe(201);
        expect(response.body.id).toBe(trip.id);
        expect(response.body.name).toBe(trip.name);
        expect(response.body.description).toBe(trip.description);
    });

    test('rejects trip creation when required fields are missing', async () => {
        const agent = await createAdmin();

        const response = await agent
            .post('/api/trips')
            .send({ description: 'Missing id and name' });

        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty('error');
    });

    test('rejects creation of a trip with a duplicate id', async () => {
        const agent = await createAdmin();
        const trip = createTestTrip('duplicate-trip');

        const firstResponse = await agent
            .post('/api/trips')
            .send(trip);

        const duplicateResponse = await agent
            .post('/api/trips')
            .send(trip);

        expect(firstResponse.status).toBe(201);
        expect(duplicateResponse.status).toBe(409);
    });

    test('allows an administrator to update an existing trip', async () => {
        const agent = await createAdmin();
        const trip = createTestTrip('trip-to-update');

        const createResponse = await agent
            .post('/api/trips')
            .send(trip);

        expect(createResponse.status).toBe(201);

        const updateResponse = await agent
            .put(`/api/trips/${trip.id}`)
            .send({
                name: 'Updated Scenic Trip',
                description: 'Updated journey description'
            });

        expect(updateResponse.status).toBe(200);
        expect(updateResponse.body.id).toBe(trip.id);
        expect(updateResponse.body.name).toBe('Updated Scenic Trip');
        expect(updateResponse.body.description).toBe(
            'Updated journey description'
        );
    });

    test('returns 404 when updating a trip that does not exist', async () => {
        const agent = await createAdmin();

        const response = await agent
            .put('/api/trips/nonexistent-trip')
            .send({ name: 'Updated Trip' });

        expect(response.status).toBe(404);
        expect(response.body.error).toBe('Trip not found');
    });

    test('allows an administrator to delete an existing trip', async () => {
        const agent = await createAdmin();
        const trip = createTestTrip('trip-to-delete');

        const createResponse = await agent
            .post('/api/trips')
            .send(trip);

        expect(createResponse.status).toBe(201);

        const deleteResponse = await agent
            .delete(`/api/trips/${trip.id}`);

        expect(deleteResponse.status).toBe(200);
        expect(deleteResponse.body.message).toBe(
            'Trip deleted successfully'
        );

        const getResponse = await agent
            .get(`/api/trips/${trip.id}`);

        expect(getResponse.status).toBe(404);
    });

    test('returns 404 when deleting a trip that does not exist', async () => {
        const agent = await createAdmin();

        const response = await agent
            .delete('/api/trips/nonexistent-trip');

        expect(response.status).toBe(404);
        expect(response.body.error).toBe('Trip not found');
    });
});
