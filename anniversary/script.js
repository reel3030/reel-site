(() => {
    "use strict";

    /* ============================================================
       設定（日付を変えるときはここだけ）
       ============================================================ */

    // サーバーが始まった日時（日本時間）
    // この設定だと 1周年 = 2026年12月26日 (土) 10:26:38 になります。
    // 周年の数・記念日の一覧・進捗バーは、すべてこの日時から自動計算されます。
    const START = {
        year: 2025,
        month: 12,
        day: 26,
        hour: 10,
        minute: 26,
        second: 38,
    };

    // 一覧に最低限表示する周年の数
    const MILESTONE_COUNT = 5;

    /* ============================================================ */

    const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
    const DAY_MS = 24 * 60 * 60 * 1000;
    const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

    const byId = (id) => document.getElementById(id);
    const elements = {
        headline: byId("headline"),
        startedAt: byId("started-at"),
        targetAt: byId("target-at"),
        days: byId("days"),
        hours: byId("hours"),
        minutes: byId("minutes"),
        seconds: byId("seconds"),
        note: byId("countdown-note"),
        progressLabel: byId("progress-label"),
        percent: byId("progress-percent"),
        track: byId("progress-track"),
        fill: byId("progress-fill"),
        meta: byId("progress-meta"),
        list: byId("milestone-list"),
        celebration: byId("celebration"),
        celebrationTitle: byId("celebration-title"),
        celebrationText: byId("celebration-text"),
    };

    const pad = (value) => String(value).padStart(2, "0");

    // 日本時間の日時を Date に変換（日本時間は夏時間がないので固定オフセットでよい）
    const jstDate = (year, month, day, hour = 0, minute = 0, second = 0) =>
        new Date(Date.UTC(year, month - 1, day, hour - 9, minute, second));

    const toJst = (date) => new Date(date.getTime() + JST_OFFSET_MS);

    const formatDate = (date, withSeconds = false) => {
        const d = toJst(date);
        const time = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}${withSeconds ? `:${pad(d.getUTCSeconds())}` : ""}`;
        return `JST ${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日 (${WEEKDAYS[d.getUTCDay()]}) ${time}`;
    };

    const isSameJstDay = (a, b) =>
        a.getUTCFullYear() === b.getUTCFullYear() &&
        a.getUTCMonth() === b.getUTCMonth() &&
        a.getUTCDate() === b.getUTCDate();

    // 日本時間の「日付の差」（時間は無視）。12/15 から 12/26 なら 11。
    const daysUntil = (target, now) => {
        const t = toJst(target);
        const n = toJst(now);
        const targetDay = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
        const nowDay = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate());
        return Math.round((targetDay - nowDay) / DAY_MS);
    };

    const startDate = jstDate(START.year, START.month, START.day, START.hour, START.minute, START.second);

    // n周年の日時
    const anniversary = (n) =>
        jstDate(START.year + n, START.month, START.day, START.hour, START.minute, START.second);

    /* ============================================================
       状態の計算
       ============================================================ */

    const getState = (now) => {
        // まだ開設前
        if (now.getTime() < startDate.getTime()) {
            return {
                number: 0,
                completed: 0,
                prev: startDate,
                target: startDate,
                remaining: startDate - now,
                isAnniversaryDay: false,
            };
        }

        // すでに迎えた周年の数
        let completed = 0;
        while (anniversary(completed + 1).getTime() <= now.getTime()) {
            completed += 1;
        }

        const number = completed + 1;
        const target = anniversary(number);
        const prev = anniversary(completed);

        return {
            number,
            completed,
            prev,
            target,
            remaining: target - now,
            isAnniversaryDay: completed > 0 && isSameJstDay(toJst(anniversary(completed)), toJst(now)),
        };
    };

    /* ============================================================
       記念日一覧
       ============================================================ */

    let milestoneKey = "";

    const buildMilestones = (state, now) => {
        const last = Math.max(MILESTONE_COUNT, state.completed + 1);
        const fragment = document.createDocumentFragment();

        for (let n = 1; n <= last; n += 1) {
            const date = anniversary(n);
            const isDone = n <= state.completed;
            const isNext = n === state.number;
            const isToday = n === state.completed && state.isAnniversaryDay;

            const item = document.createElement("li");
            item.className = "milestone";
            if (isDone) item.classList.add("is-done");
            if (isNext) item.classList.add("is-next");
            if (isToday) item.classList.add("is-today");

            const badge = document.createElement("span");
            badge.className = "badge";
            badge.textContent = `${n}周年`;

            const dateText = document.createElement("span");
            dateText.className = "date";
            dateText.textContent = formatDate(date, true);

            const status = document.createElement("span");
            status.className = "status";
            if (isToday) {
                status.textContent = "本日";
            } else if (isDone) {
                status.textContent = "達成";
            } else {
                const days = daysUntil(date, now);
                status.textContent = days > 0 ? `あと${days}日` : "まもなく";
            }

            item.append(badge, dateText, status);
            fragment.appendChild(item);
        }

        elements.list.replaceChildren(fragment);
    };

    /* ============================================================
       描画
       ============================================================ */

    let lastNote = "";
    let lastTitle = "";

    const render = () => {
        const now = new Date();
        const state = getState(now);

        const totalSeconds = Math.max(0, Math.floor(state.remaining / 1000));
        const days = Math.floor(totalSeconds / 86400);
        const hours = Math.floor((totalSeconds % 86400) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        elements.days.textContent = String(days);
        elements.hours.textContent = pad(hours);
        elements.minutes.textContent = pad(minutes);
        elements.seconds.textContent = pad(seconds);

        document.body.classList.toggle("is-anniversary-day", state.isAnniversaryDay);

        const headline = state.isAnniversaryDay
            ? `${state.completed}周年おめでとう🎉`
            : state.number === 0
              ? "サーバー開設まで"
              : `${state.number}周年まで`;
        if (elements.headline.textContent !== headline) {
            elements.headline.textContent = headline;
        }

        const targetLine =
            state.number === 0
                ? `${formatDate(state.target, true)} に開設`
                : `${formatDate(state.target, true)} で${state.number}周年`;
        if (elements.targetAt.textContent !== targetLine) {
            elements.targetAt.textContent = targetLine;
        }

        const calendarDays = Math.max(0, daysUntil(state.target, now));
        let note;
        if (state.number === 0) {
            note = `サーバー開設まで あと${calendarDays}日`;
        } else if (calendarDays > 0) {
            note = `${state.number}周年まで あと${calendarDays}日`;
        } else {
            note = `${state.number}周年まで あと${hours}時間${minutes}分`;
        }
        if (note !== lastNote) {
            elements.note.textContent = note;
            lastNote = note;
        }

        // 進捗バー（今回の1年がどれくらい進んだか）
        const span = state.target - state.prev;
        const progress = span > 0 ? Math.min(1, Math.max(0, (now - state.prev) / span)) : 0;
        const percent = progress * 100;
        elements.fill.style.width = `${percent.toFixed(2)}%`;
        elements.percent.textContent = `${percent.toFixed(1)}%`;
        elements.track.setAttribute("aria-valuenow", String(Math.round(percent)));
        elements.track.setAttribute("aria-valuetext", `${percent.toFixed(1)}%`);

        const progressLabel = state.number === 0 ? "開設までの歩み" : `${state.number}年目の歩み`;
        if (elements.progressLabel.textContent !== progressLabel) {
            elements.progressLabel.textContent = progressLabel;
        }

        const elapsedDays = Math.max(0, Math.floor((now - startDate) / DAY_MS));
        const meta =
            state.number === 0
                ? `開始まで ${calendarDays}日`
                : `開始から ${elapsedDays}日経過 ／ 残り ${calendarDays}日`;
        if (elements.meta.textContent !== meta) {
            elements.meta.textContent = meta;
        }

        // 記念日一覧（日付が変わったとき・周年が増えたときだけ作り直す）
        const jstNow = toJst(now);
        const dayKey = `${jstNow.getUTCFullYear()}-${jstNow.getUTCMonth()}-${jstNow.getUTCDate()}-${state.completed}`;
        if (dayKey !== milestoneKey) {
            milestoneKey = dayKey;
            buildMilestones(state, now);
        }

        // 記念日当日だけお祝いを表示
        elements.celebration.hidden = !state.isAnniversaryDay;
        if (state.isAnniversaryDay) {
            const celebrationTitle = `${state.completed}周年おめでとう`;
            if (elements.celebrationTitle.textContent !== celebrationTitle) {
                elements.celebrationTitle.textContent = celebrationTitle;
            }

            const celebrationText = `$Discord鯖は{formatDate(anniversary(state.completed), true)} に${state.completed}周年を迎えました。`;
            if (elements.celebrationText.textContent !== celebrationText) {
                elements.celebrationText.textContent = celebrationText;
            }
        }

        // タブのタイトルにも残り日数を出す
        const title =
            state.number === 0
                ? "開設カウントダウン - りーるのサイト"
                : calendarDays > 0
                    ? `あと${calendarDays}日 - ${state.number}周年カウントダウン`
                    : `まもなく${state.number}周年！`;
        if (title !== lastTitle) {
            document.title = title;
            lastTitle = title;
        }
    };

    /* ============================================================
       起動
       ============================================================ */

    elements.startedAt.textContent = `${formatDate(startDate, true)} 開始`;

    render();
    window.setInterval(render, 1000);

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) {
            render();
        }
    });
})();
