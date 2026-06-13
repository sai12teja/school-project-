jest.mock('../db/client', () => ({
  db: {
    query: { students: { findFirst: jest.fn() }, student_documents: { findMany: jest.fn() }, guardians: { findMany: jest.fn() } },
    select: jest.fn(() => ({ from: jest.fn(() => ({ where: jest.fn(() => ({ limit: jest.fn(() => ({ offset: jest.fn(() => Promise.resolve([])) })) })) })) })),
    insert: jest.fn(() => ({ values: jest.fn(() => ({ returning: jest.fn() })) })),
    update: jest.fn(() => ({ set: jest.fn(() => ({ where: jest.fn(() => ({ returning: jest.fn() })) })) })),
  },
}));

jest.mock('../lib/cloudinary', () => ({ uploadFile: jest.fn().mockResolvedValue({ secure_url: 'https://cloudinary.com/test.pdf' }) }));

describe('Students service — getStudentById', () => {
  it('throws 404 when student not found', async () => {
    const { db } = require('../db/client');
    db.query.students.findFirst.mockResolvedValue(null);

    const { getStudentById } = require('../modules/students/students.service');
    await expect(getStudentById('nonexistent-uuid'))
      .rejects.toMatchObject({ status: 404 });
  });

  it('returns student when found', async () => {
    const { db } = require('../db/client');
    const mockStudent = { id: 'stu-1', roll_number: 'R001', admission_no: 'ADM001', class_id: 'cls-1', status: 'active' };
    db.query.students.findFirst.mockResolvedValue(mockStudent);

    const { getStudentById } = require('../modules/students/students.service');
    const result = await getStudentById('stu-1');
    expect(result).toMatchObject({ roll_number: 'R001' });
  });
});

describe('Students service — listDocuments', () => {
  it('returns documents for a student', async () => {
    const { db } = require('../db/client');
    const docs = [{ id: 'doc-1', doc_type: 'birth_certificate', file_url: 'https://x.com/doc.pdf' }];
    db.query.student_documents.findMany.mockResolvedValue(docs);

    const { listDocuments } = require('../modules/students/students.service');
    const result = await listDocuments('stu-1');
    expect(result).toHaveLength(1);
    expect(result[0].doc_type).toBe('birth_certificate');
  });
});

describe('Students service — addGuardian', () => {
  it('inserts a guardian record', async () => {
    const { db } = require('../db/client');
    const guardian = { id: 'g-1', student_id: 'stu-1', name: 'Jane Parent', relation: 'mother', phone: '+919999999999' };
    db.insert.mockReturnValue({
      values: jest.fn().mockReturnValue({
        returning: jest.fn().mockResolvedValue([guardian]),
      }),
    });

    const { addGuardian } = require('../modules/students/students.service');
    const result = await addGuardian('stu-1', { name: 'Jane Parent', relation: 'mother', phone: '+919999999999' });
    expect(result.name).toBe('Jane Parent');
  });
});
