
export interface DayRecord {
  date: string;
  day: string;
  checked: boolean;
}

export interface WeekRecord {
  id: number;
  weekRange: string;
  days: DayRecord[];
  total: number;
  isUnmet: boolean;
  isFinePaid: boolean;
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
