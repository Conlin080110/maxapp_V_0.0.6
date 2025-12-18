import { useMemo } from "react";
import Page from "../components/Page.jsx";
import ResultCard from "../components/ResultCard.jsx";
import { getRangeKeys, loadDailyStats } from "../app/dailyStats.js";

function startOfDay(d){
  const x = new Date(d);
  x.setHours(0,0,0,0);
  return x;
}
function startOfWeek(d){
  // Monday-start week
  const x = startOfDay(d);
  const day = x.getDay(); // 0 Sun .. 6 Sat
  const diff = (day === 0 ? -6 : 1 - day);
  x.setDate(x.getDate() + diff);
  return x;
}
function endOfWeek(d){
  const s = startOfWeek(d);
  const e = new Date(s);
  e.setDate(e.getDate() + 6);
  e.setHours(23,59,59,999);
  return e;
}
function fmtDate(d){
  const x = new Date(d);
  return `${x.getMonth()+1}/${x.getDate()}`;
}

const LS_LOGS = "maxapp_focus_logs_v2";

export default function WeeklyReport(){
  const report = useMemo(()=>{
    const weekStart = startOfWeek(new Date());
    const weekEnd = endOfWeek(new Date());
    const keys = getRangeKeys(weekStart, weekEnd);
    const daily = loadDailyStats();

    // Focus logs for top subject
    let logs = [];
    try { logs = JSON.parse(localStorage.getItem(LS_LOGS) || "[]") || []; } catch { logs = []; }
    const inWeek = (logs||[]).filter(l=>{
      const t = Number(l?.endedAt||0);
      return t >= +weekStart && t <= +weekEnd && l?.type === "work";
    });

    const subjectMap = {};
    for (const l of inWeek){
      const sub = (l.subject || "집중").trim() || "집중";
      subjectMap[sub] = (subjectMap[sub] || 0) + (Number(l.minutes)||0);
    }
    const topSubject = Object.entries(subjectMap).sort((a,b)=>b[1]-a[1])[0]?.[0] || "—";

    let focusMin = 0, focusSessions = 0;
    let checklistDone = 0, checklistTotal = 0;
    let daysWithChecklist = 0;

    for (const k of keys){
      const s = daily[k];
      if (!s) continue;
      focusMin += Number(s.focusMin||0);
      focusSessions += Number(s.focusSessions||0);

      if (typeof s.checklistTotal === "number" && s.checklistTotal > 0){
        checklistDone += Number(s.checklistDone||0);
        checklistTotal += Number(s.checklistTotal||0);
        daysWithChecklist += 1;
      }
    }

    const checklistRate = checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : null;

    // Very lightweight "next week" tip
    let tip = "다음 주도 작은 습관부터 이어가보자!";
    if (focusMin >= 600) tip = "이번 주 집중량이 꽤 좋아! 다음 주는 ‘목표 시간’을 살짝 올려도 돼.";
    else if (focusMin >= 240) tip = "흐름 좋아. 다음 주는 ‘고정 시간대(예: 21시)’를 하나 정해보자.";
    else tip = "다음 주는 하루 25분 한 번만이라도 성공시키는 걸 목표로 해보자.";

    return {
      weekStart, weekEnd,
      focusMin, focusSessions,
      topSubject,
      checklistRate,
      tip
    };
  },[]);

  return (
    <Page title="주간 리포트" back>
      <ResultCard
        title={`이번 주 (${fmtDate(report.weekStart)}~${fmtDate(report.weekEnd)})`}
        lines={[
          `총 집중: ${report.focusMin}분 (세션 ${report.focusSessions}회)`,
          `가장 많이 한 것: ${report.topSubject}`,
          report.checklistRate === null ? "체크리스트 주간 데이터는 이번 주부터 쌓여요." : `체크리스트 완료율: ${report.checklistRate}%`,
        ]}
        right={null}
      />
      <div className="card">
        <div className="sectionTitle">다음 주 추천</div>
        <div className="muted">{report.tip}</div>
      </div>
    </Page>
  );
}
