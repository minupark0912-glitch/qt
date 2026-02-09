
import { UserData, AuthData, WeekRecord, DayRecord, MonthGroup } from './types';

const DAYS_NAME = ['일', '월', '화', '수', '목', '금', '토'];

const getDayLabel = (dateStr: string): string => {
  try {
    const match = dateStr.match(/(\d+)월\s+(\d+)일/);
    if (!match) return '-';
    const month = parseInt(match[1]);
    const day = parseInt(match[2]);
    const year = month >= 11 ? 2024 : 2025;
    const date = new Date(year, month - 1, day);
    return DAYS_NAME[date.getDay()];
  } catch {
    return '-';
  }
};

export const fetchData = async (): Promise<{ users: UserData[], auth: AuthData[] }> => {
  // 다양한 호스팅 환경에 대응하기 위한 경로 리스트
  const pathsToTry = [
    'qt.jsonl',
    './qt.jsonl',
    '/qt.jsonl'
  ];
  
  let response: Response | null = null;
  const timestamp = Date.now();

  console.log(`[DataLoad] 데이터 탐색 시작...`);
  
  for (const path of pathsToTry) {
    try {
      // 캐시 방지를 위해 타임스탬프 추가
      const targetUrl = `${path}?t=${timestamp}`;
      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: { 'Cache-Control': 'no-cache' }
      });

      if (res.ok) {
        const contentType = res.headers.get("content-type") || "";
        // 일부 서버는 404일 때 HTML 페이지를 200 OK로 주므로 이를 걸러냄
        if (contentType.includes("text/html")) {
          continue;
        }
        response = res;
        console.log(`[DataLoad] 성공: ${path}`);
        break;
      }
    } catch (e) {
      console.warn(`[DataLoad] 시도 실패 (${path}):`, e);
      continue;
    }
  }

  // 모든 경로 실패 시 마지막 수단으로 외부 Vercel 주소 시도 (CORS 허용 시)
  if (!response) {
    try {
      const backupUrl = `https://qt-vert-ten.vercel.app/qt.jsonl?t=${timestamp}`;
      const res = await fetch(backupUrl);
      if (res.ok) response = res;
    } catch (e) {
      console.error('[DataLoad] 백업 경로까지 모두 실패했습니다.');
    }
  }

  if (!response || !response.ok) {
    return { users: [], auth: [] };
  }

  try {
    const text = await response.text();
    if (!text || text.trim().length === 0) return { users: [], auth: [] };

    const lines = text.split(/\r?\n/);
    const users: UserData[] = [];
    const auth: AuthData[] = [];

    lines.forEach((line) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return;
      
      let item: any;
      try {
        item = JSON.parse(trimmedLine);
      } catch (e) {
        return;
      }

      const name = item["이름"];
      if (!name) return;

      let rawPw = item["비밀번호"] !== undefined ? item["비밀번호"] : "";
      const password = String(rawPw).replace(/\\/g, '').replace(/"/g, '').trim();

      const allWeeks: WeekRecord[] = [];
      const keys = Object.keys(item);
      
      let tempDays: DayRecord[] = [];
      let tempTotal = 0;
      let tempUnmet = false;
      let tempFinePaid = false;
      let weekCount = 0;

      keys.forEach((key) => {
        if (key.includes('월') && key.includes('일')) {
          const val = item[key];
          tempDays.push({
            date: key,
            day: getDayLabel(key),
            status: val === 'o' ? 'checked' : (val === '-' ? 'not-joined' : 'unchecked')
          });
        } 
        else if (key.startsWith('합계')) {
          tempTotal = parseFloat(item[key]) || 0;
        } 
        else if (key.includes('미달') || key.includes('조건만족')) {
          // 'o'가 미달(Failure)임을 의미한다고 가정
          tempUnmet = item[key] === 'o';
        } 
        else if (key.includes('벌금납부')) {
          tempFinePaid = item[key] === 'o';
          
          if (tempDays.length > 0) {
            weekCount++;
            allWeeks.push({
              id: weekCount,
              weekRange: `${tempDays[0].date} - ${tempDays[tempDays.length - 1].date}`,
              days: [...tempDays],
              total: tempTotal,
              isUnmet: tempUnmet,
              isFinePaid: tempFinePaid,
              isNotJoined: tempDays.every(d => d.status === 'not-joined')
            });
          }
          tempDays = [];
          tempTotal = 0;
          tempUnmet = false;
          tempFinePaid = false;
        }
      });

      const monthsMap: Record<string, WeekRecord[]> = {};
      allWeeks.forEach(w => {
        const monthName = w.days[0].date.split('월')[0].trim() + "월";
        if (!monthsMap[monthName]) monthsMap[monthName] = [];
        monthsMap[monthName].push(w);
      });

      const months: MonthGroup[] = Object.entries(monthsMap).map(([monthName, monthWeeks]) => {
        return {
          monthName,
          weeks: monthWeeks.map((mw, idx) => ({ ...mw, displayId: idx + 1 }))
        };
      });

      const monthOrder = ["11월", "12월", "1월", "2월", "3월"];
      months.sort((a, b) => monthOrder.indexOf(a.monthName) - monthOrder.indexOf(b.monthName));

      users.push({ name, months });
      auth.push({ name, password });
    });

    return { users, auth };
  } catch (error) {
    console.error('[DataLoad] 파싱 오류:', error);
    return { users: [], auth: [] };
  }
};
