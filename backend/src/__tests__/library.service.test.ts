jest.mock('../db/client', () => ({
  db: {
    query: {
      books: { findFirst: jest.fn() },
      book_issues: { findFirst: jest.fn() },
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
  },
}));

describe('Library service — issueBook', () => {
  it('throws 422 when no copies available', async () => {
    const { db } = require('../db/client');
    db.query.books.findFirst.mockResolvedValue({ id: 'book-1', title: 'Clean Code', available_copies: 0 });

    const { issueBook } = require('../modules/library/library.service');
    await expect(issueBook({ book_id: 'book-1', member_id: 'user-1', due_date: '2025-06-01' }, 'librarian-1'))
      .rejects.toMatchObject({ status: 422 });
  });

  it('issues book when copies available', async () => {
    const { db } = require('../db/client');
    db.query.books.findFirst.mockResolvedValue({ id: 'book-1', title: 'Clean Code', available_copies: 2 });
    const issued = { id: 'issue-1', book_id: 'book-1', member_id: 'user-1' };
    db.insert.mockReturnValue({ values: jest.fn().mockReturnValue({ returning: jest.fn().mockResolvedValue([issued]) }) });
    db.update.mockReturnValue({ set: jest.fn().mockReturnValue({ where: jest.fn().mockReturnValue({ returning: jest.fn().mockResolvedValue([{}]) }) }) });

    const { issueBook } = require('../modules/library/library.service');
    const result = await issueBook({ book_id: 'book-1', member_id: 'user-1', due_date: '2025-06-01' }, 'librarian-1');
    expect(result.book_id).toBe('book-1');
  });
});

describe('Library service — returnBook', () => {
  it('throws 404 if issue not found', async () => {
    const { db } = require('../db/client');
    db.query.book_issues.findFirst.mockResolvedValue(null);

    const { returnBook } = require('../modules/library/library.service');
    await expect(returnBook('nonexistent')).rejects.toMatchObject({ status: 404 });
  });

  it('throws 422 if book already returned', async () => {
    const { db } = require('../db/client');
    db.query.book_issues.findFirst.mockResolvedValue({ id: 'issue-1', returned_at: new Date() });

    const { returnBook } = require('../modules/library/library.service');
    await expect(returnBook('issue-1')).rejects.toMatchObject({ status: 422 });
  });
});
