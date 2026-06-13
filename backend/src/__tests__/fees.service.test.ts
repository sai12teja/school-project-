jest.mock('../db/client', () => ({
  db: {
    query: {
      invoices: { findFirst: jest.fn() },
      payments: { findFirst: jest.fn() },
      fee_structures: { findFirst: jest.fn() },
    },
    select: jest.fn(() => ({
      from: jest.fn(() => ({
        where: jest.fn(() => ({
          limit: jest.fn(() => ({ offset: jest.fn(() => Promise.resolve([])) })),
        })),
        innerJoin: jest.fn(() => ({
          where: jest.fn(() => ({
            limit: jest.fn(() => ({ offset: jest.fn(() => Promise.resolve([])) })),
          })),
        })),
      })),
    })),
    insert: jest.fn(() => ({ values: jest.fn(() => ({ returning: jest.fn() })) })),
    update: jest.fn(() => ({ set: jest.fn(() => ({ where: jest.fn(() => ({ returning: jest.fn() })) })) })),
  },
}));

jest.mock('../lib/razorpay', () => ({
  createOrder: jest.fn().mockResolvedValue({ id: 'order_test_123', amount: 50000, currency: 'INR' }),
  verifyPaymentSignature: jest.fn().mockReturnValue(true),
}));

describe('Fees service — getInvoiceById', () => {
  it('throws 404 if invoice not found', async () => {
    const { db } = require('../db/client');
    db.query.invoices.findFirst.mockResolvedValue(null);

    const { getInvoiceById } = require('../modules/fees/fees.service');
    await expect(getInvoiceById('nonexistent')).rejects.toMatchObject({ status: 404 });
  });
});

describe('Fees service — initiateOnlinePayment', () => {
  it('creates a Razorpay order and returns order details', async () => {
    const { db } = require('../db/client');
    db.query.invoices.findFirst.mockResolvedValue({
      id: 'inv-1', student_id: 'stu-1', amount: 500, status: 'unpaid',
    });

    const { initiateOnlinePayment } = require('../modules/fees/fees.service');
    const result = await initiateOnlinePayment('inv-1', 500);
    expect(result).toHaveProperty('order_id');
    expect(result.amount).toBe(500);
  });
});

describe('Fees service — applyDiscount', () => {
  it('throws 404 if invoice not found', async () => {
    const { db } = require('../db/client');
    db.query.invoices.findFirst.mockResolvedValue(null);

    const { applyDiscount } = require('../modules/fees/fees.service');
    await expect(applyDiscount({ invoice_id: 'x', concession_amount: 100 }))
      .rejects.toMatchObject({ status: 404 });
  });
});
