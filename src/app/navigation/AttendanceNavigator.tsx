import { useState } from "react";
import AttendanceSelectScreen from "../../features/attendance/screens/AttendanceSelectScreen";
import TakeAttendanceScreen from "../../features/attendance/screens/TakeAttendanceScreen";

export default function AttendanceNavigator() {
  const [attendanceSession, setAttendanceSession] = useState<{
    tssId: number;
    date: string;
    periodId: number;
    classScheduleId: number;
  } | null>(null);

  if (attendanceSession) {
    return (
      <TakeAttendanceScreen
        tssId={attendanceSession.tssId}
        date={attendanceSession.date}
        periodId={attendanceSession.periodId}
        classScheduleId={attendanceSession.classScheduleId}
        onBack={() => setAttendanceSession(null)}
      />
    );
  }

  return (
    <AttendanceSelectScreen
      onStart={(tssId, date, periodId, classScheduleId) =>
        setAttendanceSession({ tssId, date, periodId, classScheduleId })
      }
    />
  );
}
