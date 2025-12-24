
export interface DayRecord {
  date: string;
  day: string;
  status: 'checked' | 'unchecked' | 'not-joined';
}

export interface WeekRecord {
  id: number;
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
}

export interface AuthData {
  name: string;
  password: string;
}
