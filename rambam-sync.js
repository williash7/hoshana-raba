(() => {
  "use strict";
  const otherSite = "https://rambam-yomi-study.haessentz.chatgpt.site";
  const studySite = "https://williash7.github.io/hoshana-raba/";
  const endpoint = otherSite + "/api/rambam-progress";
  const keyName = "rambam-linked-profile-v1";
  const pattern = /^[a-f0-9]{64}$/;
  let code = "";
  try { code = localStorage.getItem(keyName) || ""; } catch {}
  if (!pattern.test(code)) code = "";
  const jobs = new Map();
  const cache = new Map();
  const validDate = day => /^\d{4}-\d{2}-\d{2}$/.test(day || "");
  const samePlan = (a, b) => !!a && !!b && a.length === b.length && a.every((c, i) =>
    c.ref.toLowerCase() === b[i].ref.toLowerCase() && c.number === b[i].number && c.count === b[i].count);

  function saveCode(next) {
    if (code === next) return;
    localStorage.setItem(keyName, next);
    code = next;
    cache.clear();
  }
  function followPairLink() {
    const match = /^#pair-rambam\/([a-f0-9]{64})(?:\/(day\/\d{4}-\d{2}-\d{2}\/\d+\/\d+))?$/.exec(location.hash);
    if (!match) return false;
    history.replaceState(history.state, "", location.pathname + location.search + (match[2] ? "#" + match[2] : ""));
    if (code && code !== match[1] && !confirm("לחבר את הדפדפן לחיבור רמב״ם אחר?")) return false;
    saveCode(match[1]);
    return true;
  }
  function link(target, route = "") {
    if (!code) {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      saveCode(Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join(""));
    }
    return target + "#pair-rambam/" + code + (route ? "/" + route : "");
  }
  function openAt(day, chapter = 1, halacha = 1) {
    return otherSite + "/#day/" + day + "/" + chapter + "/" + halacha;
  }
  function position(state) {
    if (!state) return null;
    let remaining = state.done;
    for (let i = 0; i < state.plan.length; i++) {
      const ch = state.plan[i];
      if (remaining < ch.count) return { index: i + 1, chapter: ch.number, halacha: remaining + 1 };
      remaining -= ch.count;
    }
    return null;
  }
  function record(day, state) {
    cache.set(day, state);
    try { localStorage.setItem("rambam-shared-day-v1:" + code + ":" + day, JSON.stringify(state)); } catch {}
    return state;
  }
  function cached(day) {
    if (!code) return null;
    if (cache.has(day)) return cache.get(day);
    try { return JSON.parse(localStorage.getItem("rambam-shared-day-v1:" + code + ":" + day) || "null"); }
    catch { return null; }
  }
  async function request(day, change) {
    const profile = code;
    const response = await fetch(endpoint + "?day=" + encodeURIComponent(day), {
      method: change ? "POST" : "GET",
      headers: change ? { Authorization: "Bearer " + profile, "Content-Type": "application/json" }
        : { Authorization: "Bearer " + profile },
      body: change ? JSON.stringify(change) : undefined,
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok && response.status !== 409) throw new Error("שמירת הרמב״ם אינה זמינה");
    const { state } = await response.json();
    if (code !== profile) throw new Error("החיבור השתנה");
    record(day, state);
    return { state, conflict: response.status === 409 };
  }
  async function get(day) {
    if (!code || !validDate(day)) return null;
    const pending = jobs.get(day);
    if (pending) await pending.catch(() => {});
    return (await request(day)).state;
  }
  function save(day, plan, done, operation = "advance") {
    if (!code || !validDate(day)) return Promise.resolve(null);
    const profile = code;
    const run = (jobs.get(day) || Promise.resolve()).catch(() => {}).then(async () => {
      if (code !== profile) return null;
      let old = cached(day);
      if (!old) old = (await request(day)).state;
      const startingRevision = old?.revision || 0;
      for (let retry = 0; retry < 3; retry++) {
        if (code !== profile) return null;
        if (old && !samePlan(old.plan, plan)) throw new Error("חלוקת הפרקים שונה בין האפליקציות");
        if (operation === "seed" && old) return old;
        if (operation === "advance" && old && done <= old.done) return old;
        if (operation === "reset" && old && old.revision !== startingRevision) return old;
        const result = await request(day, { plan, done, revision: old?.revision || 0 });
        if (!result.conflict) return result.state;
        old = result.state;
      }
      throw new Error("ההתקדמות השתנתה בזמן השמירה");
    });
    jobs.set(day, run);
    const clear = () => { if (jobs.get(day) === run) jobs.delete(day); };
    run.then(clear, clear);
    return run;
  }
  const connected = () => !!code;
  window.RambamSync = Object.freeze({
    connected, followPairLink, link, openAt, get, cached, save, position, samePlan, otherSite, studySite,
  });
})();
