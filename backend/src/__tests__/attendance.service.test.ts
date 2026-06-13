jest.mock('../db/client', () => ({
  db: {
    query: {
      attendance: { findFirst: jest.fn(), findMany: jest.fn() },
      leave_requests: { findFirst: jest.fn() },
    },
    select: jest.fn(() => ({
      from: jest.fn(() => ({
        where: jest.fn(() => ({
          limit: jest.fn(() => ({ offset: jest.fn(() => Promise.resolve([])) })),
          groupBy: jest.fn(() => Promise.resolve([])),
        })),
        orderBy: jest.fn(() => Promise.resolve([])),
      })),
    })),
    insert: jest.fn(() => ({ values: jest.fn(() => ({ returning: jest.fn() })) })),
    update: jest.fn(() => ({ set: jest.fn(() => ({ where: jest.fn(() => ({ returning: jest.fn() })) })) })),
  },
}));

describe('Attendance service — markBulkAttendance', () => {
  it('inserts attendance for each record', async () => {
    const { db } = require('../db/client');
    const mockReturning = jest.fn().mockResolvedValue([{ id: 'att-1', status: 'present' }]);
    db.insert.mockReturnValue({ values: jest.fn().mockReturnValue({ returning: mockReturning }) });

    const { markBulkAttendance } = require('../modules/attendance/attendance.service');
    const records = [{ student_id: 'stu-1', status: 'present' }];
    const result = await markBulkAttendance('cls-1', '2025-05-01', records as any, 'teacher-1');
    expect(db.insert).toHaveBeenCalled();
    expect(result).toHaveLength(1);
  });
});

describe('Attendance service — createLeaveRequest', () => {
  it('inserts a leave request', async () => {
    const { db } = require('../db/client');
    const req = { id: 'lr-1', requester_id: 'stu-1', status: 'pending' };
    db.insert.mockReturnValue({ values: jest.fn().mockReturnValue({ returning: jest.fn().mockResolvedValue([req]) }) });

    const { createLeaveRequest } = require('../modules/attendance/attendance.service');
    const result = await createLeaveRequest('stu-1', 'student', {
      from_date: '2025-05-10', to_date: '2025-05-12', reason: 'Family event', requester_type: 'student',
    });
    expect(result.status).toBe('pending');
  });
});

describe('Attendance service — approveLeaveRequest', () => {
  it('throws 404 if leave request not found', async () => {
    const { db } = require('../db/client');
    db.query.leave_requests.findFirst.mockResolvedValue(null);

    const { approveLeaveRequest } = require('../modules/attendance/attendance.service');
    await expect(approveLeaveRequest('nonexistent', 'reviewer-1', 'approved'))
      .rejects.toMatchObject({ status: 404 });
  });
});
