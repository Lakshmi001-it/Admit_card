export interface StudentRecord {
  id: string;
  rollNo: string;
  studentName: string;
  className: string;
  classKey: string;
  section: string;
  sectionKey: string;
}

export interface ScheduleEntry {
  id: string;
  className: string;
  classKey: string;
  rawDate: string;
  displayDate: string;
  day: string;
  subject: string;
  time: string;
  sortTimestamp: number;
  rowOrder: number;
}

export interface SchoolSettings {
  schoolName: string;
  affiliationLine: string;
  campusAddress: string;
  examTitle: string;
  instructions: string;
  logoDataUrl: string | null;
  logoFileName: string | null;
  principalSignDataUrl: string | null;
  principalSignFileName: string | null;
  classTeacherSignDataUrl: string | null;
  classTeacherSignFileName: string | null;
  showPhotoBox: boolean;
  cardsPerPage: 2 | 3;
}

export interface ParseErrorInfo {
  title: string;
  message: string;
  expectedColumns?: string[];
  foundColumns?: string[];
}

export interface ParseResult<T> {
  data: T[];
  sheetName: string;
  foundColumns: string[];
  skippedRows: number;
  warnings: string[];
  error?: ParseErrorInfo;
}

export interface CombinedParseResult {
  isCombined: boolean;
  students?: ParseResult<StudentRecord>;
  schedule?: ParseResult<ScheduleEntry>;
  error?: ParseErrorInfo;
}

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  schoolName: "Sri Nirvanaswamy Public School",
  affiliationLine: "Affiliated to CBSE, New Delhi (Aff No. 830465)",
  campusAddress: "Sri Degula Math Educational Campus, Kanakapura",
  examTitle: "ADMIT CARD - FA 1",
  instructions: "",
  logoDataUrl: null,
  logoFileName: null,
  principalSignDataUrl: null,
  principalSignFileName: null,
  classTeacherSignDataUrl: null,
  classTeacherSignFileName: null,
  showPhotoBox: false,
  cardsPerPage: 3,
};

export const SAMPLE_DEFAULT_INSTRUCTIONS = [
  "Students must bring this Admit Card to the examination hall every day.",
  "Report to the examination hall at least 15 minutes before the scheduled start time.",
  "Carry your own stationery items; borrowing inside the hall is strictly prohibited.",
].join("\n");
