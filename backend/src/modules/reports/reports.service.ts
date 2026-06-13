import { sql, eq, and, gte } from "drizzle-orm";
import { db } from "../../db/client";
import {
  students,
  teachers,
  classes,
  users,
  marks,
  subjects,
  exams,
  results,
  payments,
  invoices,
  fee_structures,
  teacher_performance,
  teacher_leaves,
  teacher_subjects,
  academic_years,
} from "../../db/schema";

// Attendance schema is referenced via raw SQL for flexibility
// since it has its own enum types

type AcademicPerformanceFilters = {
  class_id?: string;
  exam_id?: string;
  academic_year_id?: string;
};

type AttendanceOverviewFilters = {
  from_date?: string;
  to_date?: string;
};

type FinancialSummaryFilters = {
  academic_year?: string;
  month?: string;
};

type EnrollmentTrendsFilters = {
  from_year?: string;
  to_year?: string;
};

type TeacherPerformanceFilters = {
  department?: string;
};

type CustomReportFilters = {
  module: string;
  fields: string[];
  from_date?: string;
  to_date?: string;
  class_id?: string;
};

export const getDashboardKPIs = async () => {
  const [
    totalStudentsResult,
    totalTeachersResult,
    totalClassesResult,
    activeStudentsResult,
    monthlyFeeCollectionResult,
    pendingDuesResult,
    upcomingExamsResult,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(students),
    db.select({ count: sql<number>`count(*)::int` }).from(teachers),
    db.select({ count: sql<number>`count(*)::int` }).from(classes),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(students)
      .where(eq(students.status, "active")),
    db
      .select({
        total: sql<number>`coalesce(sum(${payments.amount}), 0)::real`,
      })
      .from(payments)
      .where(
        and(
          eq(payments.status, "success" as any),
          sql`date_trunc('month', ${payments.payment_date}) = date_trunc('month', current_date)`
        )
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(invoices)
      .where(sql`${invoices.status} != 'paid'`),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(exams)
      .where(
        and(
          eq(exams.status, "scheduled" as any),
          gte(exams.start_date, new Date().toISOString().split("T")[0])
        )
      ),
  ]);

  // Attendance rate today via raw SQL (avoids schema coupling)
  const attendanceToday = await db.execute(
    sql`
      SELECT
        CASE WHEN COUNT(*) = 0 THEN 0
        ELSE ROUND(
          100.0 * SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) / COUNT(*),
          2
        )
        END AS rate
      FROM attendance
      WHERE date = CURRENT_DATE
    `
  );

  const attendanceRate =
    (attendanceToday.rows[0] as any)?.rate ?? 0;

  return {
    total_students: totalStudentsResult[0]?.count ?? 0,
    total_teachers: totalTeachersResult[0]?.count ?? 0,
    total_classes: totalClassesResult[0]?.count ?? 0,
    active_students: activeStudentsResult[0]?.count ?? 0,
    monthly_fee_collection: monthlyFeeCollectionResult[0]?.total ?? 0,
    attendance_rate_today: Number(attendanceRate),
    pending_dues_count: pendingDuesResult[0]?.count ?? 0,
    upcoming_exams_count: upcomingExamsResult[0]?.count ?? 0,
  };
};

export const getAcademicPerformance = async (
  filters: AcademicPerformanceFilters
) => {
  const conditions: any[] = [];
  if (filters.exam_id) conditions.push(eq(marks.exam_id, filters.exam_id));
  if (filters.class_id) {
    // Join through results table doesn't support class directly — use subquery approach
    const studentsInClass = await db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.class_id, filters.class_id));
    const ids = studentsInClass.map((s) => s.id);
    if (ids.length) {
      conditions.push(sql`${marks.student_id} = ANY(ARRAY[${sql.join(ids.map(id => sql`${id}::uuid`), sql`, `)}])`);
    }
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  // Average marks per subject
  const avgBySubject = await db
    .select({
      subject_id: marks.subject_id,
      subject_name: subjects.name,
      avg_marks: sql<number>`round(avg(${marks.marks_obtained})::numeric, 2)::real`,
      student_count: sql<number>`count(distinct ${marks.student_id})::int`,
    })
    .from(marks)
    .innerJoin(subjects, eq(marks.subject_id, subjects.id))
    .where(where)
    .groupBy(marks.subject_id, subjects.name);

  // Class pass rate from results
  const passRateResult = await db
    .select({
      total: sql<number>`count(*)::int`,
      passed: sql<number>`sum(case when ${results.passed} = 'true' then 1 else 0 end)::int`,
    })
    .from(results)
    .where(filters.exam_id ? eq(results.exam_id, filters.exam_id) : undefined);

  const total = passRateResult[0]?.total ?? 0;
  const passed = passRateResult[0]?.passed ?? 0;
  const passRate = total > 0 ? Math.round((passed / total) * 100 * 100) / 100 : 0;

  // Top performers
  const topPerformers = await db
    .select({
      student_id: results.student_id,
      total_marks: results.total_marks,
      percentage: results.percentage,
      grade: results.grade,
      rank: results.rank,
      first_name: users.first_name,
      last_name: users.last_name,
    })
    .from(results)
    .innerJoin(students, eq(results.student_id, students.id))
    .innerJoin(users, eq(students.user_id, users.id))
    .where(filters.exam_id ? eq(results.exam_id, filters.exam_id) : undefined)
    .orderBy(sql`${results.percentage} desc`)
    .limit(10);

  return {
    avg_marks_by_subject: avgBySubject,
    class_pass_rate: passRate,
    top_performers: topPerformers,
  };
};

export const getAttendanceOverview = async (
  filters: AttendanceOverviewFilters
) => {
  const fromDate = filters.from_date ?? new Date().toISOString().split("T")[0];
  const toDate = filters.to_date ?? new Date().toISOString().split("T")[0];

  // Institution-wide attendance rate
  const overallResult = await db.execute(
    sql`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) AS present_count,
        CASE WHEN COUNT(*) = 0 THEN 0
          ELSE ROUND(100.0 * SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) / COUNT(*), 2)
        END AS rate
      FROM attendance
      WHERE date BETWEEN ${fromDate}::date AND ${toDate}::date
    `
  );

  // Class-wise breakdown
  const classBreakdown = await db.execute(
    sql`
      SELECT
        a.class_id,
        c.name AS class_name,
        COUNT(*) AS total,
        SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) AS present_count,
        ROUND(100.0 * SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) / COUNT(*), 2) AS rate
      FROM attendance a
      INNER JOIN classes c ON a.class_id = c.id
      WHERE a.date BETWEEN ${fromDate}::date AND ${toDate}::date
      GROUP BY a.class_id, c.name
      ORDER BY rate DESC
    `
  );

  const overall = overallResult.rows[0] as any;

  return {
    from_date: fromDate,
    to_date: toDate,
    overall: {
      total_records: Number(overall?.total ?? 0),
      present_count: Number(overall?.present_count ?? 0),
      attendance_rate: Number(overall?.rate ?? 0),
    },
    class_breakdown: classBreakdown.rows,
  };
};

export const getFinancialSummary = async (
  filters: FinancialSummaryFilters
) => {
  const conditions: any[] = [eq(payments.status, "success" as any)];
  const dueConditions: any[] = [sql`${invoices.status} != 'paid'`];

  if (filters.academic_year) {
    conditions.push(eq(fee_structures.academic_year, filters.academic_year));
    dueConditions.push(eq(fee_structures.academic_year, filters.academic_year));
  }

  if (filters.month) {
    conditions.push(
      sql`to_char(${payments.payment_date}, 'YYYY-MM') = ${filters.month}`
    );
  }

  const [revenueResult, duesResult, categoryBreakdown] = await Promise.all([
    db
      .select({ total: sql<number>`coalesce(sum(${payments.amount}), 0)::real` })
      .from(payments)
      .innerJoin(invoices, eq(payments.invoice_id, invoices.id))
      .innerJoin(fee_structures, eq(invoices.fee_structure_id, fee_structures.id))
      .where(and(...conditions)),
    db
      .select({
        total: sql<number>`coalesce(sum(${invoices.amount} - coalesce(${invoices.concession_amount}, 0)), 0)::real`,
      })
      .from(invoices)
      .innerJoin(fee_structures, eq(invoices.fee_structure_id, fee_structures.id))
      .where(and(...dueConditions)),
    db
      .select({
        academic_year: fee_structures.academic_year,
        total_invoiced: sql<number>`coalesce(sum(${invoices.amount}), 0)::real`,
        total_collected: sql<number>`coalesce(sum(case when ${payments.status} = 'success' then ${payments.amount} else 0 end), 0)::real`,
      })
      .from(invoices)
      .innerJoin(fee_structures, eq(invoices.fee_structure_id, fee_structures.id))
      .leftJoin(payments, eq(payments.invoice_id, invoices.id))
      .groupBy(fee_structures.academic_year),
  ]);

  const totalRevenue = revenueResult[0]?.total ?? 0;
  const totalDues = duesResult[0]?.total ?? 0;
  const totalInvoiced = categoryBreakdown.reduce((sum, r) => sum + r.total_invoiced, 0);
  const collectionEfficiency = totalInvoiced > 0
    ? Math.round((totalRevenue / totalInvoiced) * 100 * 100) / 100
    : 0;

  return {
    total_revenue: totalRevenue,
    total_dues: totalDues,
    collection_efficiency_percent: collectionEfficiency,
    category_breakdown: categoryBreakdown,
  };
};

export const getEnrollmentTrends = async (
  filters: EnrollmentTrendsFilters
) => {
  // Enrollment per academic year via classes and students
  const trends = await db.execute(
    sql`
      SELECT
        ay.name AS academic_year,
        ay.start_date,
        COUNT(DISTINCT s.id) AS student_count
      FROM academic_years ay
      LEFT JOIN classes c ON c.academic_year_id = ay.id
      LEFT JOIN students s ON s.class_id = c.id
      ${filters.from_year ? sql`WHERE ay.name >= ${filters.from_year}` : sql``}
      ${filters.to_year
        ? (filters.from_year
            ? sql`AND ay.name <= ${filters.to_year}`
            : sql`WHERE ay.name <= ${filters.to_year}`)
        : sql``}
      GROUP BY ay.id, ay.name, ay.start_date
      ORDER BY ay.start_date ASC
    `
  );

  return trends.rows;
};

export const getTeacherPerformance = async (
  filters: TeacherPerformanceFilters
) => {
  const conditions: any[] = [];
  if (filters.department)
    conditions.push(eq(teachers.department, filters.department));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const teacherList = await db
    .select({
      teacher_id: teachers.id,
      employee_id: teachers.employee_id,
      department: teachers.department,
      first_name: users.first_name,
      last_name: users.last_name,
    })
    .from(teachers)
    .innerJoin(users, eq(teachers.user_id, users.id))
    .where(where);

  const results_list = await Promise.all(
    teacherList.map(async (t) => {
      const [avgRating, leavesCount, classCount] = await Promise.all([
        db
          .select({
            avg: sql<number>`coalesce(round(avg(${teacher_performance.rating})::numeric, 2), 0)::real`,
          })
          .from(teacher_performance)
          .where(eq(teacher_performance.teacher_id, t.teacher_id)),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(teacher_leaves)
          .where(eq(teacher_leaves.teacher_id, t.teacher_id)),
        db
          .select({ count: sql<number>`count(distinct ${teacher_subjects.class_id})::int` })
          .from(teacher_subjects)
          .where(eq(teacher_subjects.teacher_id, t.teacher_id)),
      ]);

      return {
        teacher_id: t.teacher_id,
        employee_id: t.employee_id,
        name: `${t.first_name} ${t.last_name}`,
        department: t.department,
        avg_rating: avgRating[0]?.avg ?? 0,
        leaves_count: leavesCount[0]?.count ?? 0,
        classes_assigned: classCount[0]?.count ?? 0,
      };
    })
  );

  return results_list;
};

export const generateCustomReport = async (filters: CustomReportFilters) => {
  const { module, fields, from_date, to_date, class_id } = filters;

  switch (module) {
    case "attendance": {
      const data = await getAttendanceOverview({ from_date, to_date });
      return { module, data };
    }
    case "fees": {
      const data = await getFinancialSummary({});
      return { module, data };
    }
    case "performance": {
      const data = await getAcademicPerformance({ class_id });
      return { module, data };
    }
    case "enrollment": {
      const data = await getEnrollmentTrends({});
      return { module, data };
    }
    default:
      return {
        module,
        message: `Custom report for module '${module}' not yet implemented`,
        requested_fields: fields,
      };
  }
};

export const exportReport = async (
  type: string,
  format: "pdf" | "excel"
): Promise<{ download_url: null; message: string }> => {
  // Export stub — return queued message
  return {
    download_url: null,
    message: `Export queued: ${type} report in ${format.toUpperCase()} format`,
  };
};
