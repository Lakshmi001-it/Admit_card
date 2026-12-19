import * as XLSX from "xlsx";
import { parseExcelDateValue, normalizeClassKey } from "@/lib/excelParser";
import type { ScheduleEntry, StudentRecord } from "@/types/admitCard";

export const SAMPLE_STUDENT_ROWS = [
  { "Roll No": 1, "Student Name": "Aarav Sharma", Class: "1", Section: "A" },
  { "Roll No": 2, "Student Name": "Ananya Gowda", Class: "1", Section: "A" },
  { "Roll No": 3, "Student Name": "Bhuvan Rao", Class: "1", Section: "A" },
  { "Roll No": 4, "Student Name": "Diya Kulkarni", Class: "1", Section: "B" },
  { "Roll No": 5, "Student Name": "Harshith Kumar", Class: "2", Section: "A" },
  { "Roll No": 6, "Student Name": "Kavya Shetty", Class: "2", Section: "A" },
];

export const SAMPLE_SCHEDULE_ROWS = [
  { Class: "1", Date: "2026-12-14", Subject: "Kannada", Time: "09:30 AM - 11:30 AM" },
  { Class: "1", Date: "2026-12-15", Subject: "English", Time: "09:30 AM - 11:30 AM" },
  { Class: "1", Date: "2026-12-16", Subject: "Hindi", Time: "09:30 AM - 11:30 AM" },
  { Class: "1", Date: "2026-12-17", Subject: "EVS", Time: "09:30 AM - 11:30 AM" },
  { Class: "1", Date: "2026-12-18", Subject: "Maths", Time: "09:30 AM - 12:00 PM" },
  { Class: "1", Date: "2026-12-19", Subject: "GK", Time: "09:30 AM - 10:30 AM" },
  { Class: "2", Date: "2026-12-14", Subject: "English", Time: "09:30 AM - 11:30 AM" },
  { Class: "2", Date: "2026-12-15", Subject: "Kannada", Time: "09:30 AM - 11:30 AM" },
  { Class: "2", Date: "2026-12-16", Subject: "Maths", Time: "09:30 AM - 12:00 PM" },
  { Class: "2", Date: "2026-12-17", Subject: "Hindi", Time: "09:30 AM - 11:30 AM" },
  { Class: "2", Date: "2026-12-18", Subject: "EVS", Time: "09:30 AM - 11:30 AM" },
  { Class: "2", Date: "2026-12-19", Subject: "GK", Time: "09:30 AM - 10:30 AM" },
];

export function downloadStudentsTemplate(): void {
  const worksheet = XLSX.utils.json_to_sheet(SAMPLE_STUDENT_ROWS);
  worksheet["!cols"] = [{ wch: 10 }, { wch: 24 }, { wch: 10 }, { wch: 10 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Class");
  XLSX.writeFile(workbook, "Sample_Student_List.xlsx");
}

export function downloadScheduleTemplate(): void {
  const worksheet = XLSX.utils.json_to_sheet(SAMPLE_SCHEDULE_ROWS);
  worksheet["!cols"] = [{ wch: 10 }, { wch: 14 }, { wch: 18 }, { wch: 22 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "schedule");
  XLSX.writeFile(workbook, "Sample_Exam_Schedule.xlsx");
}

export function downloadCombinedTemplate(): void {
  const studentSheet = XLSX.utils.json_to_sheet(SAMPLE_STUDENT_ROWS);
  studentSheet["!cols"] = [{ wch: 10 }, { wch: 24 }, { wch: 10 }, { wch: 10 }];

  const scheduleSheet = XLSX.utils.json_to_sheet(SAMPLE_SCHEDULE_ROWS);
  scheduleSheet["!cols"] = [{ wch: 10 }, { wch: 14 }, { wch: 18 }, { wch: 22 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, studentSheet, "Class");
  XLSX.utils.book_append_sheet(workbook, scheduleSheet, "schedule");
  XLSX.writeFile(workbook, "Sample_Admit_Card_Workbook.xlsx");
}

export function buildSampleData(): {
  students: StudentRecord[];
  schedule: ScheduleEntry[];
} {
  const students: StudentRecord[] = SAMPLE_STUDENT_ROWS.map((row, idx) => ({
    id: `sample-student-${idx + 1}`,
    rollNo: String(row["Roll No"]),
    studentName: row["Student Name"],
    className: String(row.Class),
    classKey: normalizeClassKey(row.Class),
    section: row.Section,
    sectionKey: normalizeClassKey(row.Section),
  }));

  const schedule: ScheduleEntry[] = SAMPLE_SCHEDULE_ROWS.map((row, idx) => {
    const parsedDate = parseExcelDateValue(row.Date);
    return {
      id: `sample-schedule-${idx + 1}`,
      className: String(row.Class),
      classKey: normalizeClassKey(row.Class),
      rawDate: row.Date,
      displayDate: parsedDate.displayDate,
      day: parsedDate.day,
      subject: row.Subject,
      time: row.Time,
      sortTimestamp: parsedDate.sortTimestamp,
      rowOrder: idx,
    };
  });

  return { students, schedule };
}
