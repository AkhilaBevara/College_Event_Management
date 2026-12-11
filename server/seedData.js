const mongoose = require('mongoose');
const User = require('./models/User');
const Venue = require('./models/Venue');
const Event = require('./models/Event');
const Registration = require('./models/Registration');
const Attendance = require('./models/Attendance');
const Certificate = require('./models/Certificate');
const BusRoute = require('./models/BusRoute');
const BusBooking = require('./models/BusBooking');
const Accommodation = require('./models/Accommodation');
const AccommodationBooking = require('./models/AccommodationBooking');
const Feedback = require('./models/Feedback');
const { generateTicketQr } = require('./utils/qr');
const { generateCertificatePdf } = require('./utils/certificate');

function daysFromNow(days, hour = 10, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function seedDatabase({ reset = false } = {}) {
  if (!reset) {
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) {
      return { skipped: true };
    }
  } else {
    await Promise.all([
      Feedback.deleteMany({}),
      AccommodationBooking.deleteMany({}),
      Accommodation.deleteMany({}),
      BusBooking.deleteMany({}),
      BusRoute.deleteMany({}),
      Certificate.deleteMany({}),
      Attendance.deleteMany({}),
      Registration.deleteMany({}),
      Event.deleteMany({}),
      Venue.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  // 1 Admin, 2 Organizers, 5 Students
  const admin = await User.create({
    name: 'Dr. Elena Vance',
    email: 'admin@college.edu',
    password: 'Password123!',
    role: 'admin',
    department: 'Dean of Student Affairs',
    phone: '555-0100',
  });

  const [org1, org2] = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'organizer1@college.edu',
      password: 'Password123!',
      role: 'organizer',
      clubName: 'ACM Tech Society',
      department: 'Computer Science',
      phone: '555-0101',
    },
    {
      name: 'Maya Lin',
      email: 'organizer2@college.edu',
      password: 'Password123!',
      role: 'organizer',
      clubName: 'Cultural Arts Collective',
      department: 'Fine Arts',
      phone: '555-0102',
    },
  ]);

  const students = await User.create([
    {
      name: 'Liam Carter',
      email: 'student1@college.edu',
      password: 'Password123!',
      role: 'student',
      studentId: 'STU202601',
      department: 'Computer Science',
      phone: '555-0201',
    },
    {
      name: 'Sophia Patel',
      email: 'student2@college.edu',
      password: 'Password123!',
      role: 'student',
      studentId: 'STU202602',
      department: 'Electrical Engineering',
      phone: '555-0202',
    },
    {
      name: 'Noah Kim',
      email: 'student3@college.edu',
      password: 'Password123!',
      role: 'student',
      studentId: 'STU202603',
      department: 'Mechanical Engineering',
      phone: '555-0203',
    },
    {
      name: 'Olivia Brooks',
      email: 'student4@college.edu',
      password: 'Password123!',
      role: 'student',
      studentId: 'STU202604',
      department: 'Design & Media',
      phone: '555-0204',
    },
    {
      name: 'Ethan Garcia',
      email: 'student5@college.edu',
      password: 'Password123!',
      role: 'student',
      studentId: 'STU202605',
      department: 'Business Administration',
      phone: '555-0205',
    },
  ]);

  // Venues
  const [auditorium, innovationLab, amphitheatre, sportsArena] = await Venue.create([
    {
      name: 'Grand Main Auditorium',
      building: 'Central Academic Block',
      capacity: 400,
      facilities: ['4K Projector', 'Dolby Sound System', 'Stage Lighting', 'Live Streaming', 'AC'],
      description: 'Flagship indoor auditorium for keynotes, hackathons, and cultural nights.',
    },
    {
      name: 'Innovation Lab 301',
      building: 'Engineering Tower',
      capacity: 80,
      facilities: ['High-Speed WiFi', 'Workstations', 'Smart Board', 'Power Strips'],
      description: 'Collaborative lab ideal for hands-on workshops and coding bootcamps.',
    },
    {
      name: 'Open Air Amphitheatre',
      building: 'South Lawn',
      capacity: 250,
      facilities: ['Outdoor Stage', 'PA System', 'Floodlights'],
      description: 'Scenic outdoor amphitheatre for concerts, fests, and community gatherings.',
    },
    {
      name: 'Indoor Sports Arena',
      building: 'Athletics Complex',
      capacity: 300,
      facilities: ['Scoreboard', 'Locker Rooms', 'First Aid Station', 'Gallery Seating'],
      description: 'Multi-sport indoor stadium for inter-college tournaments.',
    },
  ]);

  // Bus Routes
  const [routeNorth, routeCity, routeMetro] = await BusRoute.create([
    {
      routeName: 'North Campus Express',
      vehicleNumber: 'BUS-101',
      driverName: 'Robert Miller',
      driverPhone: '555-0301',
      totalSeats: 40,
      stops: [
        { name: 'North Gate Plaza', timing: '08:00 AM', order: 1 },
        { name: 'Maple Residence Hall', timing: '08:15 AM', order: 2 },
        { name: 'Central Academic Block', timing: '08:30 AM', order: 3 },
      ],
    },
    {
      routeName: 'City Center Shuttle',
      vehicleNumber: 'BUS-204',
      driverName: 'Carlos Diaz',
      driverPhone: '555-0302',
      totalSeats: 35,
      stops: [
        { name: 'Downtown Bus Terminal', timing: '07:45 AM', order: 1 },
        { name: 'City Library Square', timing: '08:05 AM', order: 2 },
        { name: 'South Lawn Amphitheatre', timing: '08:35 AM', order: 3 },
      ],
    },
    {
      routeName: 'Metro Link Loop',
      vehicleNumber: 'BUS-309',
      driverName: 'Hannah Lee',
      driverPhone: '555-0303',
      totalSeats: 30,
      stops: [
        { name: 'Tech Park Metro Station', timing: '08:10 AM', order: 1 },
        { name: 'Engineering Tower', timing: '08:30 AM', order: 2 },
      ],
    },
  ]);

  // Accommodations
  const [guestHouse, scholarsHall] = await Accommodation.create([
    {
      name: 'University Guest House',
      address: '14 Faculty Drive, East Campus',
      description: 'Comfortable suites and twin rooms near the Central Academic Block.',
      roomTypes: [
        { type: 'Single Deluxe', capacityPerRoom: 1, totalRooms: 10, pricePerNight: 45 },
        { type: 'Twin Sharing', capacityPerRoom: 2, totalRooms: 12, pricePerNight: 30 },
      ],
      totalCapacity: 34,
      pricePerNight: 30,
      isAvailable: true,
    },
    {
      name: 'Scholars Visiting Hostel',
      address: '88 Stadium Road, West Campus',
      description: 'Budget-friendly dormitory and quad rooms for visiting hackathon & fest participants.',
      roomTypes: [
        { type: 'Quad Dorm', capacityPerRoom: 4, totalRooms: 15, pricePerNight: 15 },
        { type: 'Double Standard', capacityPerRoom: 2, totalRooms: 10, pricePerNight: 25 },
      ],
      totalCapacity: 80,
      pricePerNight: 15,
      isAvailable: true,
    },
  ]);

  // Events across statuses
  const evHackathon = await Event.create({
    title: 'Campus HackFest 2026',
    description:
      '24-hour flagship hackathon bringing student builders together to solve campus sustainability, edtech, and AI challenges. Mentorship, meals, and prizes included.',
    category: 'Hackathon',
    bannerImage:
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    startDate: daysFromNow(7, 9, 0),
    endDate: daysFromNow(8, 17, 0),
    registrationDeadline: daysFromNow(6, 23, 59),
    venue: auditorium._id,
    capacity: 200,
    fee: 10,
    organizer: org1._id,
    busRoutes: [routeNorth._id, routeMetro._id],
    status: 'Approved',
    reviewedBy: admin._id,
    reviewedAt: new Date(),
  });

  const evWorkshop = await Event.create({
    title: 'Full-Stack Cloud & AI Workshop',
    description:
      'Hands-on technical workshop covering modern MERN deployment, containerization, and LLM API integration with live coding labs.',
    category: 'Workshop',
    bannerImage:
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
    startDate: daysFromNow(10, 14, 0),
    endDate: daysFromNow(10, 18, 0),
    registrationDeadline: daysFromNow(9, 20, 0),
    venue: innovationLab._id,
    capacity: 60,
    fee: 0,
    organizer: org1._id,
    busRoutes: [routeMetro._id],
    status: 'Approved',
    reviewedBy: admin._id,
    reviewedAt: new Date(),
  });

  const evCultural = await Event.create({
    title: 'Starlight Cultural Gala',
    description:
      'An unforgettable evening of live acoustic performances, contemporary dance showcases, and student art installations under the stars.',
    category: 'Cultural',
    bannerImage:
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
    startDate: daysFromNow(14, 18, 0),
    endDate: daysFromNow(14, 22, 0),
    registrationDeadline: daysFromNow(13, 18, 0),
    venue: amphitheatre._id,
    capacity: 220,
    fee: 5,
    organizer: org2._id,
    busRoutes: [routeCity._id, routeNorth._id],
    status: 'Approved',
    reviewedBy: admin._id,
    reviewedAt: new Date(),
  });

  const evSports = await Event.create({
    title: 'Inter-Department Basketball Cup',
    description:
      'Annual 5v5 knockout basketball championship across engineering, science, and business departments.',
    category: 'Sports',
    bannerImage:
      'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1200&q=80',
    startDate: daysFromNow(18, 10, 0),
    endDate: daysFromNow(18, 18, 0),
    registrationDeadline: daysFromNow(16, 23, 59),
    venue: sportsArena._id,
    capacity: 150,
    fee: 0,
    organizer: org2._id,
    busRoutes: [routeCity._id],
    status: 'Approved',
    reviewedBy: admin._id,
    reviewedAt: new Date(),
  });

  // Pending event in Admin queue
  await Event.create({
    title: 'Robotics & Autonomous Drones Seminar',
    description:
      'Guest keynote by industry robotics engineers followed by live indoor drone flight demonstrations.',
    category: 'Seminar',
    bannerImage:
      'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80',
    startDate: daysFromNow(21, 11, 0),
    endDate: daysFromNow(21, 14, 0),
    registrationDeadline: daysFromNow(20, 18, 0),
    venue: auditorium._id,
    capacity: 180,
    fee: 0,
    organizer: org1._id,
    busRoutes: [routeMetro._id],
    status: 'Pending',
  });

  // Draft event
  await Event.create({
    title: 'Photography Walk & Exhibition',
    description: 'Campus golden hour photography walk and curated print gallery.',
    category: 'Cultural',
    startDate: daysFromNow(25, 16, 0),
    endDate: daysFromNow(25, 19, 0),
    registrationDeadline: daysFromNow(24, 12, 0),
    venue: amphitheatre._id,
    capacity: 50,
    fee: 0,
    organizer: org2._id,
    status: 'Draft',
  });

  // Completed past event with attendance, certificate, and feedback
  const evPast = await Event.create({
    title: 'System Design & Career Bootcamp',
    description:
      'Completed intensive seminar on scalable distributed architectures, mock interviews, and portfolio reviews.',
    category: 'Technical',
    bannerImage:
      'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
    startDate: daysFromNow(-5, 10, 0),
    endDate: daysFromNow(-5, 16, 0),
    registrationDeadline: daysFromNow(-6, 23, 59),
    venue: innovationLab._id,
    capacity: 70,
    fee: 0,
    organizer: org1._id,
    busRoutes: [routeNorth._id],
    status: 'Completed',
    reviewedBy: admin._id,
    reviewedAt: daysFromNow(-10),
  });

  // Seed Registrations for Approved & Completed events
  async function createReg(eventDoc, studentDoc, daysAgo = 1) {
    const regId = new mongoose.Types.ObjectId();
    const { qrToken, qrDataUrl } = await generateTicketQr(regId);
    const reg = await Registration.create({
      _id: regId,
      event: eventDoc._id,
      student: studentDoc._id,
      status: 'Registered',
      qrToken,
      qrDataUrl,
      feePaid: eventDoc.fee,
      registeredAt: daysFromNow(-daysAgo),
    });
    await Event.findByIdAndUpdate(eventDoc._id, { $inc: { registeredCount: 1 } });
    return reg;
  }

  const pastReg1 = await createReg(evPast, students[0], 8);
  const pastReg2 = await createReg(evPast, students[1], 7);
  await createReg(evPast, students[2], 7);

  await createReg(evHackathon, students[0], 3);
  await createReg(evHackathon, students[1], 2);
  await createReg(evHackathon, students[2], 2);
  await createReg(evHackathon, students[3], 1);
  await createReg(evWorkshop, students[0], 1);
  await createReg(evCultural, students[3], 1);
  await createReg(evCultural, students[4], 0);

  // Attendance + Certificates + Feedback for Completed event
  for (const [reg, stu] of [
    [pastReg1, students[0]],
    [pastReg2, students[1]],
  ]) {
    await Attendance.create({
      event: evPast._id,
      registration: reg._id,
      student: stu._id,
      markedBy: org1._id,
      markedAt: daysFromNow(-5, 10, 15),
    });

    const certNumber = `CEM-${String(evPast._id).slice(-6).toUpperCase()}-${String(
      stu._id
    )
      .slice(-6)
      .toUpperCase()}`;

    const pdfInfo = await generateCertificatePdf({
      certificateNumber: certNumber,
      studentName: stu.name,
      studentId: stu.studentId,
      department: stu.department,
      eventTitle: evPast.title,
      eventCategory: evPast.category,
      eventDate: evPast.startDate,
      venueName: innovationLab.name,
      organizerName: org1.clubName,
    });

    await Certificate.create({
      event: evPast._id,
      student: stu._id,
      certificateNumber: certNumber,
      filePath: pdfInfo.relativePath,
      issuedAt: daysFromNow(-4),
    });
  }

  await Feedback.create([
    {
      event: evPast._id,
      student: students[0]._id,
      rating: 5,
      comment: 'Fantastic hands-on architecture walkthrough and very helpful Q&A!',
    },
    {
      event: evPast._id,
      student: students[1]._id,
      rating: 4,
      comment: 'Great speakers and well-organized schedule. Would love a part two!',
    },
  ]);

  // Sample Bus Bookings & Accommodation Bookings
  await BusBooking.create([
    {
      route: routeNorth._id,
      event: evHackathon._id,
      student: students[0]._id,
      boardingStop: 'North Gate Plaza',
      seatNumber: 1,
      status: 'Reserved',
    },
    {
      route: routeMetro._id,
      event: evHackathon._id,
      student: students[1]._id,
      boardingStop: 'Tech Park Metro Station',
      seatNumber: 1,
      status: 'Reserved',
    },
  ]);

  await AccommodationBooking.create([
    {
      accommodation: scholarsHall._id,
      event: evHackathon._id,
      student: students[0]._id,
      roomType: 'Quad Dorm',
      checkInDate: daysFromNow(7, 8, 0),
      checkOutDate: daysFromNow(8, 18, 0),
      guests: 2,
      totalPrice: 15,
      status: 'Confirmed',
    },
    {
      accommodation: guestHouse._id,
      event: evCultural._id,
      student: students[3]._id,
      roomType: 'Twin Sharing',
      checkInDate: daysFromNow(14, 12, 0),
      checkOutDate: daysFromNow(15, 11, 0),
      guests: 2,
      totalPrice: 30,
      status: 'Pending',
    },
  ]);

  return { skipped: false };
}

module.exports = { seedDatabase };
