const request = require('supertest');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

let app;

// A brand new empty database before every test, so tests can't affect each other.
beforeEach(() => {
  app = createApp(openDb(':memory:'));
});

const goodOrder = { productName: 'Gear Box', quantity: 10, dueDate: '2026-12-31' };

describe('creating orders', () => {
  it('creates an order with an auto ID and Pending status', async () => {
    const res = await request(app).post('/api/orders').send(goodOrder);
    expect(res.status).toBe(201);
    expect(res.body.orderId).toBe('ORD-0001');
    expect(res.body.status).toBe('Pending');
  });

  it('rejects a quantity of zero or less', async () => {
    const res = await request(app).post('/api/orders').send({ ...goodOrder, quantity: 0 });
    expect(res.status).toBe(400);
  });

  it('rejects a date that does not exist', async () => {
    const res = await request(app).post('/api/orders').send({ ...goodOrder, dueDate: '2026-02-31' });
    expect(res.status).toBe(400);
  });
});

describe('updating status', () => {
  it('changes the status', async () => {
    await request(app).post('/api/orders').send(goodOrder);
    const res = await request(app).patch('/api/orders/1').send({ status: 'In Progress' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('In Progress');
  });

  it('lets a Completed order be reopened', async () => {
    await request(app).post('/api/orders').send(goodOrder);
    await request(app).patch('/api/orders/1').send({ status: 'Completed' });
    const res = await request(app).patch('/api/orders/1').send({ status: 'In Progress' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('In Progress');
  });

  it('returns 404 when the order does not exist', async () => {
    const res = await request(app).patch('/api/orders/999').send({ status: 'Pending' });
    expect(res.status).toBe(404);
  });
});
