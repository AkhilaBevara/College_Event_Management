process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_1234567890';
process.env.QR_SECRET = 'test_qr_secret_1234567890';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');

let mongod;
let adminAgent;
let orgAgent;
let studentAgent;
let student2Agent;

let venueId;
let routeId;
let accommodationId;
let eventId;
let regId;
let qrToken;
let certId;

function futureDate(days, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

describe('College Event Management API Integration Tests', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());

    await User.create({
      name: 'Admin User',
      email: 'admin@test.edu',
      password: 'Password123!',
      role: 'admin',
    });

    adminAgent = request.agent(app);
    orgAgent = request.agent(app);
    studentAgent = request.agent(app);
    student2Agent = request.agent(app);
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('1. Auth: student self-registration sets httpOnly cookie & admin creates organizer', async () => {
    const regRes = await studentAgent.post('/api/auth/register').send({
      name: 'Alice Student',
      email: 'alice@test.edu',
      password: 'Password123!',
      studentId: 'STU001',
      department: 'CS',
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.data.user.role, 'student');
    assert.ok(regRes.headers['set-cookie'][0].includes('HttpOnly'));

    const reg2Res = await student2Agent.post('/api/auth/register').send({
      name: 'Bob Student',
      email: 'bob@test.edu',
      password: 'Password123!',
      studentId: 'STU002',
      department: 'EE',
    });
    assert.equal(reg2Res.status, 201);

    const meRes = await studentAgent.get('/api/auth/me');
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user.email, 'alice@test.edu');

    // Admin login & create organizer
    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: 'admin@test.edu',
      password: 'Password123!',
    });
    assert.equal(adminLogin.status, 200);

    const createOrg = await adminAgent.post('/api/auth/users').send({
      name: 'Org Lead',
      email: 'org@test.edu',
      password: 'Password123!',
      role: 'organizer',
      clubName: 'Robotics Club',
    });
    assert.equal(createOrg.status, 201);

    // Student cannot access admin user creation
    const forbidden = await studentAgent.post('/api/auth/users').send({
      name: 'Hack',
      email: 'hack@test.edu',
      password: 'Password123!',
      role: 'admin',
    });
    assert.equal(forbidden.status, 403);

    const orgLogin = await orgAgent.post('/api/auth/login').send({
      email: 'org@test.edu',
      password: 'Password123!',
    });
    assert.equal(orgLogin.status, 200);
  });

  it('2. Venues, Bus Routes, and Accommodations setup by Admin', async () => {
    const vRes = await adminAgent.post('/api/venues').send({
      name: 'Tech Auditorium',
      building: 'Block A',
      capacity: 100,
      facilities: ['Projector', 'Audio'],
    });
    assert.equal(vRes.status, 201);
    venueId = vRes.body.data._id;

    const bRes = await adminAgent.post('/api/buses').send({
      routeName: 'North Shuttle',
      vehicleNumber: 'BUS-11',
      totalSeats: 2,
      stops: [
        { name: 'North Gate', timing: '08:00 AM' },
        { name: 'Block A', timing: '08:20 AM' },
      ],
    });
    assert.equal(bRes.status, 201);
    routeId = bRes.body.data._id;

    const aRes = await adminAgent.post('/api/accommodations').send({
      name: 'Campus Inn',
      address: '1 Campus Rd',
      roomTypes: [{ type: 'Twin', capacityPerRoom: 2, totalRooms: 1, pricePerNight: 25 }],
    });
    assert.equal(aRes.status, 201);
    accommodationId = aRes.body.data._id;
  });

  it('3. Events: Create, Overlap Prevention, Submit, Admin Approval, Student Visibility', async () => {
    const createRes = await orgAgent.post('/api/events').send({
      title: 'AI Summit',
      description: 'Annual AI event',
      category: 'Technical',
      startDate: futureDate(5, 10),
      endDate: futureDate(5, 15),
      registrationDeadline: futureDate(4, 23),
      venue: venueId,
      capacity: 1, // Set capacity=1 to test capacity cap!
      fee: 0,
      busRoutes: [routeId],
      submitForApproval: true,
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.status, 'Pending');
    eventId = createRes.body.data._id;

    // Overlapping event at same venue must be rejected (409)
    const overlapRes = await orgAgent.post('/api/events').send({
      title: 'Conflicting Event',
      description: 'Overlaps AI Summit',
      category: 'Workshop',
      startDate: futureDate(5, 12),
      endDate: futureDate(5, 16),
      registrationDeadline: futureDate(4, 20),
      venue: venueId,
      capacity: 20,
      fee: 0,
    });
    assert.equal(overlapRes.status, 409);

    // Student cannot see Pending events
    const listBefore = await studentAgent.get('/api/events');
    assert.equal(listBefore.body.data.length, 0);

    // Admin sees pending queue & approves
    const pendingRes = await adminAgent.get('/api/events/pending');
    assert.equal(pendingRes.body.data.length, 1);

    const approveRes = await adminAgent
      .patch(`/api/events/${eventId}/review`)
      .send({ status: 'Approved', comment: 'Looks great!' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.status, 'Approved');

    // Student now sees the Approved event
    const listAfter = await studentAgent.get('/api/events?search=AI');
    assert.equal(listAfter.body.data.length, 1);
  });

  it('4. Registration + QR Ticketing + Capacity & Duplicate Checks', async () => {
    const regRes = await studentAgent.post(`/api/registrations/${eventId}`);
    assert.equal(regRes.status, 201);
    regId = regRes.body.data._id;
    qrToken = regRes.body.data.qrToken;
    assert.ok(regRes.body.data.qrDataUrl.startsWith('data:image/png;base64,'));

    // Duplicate registration rejected
    const dupRes = await studentAgent.post(`/api/registrations/${eventId}`);
    assert.equal(dupRes.status, 409);

    // Second student hits capacity=1 limit
    const fullRes = await student2Agent.post(`/api/registrations/${eventId}`);
    assert.equal(fullRes.status, 400);

    // My tickets shows ticket
    const myRes = await studentAgent.get('/api/registrations/my');
    assert.equal(myRes.status, 200);
    assert.equal(myRes.body.data.length, 1);
  });

  it('5. Bus Seat Reservation & Accommodation Overbooking Prevention', async () => {
    const busRes = await studentAgent.post(`/api/buses/${routeId}/book`).send({
      eventId,
      boardingStop: 'North Gate',
    });
    assert.equal(busRes.status, 201);
    assert.equal(busRes.body.data.seatNumber, 1);

    const dupBus = await studentAgent.post(`/api/buses/${routeId}/book`).send({
      eventId,
      boardingStop: 'North Gate',
    });
    assert.equal(dupBus.status, 409);

    const accRes = await studentAgent.post('/api/accommodations/bookings').send({
      accommodationId,
      eventId,
      roomType: 'Twin',
      checkInDate: futureDate(5, 8),
      checkOutDate: futureDate(6, 10),
      guests: 2,
    });
    assert.equal(accRes.status, 201);
    const bookingId = accRes.body.data._id;

    // Overbooking check (capacity 2 already used for same dates)
    const overBook = await student2Agent.post('/api/accommodations/bookings').send({
      accommodationId,
      eventId,
      roomType: 'Twin',
      checkInDate: futureDate(5, 9),
      checkOutDate: futureDate(6, 9),
      guests: 1,
    });
    assert.equal(overBook.status, 400);

    const confirmRes = await adminAgent
      .patch(`/api/accommodations/bookings/${bookingId}/status`)
      .send({ status: 'Confirmed' });
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.body.data.status, 'Confirmed');
  });

  it('6. Attendance QR Scan + Event Completion + Auto PDF Certificate + Feedback', async () => {
    // Invalid QR rejected
    const badScan = await orgAgent
      .post('/api/attendance/scan')
      .send({ qrToken: 'invalid.token', eventId });
    assert.equal(badScan.status, 400);

    // Valid QR scan marks attendance
    const goodScan = await orgAgent
      .post('/api/attendance/scan')
      .send({ qrToken, eventId });
    assert.equal(goodScan.status, 201);

    // Duplicate scan rejected
    const dupScan = await orgAgent
      .post('/api/attendance/scan')
      .send({ qrToken, eventId });
    assert.equal(dupScan.status, 409);

    // Non-attended student cannot submit feedback
    const noFb = await student2Agent
      .post(`/api/feedback/${eventId}`)
      .send({ rating: 5, comment: 'Did not attend' });
    assert.equal(noFb.status, 403);

    // Mark event Completed -> auto-generates PDF certificate
    const completeRes = await orgAgent.patch(`/api/events/${eventId}/complete`);
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.body.data.generatedCount, 1);

    // Student gets certificate & downloads PDF
    const certsRes = await studentAgent.get('/api/certificates/my');
    assert.equal(certsRes.status, 200);
    assert.equal(certsRes.body.data.length, 1);
    certId = certsRes.body.data[0]._id;

    const dlRes = await studentAgent.get(`/api/certificates/${certId}/download`);
    assert.equal(dlRes.status, 200);
    assert.ok(dlRes.headers['content-type'].includes('application/pdf'));

    // Attended student submits feedback
    const fbRes = await studentAgent
      .post(`/api/feedback/${eventId}`)
      .send({ rating: 5, comment: 'Amazing summit!' });
    assert.equal(fbRes.status, 201);

    const dupFb = await studentAgent
      .post(`/api/feedback/${eventId}`)
      .send({ rating: 4, comment: 'Second review' });
    assert.equal(dupFb.status, 409);
  });

  it('7. Analytics Pipelines for Organizer & Admin', async () => {
    const orgStats = await orgAgent.get('/api/analytics/organizer');
    assert.equal(orgStats.status, 200);
    assert.equal(orgStats.body.data.summary.totalEvents, 1);
    assert.equal(orgStats.body.data.summary.overallAttendanceRate, 100);
    assert.equal(orgStats.body.data.summary.overallAverageRating, 5);

    const adminStats = await adminAgent.get('/api/analytics/admin');
    assert.equal(adminStats.status, 200);
    assert.equal(adminStats.body.data.summary.totalEvents, 1);
    assert.equal(adminStats.body.data.busOccupancy[0].reservedSeats, 1);
    assert.equal(adminStats.body.data.roomOccupancy[0].bookedGuests, 2);
  });
});
