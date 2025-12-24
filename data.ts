
import { UserData, AuthData, MonthGroup, WeekRecord, DayRecord } from './types';

const rawCSV = `이름,비밀번호,11월 11일,11월 12일,11월 13일,11월 14일,11월 15일,합계,횟수미달여부,벌금납부여부,11월 16일,11월 17일,11월 18일,11월 19일,11월 20일,11월 21일,11월 22일,합계,횟수미달여부,벌금납부여부,11월 23일,11월 24일,11월 25일,11월 26일,11월 27일,11월 28일,11월 29일,합계,조건만족여부,벌금납부여부,11월 30일,12월 1일,12월 2일,12월 3일,12월 4일,12월 5일,12월 6일,합계,횟수미달여부,벌금납부여부,12월 7일,12월 8일,12월 9일,12월 10일,12월 11일,12월 12일,12월 13일,합계,횟수미달여부,벌금납부여부,12월 14일,12월 15일,12월 16일,12월 17일,12월 18일,12월 19일,12월 20일,합계,횟수미달여부,벌금납부여부,,,,,,,,,,,,,,,
,,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,,,,,,,,,,,,,,,
박민우,"""0912""",,o,,o,o,3,,,o,o,,o,,,,3,,,,,,,o,o,o,3,,,,,,,o,o,o,3,,,,,,,o,o,,2,,,,o,o,o,o,o,,5,,,,,,,,,,,,,,,,,
권찬유,"""1025""",,o,,o,,2,,,,,o,,,o,,2,,,,o,o,,o,,,3,,,,o,o,o,o,o,o,6,,,,o,o,o,,o,,4,,,,,o,,,o,,2,,,,,,,,,,,,,,,,,
김다영,"""0314""",,o,o,,o,3,,,,,o,o,,,o,3,,,o,o,o,o,o,o,o,7,,,,o,o,o,o,o,o,6,,,,,,,o,o,o,3,,,,,o,o,,,,2,,,,,,,,,,,,,,,,,
남동훈,"""0412""",,,,o,o,2,,,,,,,,o,o,2,,,,,o,,,,o,2,,,,,,,,,,0,o,o,,,,,,,,0,o,o,,,,,,,,0,o,o,,,,,,,,,,,,,,,
민신영,"""0512""",,,,,,0,,,,,,,,,,0,,,,,o,o,o,,,3,,,,o,o,o,,o,,4,,,,,,o,o,,,2,,,,,o,o,,,,2,,,,,,,,,,,,,,,,,
박채경,"""0000""",,,o,o,,2,,,,,o,,,,,1,o,x,,o,,,,o,,2,,,,,,o,,,,1,o,o,,,,o,,,,1,o,x,,,o,o,,o,,3,,,,,,,,,,,,,,,,,
오채은,"""0618""",,,,o,o,2,,,,,,,,,,0,o,o,,o,,,o,,,2,,,,,,,,,,0,o,o,,,,,,,o,1,o,x,,,,,,,,0,o,x,,,,,,,,,,,,,,,
오혜민,"""1127""",o,o,o,o,o,5,,,,o,o,o,o,o,o,6,,,,o,,o,o,o,o,5,,,,o,o,o,,o,o,5,,,,,o,,o,o,o,4,,,,o,,,,o,o,3,,,,,,,,,,,,,,,,,
이창현,"""0903""",o,o,o,o,o,5,,,,o,o,o,o,o,,5,,,,o,o,o,o,o,o,6,,,o,o,o,o,o,o,o,7,,,,o,o,,o,o,o,5,,,,o,o,o,o,,,4,,,,,,,,,,,,,,,,,`;

export const parseData = (): { users: UserData[], auth: AuthData[] } => {
  const lines = rawCSV.split('\n').filter(line => line.trim().length > 0);
  const headerRow = lines[0].split(',');
  const dayNameRow = lines[1].split(',');
  const memberLines = lines.slice(2);

  const authList: AuthData[] = [];
  const users: UserData[] = [];

  // Adjusted offsets for Week 1 (starts at index 2), Week 2 (starts at index 10), etc.
  const weekStructures = [
    { start: 2, count: 5, meta: 7 },  // W1: 2-6 (5 days), 7 (total), 9 (paid)
    { start: 10, count: 7, meta: 17 }, // W2: 10-16 (7 days), 17 (total), 19 (paid)
    { start: 20, count: 7, meta: 27 }, // W3: 20-26 (7 days), 27 (total), 29 (paid)
    { start: 30, count: 7, meta: 37 }, // W4: 30-36 (7 days), 37 (total), 39 (paid)
    { start: 40, count: 7, meta: 47 }, // W5: 40-46 (7 days), 47 (total), 49 (paid)
    { start: 50, count: 7, meta: 57 }, // W6: 50-56 (7 days), 57 (total), 59 (paid)
  ];

  memberLines.forEach((line) => {
    const cells = line.split(',');
    const name = cells[0].trim();
    if (!name) return;

    // Extract and clean password from index 1 (e.g., """0912""" -> 0912)
    const password = (cells[1] || "").replace(/"/g, '').trim();
    authList.push({ name, password });

    const allWeeks: WeekRecord[] = [];

    weekStructures.forEach((struct, idx) => {
      const days: DayRecord[] = [];
      for (let i = 0; i < struct.count; i++) {
        const colIdx = struct.start + i;
        const val = (cells[colIdx] || "").toLowerCase().trim();
        days.push({
          date: headerRow[colIdx] || "",
          day: dayNameRow[colIdx] || "",
          checked: val === 'o' || val === 'x' ? true : false,
        });
      }

      const total = parseInt(cells[struct.meta]) || 0;
      // 한 주에 QT를 2회 미만 하면 벌금 대상
      const isUnmet = total < 2;
      const isFinePaid = (cells[struct.meta + 2] || "").toLowerCase().includes('o');

      allWeeks.push({
        id: idx + 1,
        weekRange: `${days[0].date} ~ ${days[days.length - 1].date}`,
        days,
        total,
        isUnmet,
        isFinePaid,
      });
    });

    const monthsMap = new Map<string, WeekRecord[]>();
    allWeeks.forEach(w => {
      const monthPart = w.days[0].date.split(' ')[0];
      if (!monthsMap.has(monthPart)) {
        monthsMap.set(monthPart, []);
      }
      monthsMap.get(monthPart)?.push(w);
    });

    const months: MonthGroup[] = Array.from(monthsMap.entries()).map(([monthName, weeks]) => ({
      monthName,
      weeks: weeks.map((w, i) => ({ ...w, id: i + 1 }))
    }));

    users.push({ name, months });
  });

  return { users, auth: authList };
};
