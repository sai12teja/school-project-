import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  createBookSchema,
  updateBookSchema,
  issueBookSchema,
  returnBookSchema,
  payFineSchema,
  reserveBookSchema,
} from "./library.validation";
import * as controller from "./library.controller";

const router = Router();

// ── Books ─────────────────────────────────────────────────────────────────────
router.get(
  "/books",
  authenticate,
  authorize("admin", "librarian", "student", "teacher"),
  controller.listBooks
);

router.post(
  "/books",
  authenticate,
  authorize("admin", "librarian"),
  validate(createBookSchema),
  controller.addBook
);

router.get(
  "/books/:id",
  authenticate,
  authorize("admin", "librarian", "student", "teacher"),
  controller.getBookById
);

router.put(
  "/books/:id",
  authenticate,
  authorize("admin", "librarian"),
  validate(updateBookSchema),
  controller.updateBook
);

router.delete(
  "/books/:id",
  authenticate,
  authorize("admin", "librarian"),
  controller.deleteBook
);

// ── Issues ────────────────────────────────────────────────────────────────────
router.post(
  "/issue",
  authenticate,
  authorize("admin", "librarian"),
  validate(issueBookSchema),
  controller.issueBook
);

router.post(
  "/return",
  authenticate,
  authorize("admin", "librarian"),
  validate(returnBookSchema),
  controller.returnBook
);

router.get(
  "/issued",
  authenticate,
  authorize("admin", "librarian"),
  controller.listIssuedBooks
);

router.get(
  "/member/:memberId/issues",
  authenticate,
  authorize("admin", "librarian", "student"),
  controller.getMemberIssues
);

// ── Fines ─────────────────────────────────────────────────────────────────────
router.get(
  "/fines",
  authenticate,
  authorize("admin", "librarian", "finance"),
  controller.listFines
);

router.post(
  "/fines/:issueId/pay",
  authenticate,
  authorize("admin", "librarian", "finance"),
  validate(payFineSchema),
  controller.payFine
);

// ── Reservations ──────────────────────────────────────────────────────────────
router.get(
  "/reservations",
  authenticate,
  authorize("admin", "librarian"),
  controller.listReservations
);

router.post(
  "/reserve",
  authenticate,
  authorize("admin", "librarian", "student", "teacher"),
  validate(reserveBookSchema),
  controller.reserveBook
);

export default router;
