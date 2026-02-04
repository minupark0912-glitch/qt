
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
    // public 폴더에 있는 파일은 도메인 루트(/)에서 바로 접근 가능합니다.
    // 캐시로 인해 이전 404 결과가 남지 않도록 타임스탬프를 추가합니다.
    const targetPath = `/qt.jsonl?t=${Date.now()}`;
    
    console.log(`[DataLoad] 데이터 요청 시작: ${targetPath}`);
    
    const response = await fetch(targetPath, {
      method: 'GET',
      headers: {
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }
    });

    if (!response.ok) {
      const errorMsg = `서버 응답 오류 (HTTP ${response.status})`;
      console.error(`[DataLoad] 실패: ${errorMsg}`);
      
      if (response.status === 404) {
        return { 
          users: [], 
          auth: [], 
          error: "qt.jsonl 파일을 찾을 수 없습니다. (404 Error)\npublic 폴더 안에 파일이 있는지, 파일명이 정확히 'qt.jsonl' 인지 다시 한번 확인해주세요." 
        };
      }
      return { users: [], auth: [], error: errorMsg };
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

    console.info(`[DataLoad] 성공: ${users.length}명의 데이터를 불러왔습니다.`);
    return { users, auth };
  } catch (error) {
    console.error('[DataLoad] 네트워크/치명적 오류:', error);
    return { 
      users: [], 
      auth: [], 
      error: "데이터를 불러오는 중 네트워크 오류가 발생했습니다. 인터넷 연결이나 서버 상태를 확인해주세요." 
    };
  }
};
