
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
  // 환경변수를 설정해두었다면 그것을 쓰고, 없다면 실제 Vercel 주소를 입력하세요.
  const VERCEL_URL = 'https://qt-vert-ten.vercel.app'; 

  // AI Studio Preview 및 다양한 환경에 대응하기 위한 후보 경로들
  const pathsToTry = [
    './qt.jsonl',                              // 1. 현재 경로 (상대)
    '/qt.jsonl',                               // 2. 루트 경로 (Vercel 내부)
    `${VERCEL_URL}/qt.jsonl`,                  // 3. 외부 Vercel 주소 (AI Studio 대응)
    'public/qt.jsonl'                          // 4. 로컬 개발 환경
  ];
  
  let response: Response | null = null;
  const timestamp = Date.now();

  console.log(`[DataLoad] 데이터 탐색 시작...`);
  
  for (const path of pathsToTry) {
    try {
      const targetUrl = path.includes('?') ? `${path}&t=${timestamp}` : `${path}?t=${timestamp}`;
      console.log(`[DataLoad] 시도 중: ${targetUrl}`);
      
      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });

      if (res.ok) {
        const contentType = res.headers.get("content-type") || "";
        // 404 페이지가 HTML(200 OK)로 오는 경우를 걸러냄
        if (contentType.includes("text/html")) {
          console.warn(`[DataLoad] HTML 응답 무시: ${path}`);
          continue;
        }
        
        console.log(`[DataLoad] 파일 연결 성공: ${path}`);
        response = res;
        break;
      }
    } catch (e) {
      console.warn(`[DataLoad] 실패 (${path}):`, e);
      continue;
    }
  }

  if (!response || !response.ok) {
    console.error('[DataLoad] 모든 경로에서 데이터를 찾지 못했습니다.');
    return { users: [], auth: [] };
  }

  try {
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
    console.error('[DataLoad] 텍스트 파싱 오류:', error);
    return { users: [], auth: [] };
  }
};
