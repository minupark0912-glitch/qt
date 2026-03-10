/// <reference types="vite/client" />
import * as XLSX from 'xlsx';
import { AuthData, DayRecord, MonthGroup, UserData, WeekRecord } from './types';

type SheetCell = string | number | boolean | null | undefined;
type SheetRow = SheetCell[];

interface MemberMeta {
  password: string;
  joinedDateValue: number | null;
}

interface FinePayment {
  name: string;
  paidDateValue: number;
  amount: number;
}

interface DateColumn {
  index: number;
  label: string;
  dayLabel: string;
  timeValue: number;
}

interface RawWeekRecord extends Omit<WeekRecord, 'id' | 'displayId' | 'isFinePaid'> {
  isFinePaid: boolean;
  startDateValue: number;
  endDateValue: number;
}

const SHEET_NAME = '\uC774\uB984';
const SHEET_PASSWORD = '\uBE44\uBC00\uBC88\uD638';
const SHEET_JOINED_DATE = 'joinedDate';
const SHEET_FINE_DATE = '\uBC8C\uAE08\uB0A9\uBD80\uC77C';
const SHEET_FINE_AMOUNT = '\uB0A9\uBD80\uC561';
const AUTH_SHEET_CANDIDATES = ['members', 'member', 'auth', 'users', '\uD68C\uC6D0', '\uBA64\uBC84'];
const FINE_SHEET_CANDIDATES = ['fines', 'fine', '\uBC8C\uAE08'];
const DAY_LABELS = ['\uC77C', '\uC6D4', '\uD654', '\uC218', '\uBAA9', '\uAE08', '\uD1A0'];
const MONTH_SHEET_PATTERN = /^\d{2}\.\d{1,2}$/;
const FINE_PER_WEEK = 3000;

export function cleanPassword(rawPw: unknown) {
  return String(rawPw ?? '')
    .replace(/\\/g, '')
    .replace(/"/g, '')
    .trim();
}

const normalizeCell = (value: SheetCell) => String(value ?? '').trim();

const normalizeHeader = (value: SheetCell) =>
  normalizeCell(value).toLowerCase().replace(/\s+/g, '');

const parseMonthSheetKey = (sheetName: string) => {
  const match = sheetName.match(/^(\d{2})\.(\d{1,2})$/);
  if (!match) return null;

  return {
    year: 2000 + Number(match[1]),
    month: Number(match[2])
  };
};

const sortMonthSheetNames = (sheetNames: string[]) =>
  [...sheetNames].sort((left, right) => {
    const leftKey = parseMonthSheetKey(left);
    const rightKey = parseMonthSheetKey(right);

    if (!leftKey || !rightKey) return left.localeCompare(right);
    if (leftKey.year !== rightKey.year) return leftKey.year - rightKey.year;
    return leftKey.month - rightKey.month;
  });

const formatMonthLabel = (sheetName: string) => {
  const match = sheetName.match(/^(\d{2})\.(\d{1,2})$/);
  if (!match) return sheetName;
  return `${match[1]}년 ${match[2].padStart(2, '0')}월`;
};

const getWorkbookUrl = () => {
  const explicitUrl = normalizeCell(import.meta.env.VITE_GOOGLE_SHEET_XLSX_URL);
  if (explicitUrl) return explicitUrl;

  const sheetId = normalizeCell(import.meta.env.VITE_GOOGLE_SHEET_ID);
  if (sheetId) {
    return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx`;
  }

  throw new Error('Missing VITE_GOOGLE_SHEET_XLSX_URL or VITE_GOOGLE_SHEET_ID.');
};

const fetchWorkbook = async () => {
  const response = await fetch(`${getWorkbookUrl()}&t=${Date.now()}`, {
    method: 'GET',
    headers: { 'Cache-Control': 'no-cache' }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch workbook: ${response.status}`);
  }

  const buffer = await response.arrayBuffer();
  return XLSX.read(buffer, { type: 'array' });
};

const findSheetName = (sheetNames: string[], candidates: string[]) => {
  const normalizedMap = new Map(sheetNames.map(name => [normalizeHeader(name), name]));
  for (const candidate of candidates) {
    const found = normalizedMap.get(normalizeHeader(candidate));
    if (found) return found;
  }
  return null;
};

const parseDateValue = (value: SheetCell): number | null => {
  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed || !parsed.y || !parsed.m || !parsed.d) return null;
    return new Date(parsed.y, parsed.m - 1, parsed.d).getTime();
  }

  const normalized = normalizeCell(value);
  if (!normalized) return null;

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return null;

  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
};

const parseMemberMeta = (workbook: XLSX.WorkBook) => {
  const sheetName = findSheetName(workbook.SheetNames, AUTH_SHEET_CANDIDATES);
  if (!sheetName) return new Map<string, MemberMeta>();

  const rows = XLSX.utils.sheet_to_json<SheetRow>(workbook.Sheets[sheetName], {
    header: 1,
    defval: ''
  });

  const headerIndex = rows.findIndex(row =>
    row.some(cell => {
      const normalized = normalizeHeader(cell);
      return normalized === normalizeHeader(SHEET_NAME) || normalized === 'name';
    })
  );

  if (headerIndex < 0) return new Map<string, MemberMeta>();

  const headerRow = rows[headerIndex].map(normalizeHeader);
  const nameIndex = headerRow.findIndex(
    cell => cell === normalizeHeader(SHEET_NAME) || cell === 'name'
  );
  const passwordIndex = headerRow.findIndex(
    cell => cell === normalizeHeader(SHEET_PASSWORD) || cell === 'password' || cell === 'pass'
  );
  const joinedDateIndex = headerRow.findIndex(
    cell => cell === normalizeHeader(SHEET_JOINED_DATE)
  );

  if (nameIndex < 0 || passwordIndex < 0) return new Map<string, MemberMeta>();

  const members = new Map<string, MemberMeta>();

  rows.slice(headerIndex + 1).forEach(row => {
    const name = normalizeCell(row[nameIndex]);
    if (!name) return;

    members.set(name, {
      password: cleanPassword(row[passwordIndex]),
      joinedDateValue: joinedDateIndex >= 0 ? parseDateValue(row[joinedDateIndex]) : null
    });
  });

  return members;
};

const parseAuthSheet = (memberMeta: Map<string, MemberMeta>): AuthData[] =>
  [...memberMeta.entries()].map(([name, meta]) => ({
    name,
    password: meta.password
  }));

const parseFinePayments = (workbook: XLSX.WorkBook): FinePayment[] => {
  const sheetName = findSheetName(workbook.SheetNames, FINE_SHEET_CANDIDATES);
  if (!sheetName) return [];

  const rows = XLSX.utils.sheet_to_json<SheetRow>(workbook.Sheets[sheetName], {
    header: 1,
    defval: ''
  });

  const headerIndex = rows.findIndex(row =>
    row.some(cell => {
      const normalized = normalizeHeader(cell);
      return normalized === normalizeHeader(SHEET_NAME) || normalized === 'name';
    })
  );

  if (headerIndex < 0) return [];

  const headerRow = rows[headerIndex].map(normalizeHeader);
  const nameIndex = headerRow.findIndex(
    cell => cell === normalizeHeader(SHEET_NAME) || cell === 'name'
  );
  const paidDateIndex = headerRow.findIndex(cell => cell === normalizeHeader(SHEET_FINE_DATE));
  const amountIndex = headerRow.findIndex(cell => cell === normalizeHeader(SHEET_FINE_AMOUNT));

  if (nameIndex < 0 || paidDateIndex < 0 || amountIndex < 0) return [];

  return rows
    .slice(headerIndex + 1)
    .map(row => {
      const name = normalizeCell(row[nameIndex]);
      const paidDateValue = parseDateValue(row[paidDateIndex]);
      const amount = Number(row[amountIndex]) || 0;

      if (!name || paidDateValue === null || amount <= 0) return null;

      return { name, paidDateValue, amount };
    })
    .filter((item): item is FinePayment => item !== null)
    .sort((left, right) => left.paidDateValue - right.paidDateValue);
};

const buildFinePaidTotals = (finePayments: FinePayment[]) => {
  const paidTotals = new Map<string, number>();

  finePayments.forEach(payment => {
    const current = paidTotals.get(payment.name) ?? 0;
    paidTotals.set(payment.name, current + payment.amount);
  });

  return paidTotals;
};

const resolveColumnYear = (sheetYear: number, sheetMonth: number, parsedMonth: number) => {
  if (sheetMonth === 1 && parsedMonth === 12) return sheetYear - 1;
  if (sheetMonth === 12 && parsedMonth === 1) return sheetYear + 1;
  return sheetYear;
};

const parseDateColumn = (
  value: SheetCell,
  index: number,
  dayLabel: string,
  sheetYear: number,
  sheetMonth: number
): DateColumn | null => {
  if (typeof value !== 'number') return null;

  const parsed = XLSX.SSF.parse_date_code(value);
  if (!parsed || !parsed.m || !parsed.d) return null;

  const year = resolveColumnYear(sheetYear, sheetMonth, parsed.m);
  const timeValue = new Date(year, parsed.m - 1, parsed.d).getTime();
  const date = new Date(timeValue);
  return {
    index,
    label: `${date.getMonth() + 1}\uC6D4 ${date.getDate()}\uC77C`,
    dayLabel: dayLabel || DAY_LABELS[date.getDay()],
    timeValue
  };
};

const isTruthyMarker = (value: SheetCell) => {
  if (typeof value === 'boolean') return value;
  const normalized = normalizeCell(value).toLowerCase();
  return normalized === 'o' || normalized === 'true' || normalized === '1' || normalized === 'y';
};

const isNotJoinedMarker = (value: SheetCell) => normalizeCell(value) === '-';

const parseDayStatus = (value: SheetCell): DayRecord['status'] => {
  if (isNotJoinedMarker(value)) return 'not-joined';
  if (isTruthyMarker(value)) return 'checked';
  return 'unchecked';
};

const buildWeekRanges = (dateColumns: DateColumn[]) => {
  const ranges: Array<{ start: number; end: number }> = [];
  if (dateColumns.length === 0) return ranges;

  let start = 0;
  for (let index = 1; index < dateColumns.length; index += 1) {
    if (dateColumns[index].dayLabel === '\uC77C') {
      ranges.push({ start, end: index - 1 });
      start = index;
    }
  }

  ranges.push({ start, end: dateColumns.length - 1 });
  return ranges;
};

const parseMonthlySheets = (
  workbook: XLSX.WorkBook,
  memberMeta: Map<string, MemberMeta>
) => {
  const monthSheetNames = sortMonthSheetNames(
    workbook.SheetNames.filter(sheetName => MONTH_SHEET_PATTERN.test(sheetName))
  );
  const userMonths = new Map<string, Map<string, RawWeekRecord[]>>();

  for (const sheetName of monthSheetNames) {
    const sheetKey = parseMonthSheetKey(sheetName);
    if (!sheetKey) continue;

    const rows = XLSX.utils.sheet_to_json<SheetRow>(workbook.Sheets[sheetName], {
      header: 1,
      defval: ''
    });

    if (rows.length < 3) continue;

    const headerRow = rows[0] ?? [];
    const weekdayRow = rows[1] ?? [];
    const dateColumns = headerRow
      .map((cell, index) =>
        parseDateColumn(
          cell,
          index,
          normalizeCell(weekdayRow[index]),
          sheetKey.year,
          sheetKey.month
        )
      )
      .filter((item): item is DateColumn => item !== null)
      .sort((left, right) => left.index - right.index);

    if (dateColumns.length === 0) continue;

    const weekRanges = buildWeekRanges(dateColumns);

    for (const row of rows.slice(2)) {
      const userName = normalizeCell(row[0]);
      if (!userName) continue;

      const joinedDateValue = memberMeta.get(userName)?.joinedDateValue ?? null;
      const monthMap = userMonths.get(userName) ?? new Map<string, RawWeekRecord[]>();
      const existingWeeks = monthMap.get(sheetName) ?? [];

      const parsedWeeks = weekRanges.map(range => {
        const columns = dateColumns.slice(range.start, range.end + 1);
        const days: DayRecord[] = columns.map(column => ({
          date: column.label,
          day: column.dayLabel,
          status:
            joinedDateValue !== null && column.timeValue < joinedDateValue
              ? 'not-joined'
              : parseDayStatus(row[column.index])
        }));

        const total = days.filter(day => day.status === 'checked').length;
        const isNotJoined = days.every(day => day.status === 'not-joined');
        const endDateValue = columns[columns.length - 1].timeValue;

        return {
          weekRange: `${columns[0].label} - ${columns[columns.length - 1].label}`,
          days,
          total,
          isUnmet: !isNotJoined && total < 2,
          isFinePaid: false,
          isNotJoined,
          startDateValue: columns[0].timeValue,
          endDateValue
        };
      });

      monthMap.set(sheetName, [...existingWeeks, ...parsedWeeks]);
      userMonths.set(userName, monthMap);
    }
  }

  return { monthSheetNames, userMonths };
};

const applyFinePayments = (
  userMonths: Map<string, Map<string, RawWeekRecord[]>>,
  finePayments: FinePayment[]
) => {
  const paymentsByUser = new Map<string, FinePayment[]>();
  finePayments.forEach(payment => {
    const existing = paymentsByUser.get(payment.name) ?? [];
    existing.push(payment);
    paymentsByUser.set(payment.name, existing);
  });

  for (const [userName, monthMap] of userMonths.entries()) {
    const weeks = [...monthMap.values()]
      .flat()
      .sort((left, right) => left.startDateValue - right.startDateValue);
    const unpaidWeeks = weeks.filter(week => week.isUnmet);
    const payments = paymentsByUser.get(userName) ?? [];

    let nextWeekIndex = 0;
    for (const payment of payments) {
      let remainingCount = Math.floor(payment.amount / FINE_PER_WEEK);

      while (remainingCount > 0 && nextWeekIndex < unpaidWeeks.length) {
        const targetWeek = unpaidWeeks[nextWeekIndex];
        targetWeek.isFinePaid = true;
        nextWeekIndex += 1;
        remainingCount -= 1;
      }
    }
  }
};

const buildUserData = (
  userName: string,
  monthSheetNames: string[],
  userMonths: Map<string, Map<string, RawWeekRecord[]>>,
  finePaidTotals: Map<string, number>
): UserData => {
  const monthMap = userMonths.get(userName) ?? new Map<string, RawWeekRecord[]>();
  let nextWeekId = 1;

  const months: MonthGroup[] = monthSheetNames
    .map(monthName => {
      const weeks = [...(monthMap.get(monthName) ?? [])]
        .sort((left, right) => left.startDateValue - right.startDateValue)
        .map((week, index) => ({
          id: nextWeekId++,
          displayId: index + 1,
          weekRange: week.weekRange,
          days: week.days,
          total: week.total,
          isUnmet: week.isUnmet,
          isFinePaid: week.isFinePaid,
          isNotJoined: week.isNotJoined
        }));

      if (weeks.length === 0) return null;
      return { monthName: formatMonthLabel(monthName), weeks };
    })
    .filter((month): month is MonthGroup => month !== null);

  return {
    name: userName,
    months,
    finePaidAmount: finePaidTotals.get(userName) ?? 0
  };
};

export const fetchData = async (): Promise<{ users: UserData[]; auth: AuthData[] }> => {
  try {
    const workbook = await fetchWorkbook();
    const memberMeta = parseMemberMeta(workbook);
    const auth = parseAuthSheet(memberMeta);
    const finePayments = parseFinePayments(workbook);
    const finePaidTotals = buildFinePaidTotals(finePayments);
    const { monthSheetNames, userMonths } = parseMonthlySheets(workbook, memberMeta);

    applyFinePayments(userMonths, finePayments);

    const orderedNames: string[] = [];
    const seenNames = new Set<string>();

    for (const item of auth) {
      if (!item.name || seenNames.has(item.name)) continue;
      orderedNames.push(item.name);
      seenNames.add(item.name);
    }

    for (const userName of userMonths.keys()) {
      if (seenNames.has(userName)) continue;
      orderedNames.push(userName);
      seenNames.add(userName);
    }

    return {
      users: orderedNames.map(userName =>
        buildUserData(userName, monthSheetNames, userMonths, finePaidTotals)
      ),
      auth
    };
  } catch (error) {
    console.error('[DataLoad] failed to load Google Sheet workbook', error);
    return { users: [], auth: [] };
  }
};
