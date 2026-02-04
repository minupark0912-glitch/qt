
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
  try {
    // 상대 경로 대신 현재 도메인의 루트에서 파일을 찾도록 합니다.
    const targetPath = '/qt.jsonl';
    const response = await fetch(targetPath, { cache: 'no-store' });
    
    if (!response.ok) {
      const errorMsg = `HTTP Error ${response.status}: ${response.statusText}`;
      console.error(`[DataLoad] 파일을 찾을 수 없음: ${targetPath} (${errorMsg})`);
      return { 
        users: [], 
        auth: [], 
        error: response.status === 404 
          ? "qt.jsonl 파일을 서버에서 찾을 수 없습니다. GitHub에 파일이 있는지, 파일명이 소문자인지 확인해주세요." 
          : errorMsg 
      };
    }
    
    const text = await response.text();
    if (!text || text.trim().length === 0) {
      return { users: [], auth: [], error: "파일이 비어있습니다." };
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

    console.info(`[DataLoad] 성공: ${users.length}명의 데이터 로드됨`);
    return { users, auth };
  } catch (error) {
    console.error('[DataLoad] 치명적 오류:', error);
    return { users: [], auth: [], error: "네트워크 오류 또는 서버 설정 문제로 데이터를 불러올 수 없습니다." };
  }
};
