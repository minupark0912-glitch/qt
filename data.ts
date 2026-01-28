
import { UserData, AuthData, MonthGroup, WeekRecord, DayRecord } from './types';

const rawCSV = `이름,비밀번호,11월 11일,11월 12일,11월 13일,11월 14일,11월 15일,합계,횟수미달여부,벌금납부여부,11월 16일,11월 17일,11월 18일,11월 19일,11월 20일,11월 21일,11월 22일,합계,횟수미달여부,벌금납부여부,11월 23일,11월 24일,11월 25일,11월 26일,11월 27일,11월 28일,11월 29일,합계,조건만족여부,벌금납부여부,11월 30일,12월 1일,12월 2일,12월 3일,12월 4일,12월 5일,12월 6일,합계,횟수미달여부,벌금납부여부,12월 7일,12월 8일,12월 9일,12월 10일,12월 11일,12월 12일,12월 13일,합계,횟수미달여부,벌금납부여부,12월 14일,12월 15일,12월 16일,12월 17일,12월 18일,12월 19일,12월 20일,합계,횟수미달여부,벌금납부여부,12월 21일,12월 22일,12월 23일,12월 24일,12월 25일,12월 26일,12월 27일,합계,횟수미달여부,벌금납부여부,12월 28일,12월 29일,12월 30일,12월 31일,1월 1일,1월 2일,1월 3일,합계,횟수미달여부,벌금납부여부,1월 4일,1월 5일,1월 6일,1월 7일,1월 8일,1월 9일,1월 10일,합계,횟수미달여부,벌금납부여부,1월 11일,1월 12일,1월 13일,1월 14일,1월 15일,1월 16일,1월 17일,합계,횟수미달여부,벌금납부여부,1월 18일,1월 19일,1월 20일,1월 21일,1월 22일,1월 23일,1월 24일,합계,횟수미달여부,벌금납부여부
,,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,,일,월,화,수,목,금,토,,,
박민우,"""0912""",,o,,o,o,3,,,o,o,,o,,,,3,,,,,,,o,o,o,3,,,,,,,o,o,o,3,,,,,,,o,o,,2,,,,o,o,o,o,o,,5,,,,,o,o,,,o,3,,,,,o,o,o,,,3,,,,,o,,,,,1,o,x,o,,o,,o,o,o,5,,,,,,,o,,,1,o,x
권찬유,"""1025""",,o,,o,,2,,,,,o,,,o,,2,,,,o,o,,o,,,3,,,,o,o,o,o,o,o,6,,,,o,o,o,,o,,4,,,,,o,,,o,,2,,,,,o,o,,o,,3,,,,,o,,,,,1,o,o,,o,o,o,o,,,4,,,,o,o,,o,,,3,,,,o,,o,,o,3,,
김다영,"""0314""",,o,o,,o,3,,,,,o,o,,,o,3,,,o,o,o,o,o,o,o,7,,,,o,o,o,o,o,o,6,,,,,,,o,o,o,3,,,,,o,o,,,,2,,,o,o,,o,,o,o,5,,,o,o,o,,o,o,,5,,,o,o,o,o,o,o,,6,,,o,o,,o,o,o,o,6,,,o,o,o,o,o,,5,,
남동훈,"""0412""",,,,o,o,2,,,,,,,,o,o,2,,,,,o,,,,o,2,,,,,,,,,,0,o,o,,,,,,,,0,o,o,,,,,,,,0,o,o,,,,,,,o,1,o,x,,,,,,,,0,o,x,,,,,o,,o,2,,,,,,,,,,0,o,x,,,,,,,0,o,x
민신영,"""0512""",-,-,-,-,-,0,,,-,-,-,-,-,-,-,0,,,,,o,o,o,,,3,,,,o,o,o,,o,,4,,,,,,o,o,,,2,,,,,o,o,,,,2,,,,,o,,,o,,2,,,,,o,,,o,,2,,,,,o,,o,,,2,,,,o,,,o,,,2,,o,o,,,o,o,,4,,
박채경,"""0604""",,,o,o,,2,,,,,o,,,,,1,o,o,,o,,,,o,,2,,,,,,o,,,,1,o,o,,,,o,,,,1,o,o,,,o,o,,o,,3,,,,,,,,,,0,o,o,,,,,,,,0,o,x,,,,,o,,,1,o,x,,,o,,,,o,2,,,,,,,,0,o,x
오채은,"""0618""",,,,o,o,2,,,,,,,,,,0,o,o,,o,,,o,,,2,,,,,,,,,,0,o,o,,,,,,,o,1,o,o,,,,,,,,0,o,o,,,,,,,,0,o,o,,,,,,,,0,o,o,,,,,,,,0,o,o,,,o,,,,,1,o,x,,,,,,,0,o,x
오혜민,"""1127""",o,o,o,o,o,5,,,,o,o,o,o,o,o,6,,,,o,,o,o,o,o,5,,,,o,o,o,,o,o,5,,,,,o,,o,o,o,4,,,,o,,,,o,o,3,,,,,,,o,,o,2,,,,,,,,o,o,2,,,,,,,o,,o,2,,,,,,,,,,0,o,o,,o,o,o,,o,,4,,
이창현,"""0903""",o,o,o,o,o,5,,,,o,o,o,o,o,,5,,,,o,o,o,o,o,o,6,,,o,o,o,o,o,o,o,7,,,,o,o,,o,o,o,5,,,,o,o,o,o,,,4,,,,,o,o,,,o,3,,,o,o,o,o,o,o,,6,,,o,o,o,,o,,,4,,,o,o,o,o,o,o,,6,,,o,o,o,o,o,,5,,`;

export const parseData = (): { users: UserData[], auth: AuthData[] } => {
  const cleanCSV = rawCSV.replace(/^\uFEFF/, '');
  const lines = cleanCSV.split(/\r?\n/).filter(line => line.trim().length > 0);
  
  if (lines.length < 2) return { users: [], auth: [] };

  const headerRow = lines[0].split(',');
  const dayNameRow = lines[1].split(',');
  const memberLines = lines.slice(2);

  const authList: AuthData[] = [];
  const users: UserData[] = [];

  const weekStructures = [
    { start: 2, count: 5, meta: 7 },
    { start: 10, count: 7, meta: 17 },
    { start: 20, count: 7, meta: 27 },
    { start: 30, count: 7, meta: 37 },
    { start: 40, count: 7, meta: 47 },
    { start: 50, count: 7, meta: 57 },
    { start: 60, count: 7, meta: 67 },
    { start: 70, count: 7, meta: 77 },
    { start: 80, count: 7, meta: 87 },
    { start: 90, count: 7, meta: 97 },
    { start: 100, count: 7, meta: 107 },
  ];

  memberLines.forEach((line) => {
    const cells = line.split(',');
    const name = cells[0]?.replace(/"/g, '').trim();
    if (!name) return;

    const password = (cells[1] || "").replace(/"/g, '').trim();
    authList.push({ name, password });

    const allWeeks: WeekRecord[] = [];

    weekStructures.forEach((struct, idx) => {
      const days: DayRecord[] = [];
      let isNotJoined = true;

      for (let i = 0; i < struct.count; i++) {
        const colIdx = struct.start + i;
        const rawVal = (cells[colIdx] || "").trim().toLowerCase();
        
        let status: 'checked' | 'unchecked' | 'not-joined' = 'unchecked';
        if (rawVal === '-') {
          status = 'not-joined';
        } else if (rawVal === 'o' || rawVal === 'x') {
          status = 'checked';
          isNotJoined = false;
        } else if (rawVal === '') {
          status = 'unchecked';
          isNotJoined = false;
        } else {
          isNotJoined = false;
        }

        days.push({
          date: headerRow[colIdx] || "",
          day: dayNameRow[colIdx] || "",
          status,
        });
      }

      const totalValue = cells[struct.meta];
      const total = totalValue ? parseInt(totalValue) || 0 : 0;
      
      const isUnmet = isNotJoined ? false : total < 2;
      const isFinePaid = (cells[struct.meta + 2] || "").toLowerCase().includes('o');

      allWeeks.push({
        id: idx + 1,
        weekRange: days.length > 0 ? `${days[0].date} ~ ${days[days.length - 1].date}` : "기간 정보 없음",
        days,
        total,
        isUnmet,
        isFinePaid,
        isNotJoined,
      });
    });

    const monthsMap = new Map<string, WeekRecord[]>();
    allWeeks.forEach(w => {
      const firstDay = w.days[0];
      const monthPart = firstDay ? firstDay.date.split(' ')[0] : "알 수 없음";
      if (!monthsMap.has(monthPart)) {
        monthsMap.set(monthPart, []);
      }
      monthsMap.get(monthPart)?.push(w);
    });

    // 주차 ID를 월별로 리셋하지 않고 그대로 유지합니다.
    const months: MonthGroup[] = Array.from(monthsMap.entries()).map(([monthName, weeks]) => ({
      monthName,
      weeks: weeks
    }));

    users.push({ name, months });
  });

  return { users, auth: authList };
};
