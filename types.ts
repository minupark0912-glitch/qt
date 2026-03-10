
export interface DayRecord {
  date: string;
  day: string;
  status: 'checked' | 'unchecked' | 'not-joined';
}

export interface WeekRecord {
  id: number;
  displayId?: number; // 월별로 다시 매겨지는 주차 (1주차, 2주차...)
  weekRange: string;
  days: DayRecord[];
  total: number;
  isUnmet: boolean;
  isFinePaid: boolean;
  isNotJoined: boolean;
}

export interface MonthGroup {
  monthName: string;
  weeks: WeekRecord[];
}

export interface UserData {
  name: string;
  months: MonthGroup[];
  finePaidAmount: number;
}

export interface AuthData {
  name: string;
  password: string;
}
