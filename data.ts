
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

export const fetchData = async (): Promise<{ users: UserData[], auth: AuthData[], error?: string }> => {
  // 시도할 경로 목록 (환경마다 다를 수 있음)
  const pathsToTry = ['./qt.jsonl', 'qt.jsonl', '/qt.jsonl'];
  let lastError = "";
  let response: Response | null = null;
  let successfulPath = "";

  try {
    for (const path of pathsToTry) {
      try {
        // 캐시를 무시하고 서버에서 직접 가져오도록 강제
        const res = await fetch(path, { 
          cache: 'reload',
          headers: { 'Pragma': 'no-cache', 'Cache-Control': 'no-cache' }
        });
        
        if (res.ok) {
          response = res;
          successfulPath = new URL(path, window.location.href).href;
          break; 
        } else {
          const fullUrl = new URL(path, window.location.href).href;
          console.warn(`[DataLoad] 시도 실패 (${path}): ${res.status} - ${fullUrl}`);
          lastError = `Status ${res.status} at ${path}`;
        }
      } catch (e) {
        lastError = String(e);
      }
    }

    if (!response || !response.ok) {
      const currentUrl = window.location.href;
      return { 
        users: [], 
        auth: [], 
        error: `qt.jsonl 파일을 찾을 수 없습니다. (마지막 에러: ${lastError}). \n현재 페이지 URL: ${currentUrl}\n\n도움말: Vite/Vercel 사용 시 qt.jsonl 파일을 'public' 폴더로 옮겨보세요.` 
      };
    }
    
    const text = await response.text();
    if (!text || text.trim().length === 0) {
      return { users: [], auth: [], error: "파일을 찾았으나 내용이 비어있습니다." };
    }

    const lines = text.split(/\r?\n/);
    const users: UserData[] = [];
    const auth: AuthData[] = [];

    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return;
      
      let item: any;
      try {
        item = JSON.parse(trimmedLine);
      } catch (e) {
        console.warn(`[DataLoad] ${index + 1}번째 줄 JSON 파싱 실패:`, trimmedLine);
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

    console.info(`[DataLoad] 성공 (${successfulPath}): ${users.length}명 로드됨`);
    return { users, auth };
  } catch (error) {
    console.error('[DataLoad] 치명적 오류:', error);
    return { users: [], auth: [], error: "데이터를 읽어오는 중 예상치 못한 오류가 발생했습니다." };
  }
};
