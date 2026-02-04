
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
  // 현재 실행 중인 페이지의 경로를 파악 (AI Studio Preview 등 환경 대응)
  const currentPath = window.location.pathname;
  const basePath = currentPath.substring(0, currentPath.lastIndexOf('/') + 1);
  
  // 탐색할 경로 리스트 (상대 경로를 우선순위로 둠)
  const pathsToTry = [
    'public/qt.jsonl',      // AI Studio (상대)
    'qt.jsonl',             // Vercel (상대)
    './public/qt.jsonl',    // 명시적 상대
    './qt.jsonl',           // 명시적 상대
    `${basePath}public/qt.jsonl`, // 계산된 경로 1
    `${basePath}qt.jsonl`,        // 계산된 경로 2
    '/qt.jsonl',            // 절대 경로 (Vercel/Local Root)
    '/public/qt.jsonl'      // 절대 경로 (Public Root)
  ];
  
  let response: Response | null = null;
  const timestamp = Date.now();

  try {
    console.log(`[DataLoad] 데이터 탐색 시작 (Base: ${basePath})`);
    
    for (const path of pathsToTry) {
      try {
        const targetUrl = `${path}?t=${timestamp}`;
        const res = await fetch(targetUrl, {
          method: 'GET',
          headers: {
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
          }
        });

        if (res.ok) {
          const contentType = res.headers.get("content-type") || "";
          // 404 페이지가 HTML로 리다이렉트 되는 경우(SPA 설정)를 걸러냄
          if (contentType.includes("text/html")) {
            continue;
          }
          
          console.log(`[DataLoad] 파일 발견: ${path}`);
          response = res;
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (!response || !response.ok) {
      console.warn('[DataLoad] 파일을 찾을 수 없습니다.');
      return { users: [], auth: [] };
    }

    const text = await response.text();
    if (!text || text.trim().length === 0) {
      return { users: [], auth: [] };
    }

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
        const weeksWithDisplayId = monthWeeks.map((mw, idx) => ({
          ...mw,
          displayId: idx + 1
        }));
        
        return {
          monthName,
          weeks: weeksWithDisplayId
        };
      });

      const monthOrder = ["11월", "12월", "1월", "2월", "3월"];
      months.sort((a, b) => monthOrder.indexOf(a.monthName) - monthOrder.indexOf(b.monthName));

      users.push({ name, months });
      auth.push({ name, password });
    });

    return { users, auth };
  } catch (error) {
    console.error('[DataLoad] 치명적 오류:', error);
    return { users: [], auth: [] };
  }
};
