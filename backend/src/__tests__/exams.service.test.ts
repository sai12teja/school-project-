jest.mock('../db/client', () => ({
  db: {
    query: {
      exams: { findFirst: jest.fn() },
      marks: { findMany: jest.fn() },
      grade_schemes: { findFirst: jest.fn() },
    },
    select: jest.fn(() => ({
      from: jest.fn(() => ({
        where: jest.fn(() => ({
          limit: jest.fn(() => ({ offset: jest.fn(() => Promise.resolve([])) })),
        })),
      })),
    })),
    insert: jest.fn(() => ({ values: jest.fn(() => ({ returning: jest.fn() })) })),
    update: jest.fn(() => ({ set: jest.fn(() => ({ where: jest.fn(() => ({ returning: jest.fn() })) })) })),
    delete: jest.fn(() => ({ where: jest.fn(() => Promise.resolve()) })),
  },
}));

describe('Exams service — getExamById', () => {
  it('throws 404 when exam not found', async () => {
    const { db } = require('../db/client');
    db.query.exams.findFirst.mockResolvedValue(null);

    const { getExamById } = require('../modules/exams/exams.service');
    await expect(getExamById('nonexistent')).rejects.toMatchObject({ status: 404 });
  });

  it('returns exam when found', async () => {
    const { db } = require('../db/client');
    const exam = { id: 'exam-1', name: 'Mid Term 2025', type: 'mid_term', status: 'scheduled' };
    db.query.exams.findFirst.mockResolvedValue(exam);

    const { getExamById } = require('../modules/exams/exams.service');
    const result = await getExamById('exam-1');
    expect(result.name).toBe('Mid Term 2025');
  });
});

describe('Exams service — createGradeScheme', () => {
  it('inserts grade scheme with serialized rules', async () => {
    const { db } = require('../db/client');
    const scheme = { id: 'gs-1', name: 'Standard', rules: JSON.stringify([{ min: 90, max: 100, grade: 'A+', points: 10 }]) };
    db.insert.mockReturnValue({ values: jest.fn().mockReturnValue({ returning: jest.fn().mockResolvedValue([scheme]) }) });

    const { createGradeScheme } = require('../modules/exams/exams.service');
    const result = await createGradeScheme({ name: 'Standard', rules: [{ min: 90, max: 100, grade: 'A+', points: 10 }] });
    expect(result.name).toBe('Standard');
  });
});

describe('Exams service — deleteExam', () => {
  it('throws 404 if exam not found', async () => {
    const { db } = require('../db/client');
    db.query.exams.findFirst.mockResolvedValue(null);

    const { deleteExam } = require('../modules/exams/exams.service');
    await expect(deleteExam('nonexistent')).rejects.toMatchObject({ status: 404 });
  });
});
