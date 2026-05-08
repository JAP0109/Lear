import { useState, useEffect } from "react";

// ── Config ─────────────────────────────────────────────────────────────────────
const CLAUDE_API = "https://api.anthropic.com/v1/messages";
const API_KEY = import.meta.env.VITE_ANTHROPIC_KEY;
const MODEL = "claude-sonnet-4-20250514";

const LEVELS = ["Complete Beginner", "Beginner", "Intermediate", "Advanced"];
const STYLES = [
  { id: "story",    label: "📖 Stories & Analogies",  desc: "Learn through narratives and real-world comparisons" },
  { id: "examples", label: "⚡ Examples First",        desc: "Show me examples before explaining theory" },
  { id: "theory",  label: "🔬 Theory & Logic",        desc: "Understand the deep 'why' before examples" },
  { id: "steps",   label: "🪜 Step-by-Step",          desc: "Break everything into small, numbered steps" },
];

// ── API Helper ─────────────────────────────────────────────────────────────────
async function askClaude(system, message) {
  try {
    const res = await fetch(CLAUDE_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": API_KEY,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1000,
        system,
        messages: [{ role: "user", content: message }],
      }),
    });
    
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      if (res.status === 429)
        throw new Error("Too many requests — please wait 30 seconds and try again.");
      if (res.status === 401 || res.status === 403)
        throw new Error("API access denied. Your session may have expired — please reload the page.");
      if (res.status >= 500)
        throw new Error("The AI service is temporarily unavailable. Please try again in a minute.");
      throw new Error(
        body?.error?.message || `Request failed (error ${res.status}). Please try again.`
      );
    }

    const data = await res.json();
    const text = data?.content?.[0]?.text;
    if (!text?.trim())
      throw new Error("The AI returned an empty response. Please try again.");
    return text;
  } catch (err) {
    if (err instanceof TypeError && err.message.toLowerCase().includes("fetch"))
      throw new Error("Network error — check your internet connection and try again.");
    throw err;
  }
}

// ── Quiz JSON Parser ───────────────────────────────────────────────────────────
function parseQuiz(raw) {
  try {
    const clean = raw.replace(/```json|```/g, "").trim();
    const arr = JSON.parse(clean);
    if (!Array.isArray(arr) || arr.length === 0) throw new Error("Empty array");
    return arr;
  } catch {
    const m = raw.match(/\[[\s\S]*?\]/);
    if (m) {
      try {
        const arr = JSON.parse(m[0]);
        if (Array.isArray(arr) && arr.length > 0) return arr;
      } catch {}
    }
    throw new Error(
      "Quiz data could not be parsed. Please tap 'Regenerate Quiz' to try again."
    );
  }
}

// ── Storage ────────────────────────────────────────────────────────────────────
async function saveProfile(profile) {
  try {
    await window.storage.set("le_profile_v2", JSON.stringify(profile));
  } catch {}
}

async function loadProfile() {
  try {
    const r = await window.storage.get("le_profile_v2");
    return r ? JSON.parse(r.value) : null;
  } catch {
    return null;
  }
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const C = {
  bg: "#0d1117",
  surface: "#161b22",
  border: "#21262d",
  borderHover: "#30363d",
  accent: "#f79a3e",
  accentDim: "#1c2010",
  text: "#e6edf3",
  muted: "#8b949e",
  faint: "#c9d1d9",
  success: "#3fb950",
  successBg: "#0d2a14",
  danger: "#f85149",
  dangerBg: "#2d1214",
};

const S = {
  app:       { fontFamily: "Georgia, 'Times New Roman', serif", background: C.bg, minHeight: "100vh", color: C.text },
  wrap:      { maxWidth: 680, margin: "0 auto", padding: "1.5rem" },
  topbar:    { borderBottom: `1px solid ${C.border}`, padding: "14px 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", background: C.bg },
  logo:      { fontSize: 17, fontWeight: 700, color: C.accent, fontFamily: "system-ui, sans-serif", letterSpacing: "-0.02em" },
  chip:      { fontSize: 11, padding: "3px 10px", borderRadius: 99, background: C.surface, color: C.muted, fontFamily: "system-ui, sans-serif", border: `1px solid ${C.border}` },
  card:      { background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "1.5rem", marginBottom: 14 },
  h1:        { fontSize: 26, fontWeight: 700, margin: "0 0 8px", lineHeight: 1.3, color: C.text },
  h2:        { fontSize: 19, fontWeight: 600, margin: "0 0 12px", color: C.text },
  h3:        { fontSize: 15, fontWeight: 600, margin: "0 0 8px", color: C.text },
  p:         { fontSize: 14, color: C.muted, lineHeight: 1.7, margin: "0 0 10px", fontFamily: "system-ui, sans-serif" },
  label:     { display: "block", fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "system-ui, sans-serif" },
  input:     { width: "100%", background: C.bg, border: `1px solid ${C.borderHover}`, borderRadius: 8, padding: "10px 14px", color: C.text, fontSize: 15, fontFamily: "system-ui, sans-serif", boxSizing: "border-box", outline: "none" },
  inputErr:  { borderColor: C.danger },
  errTxt:    { color: C.danger, fontSize: 12, marginTop: 4, fontFamily: "system-ui, sans-serif" },
  btn:       { background: C.accent, color: "#0d1117", border: "none", borderRadius: 8, padding: "13px 24px", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "system-ui, sans-serif", width: "100%", marginTop: 8, letterSpacing: "-0.01em" },
  btnSec:    { background: "transparent", color: C.muted, border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 20px", fontSize: 13, cursor: "pointer", fontFamily: "system-ui, sans-serif" },
  errBox:    { background: C.dangerBg, border: `1px solid #6e2c31`, borderRadius: 8, padding: "14px 16px", marginBottom: 16, display: "flex", gap: 10, alignItems: "flex-start" },
  errMsg:    { color: C.danger, fontSize: 14, fontFamily: "system-ui, sans-serif", lineHeight: 1.5, margin: 0 },
  body:      { fontSize: 16, lineHeight: 1.9, color: C.faint, fontFamily: "Georgia, serif", whiteSpace: "pre-wrap" },
  progress:  { height: 3, background: C.border, borderRadius: 99, overflow: "hidden", marginBottom: 20 },
  progFill:  (p) => ({ height: "100%", background: C.accent, width: `${p}%`, borderRadius: 99, transition: "width 0.4s ease" }),
  stat:      { background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: "12px 16px", textAlign: "center", flex: 1 },
  statN:     { fontSize: 22, fontWeight: 700, color: C.accent, fontFamily: "system-ui, sans-serif" },
  statL:     { fontSize: 11, color: C.muted, fontFamily: "system-ui, sans-serif", marginTop: 2 },
  row:       { display: "flex", gap: 10, marginBottom: 14 },
  optBtn:    (sel, isCorrect, isWrong) => ({
    background: isCorrect ? C.successBg : isWrong ? C.dangerBg : sel ? C.accentDim : C.bg,
    border: `1px solid ${isCorrect ? C.success : isWrong ? C.danger : sel ? C.accent : C.borderHover}`,
    borderRadius: 8, padding: "11px 16px", cursor: isCorrect || isWrong ? "default" : "pointer",
    marginBottom: 8, fontFamily: "system-ui, sans-serif", fontSize: 14, color: C.text,
    textAlign: "left", width: "100%", display: "flex", alignItems: "center", gap: 10,
  }),
  selBtn: (sel) => ({
    background: sel ? C.accentDim : C.bg,
    border: `1px solid ${sel ? C.accent : C.borderHover}`,
    borderRadius: 8, padding: "12px 14px", cursor: "pointer", marginBottom: 8,
    width: "100%", textAlign: "left",
  }),
};

// ── Component ──────────────────────────────────────────────────────────────────
export default function LearnEngine() {
  const [screen, setScreen]   = useState("loading");
  const [profile, setProfile] = useState(null);
  const [form, setForm]       = useState({ name: "", subject: "", level: "Beginner", style: "examples" });
  const [fErr, setFErr]       = useState({});
  const [topic, setTopic]     = useState("");
  const [lesson, setLesson]   = useState("");
  const [quiz, setQuiz]       = useState([]);
  const [answers, setAnswers] = useState({});
  const [score, setScore]     = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  useEffect(() => {
    loadProfile().then((p) => {
      if (p) { setProfile(p); setScreen("dashboard"); }
      else setScreen("onboard");
    });
  }, []);

  // ── Validation ──────────────────────────────────────────────────────────────
  function validate() {
    const e = {};
    const n = form.name.trim();
    const s = form.subject.trim();
    if (!n) e.name = "Please enter your name.";
    else if (n.length < 2) e.name = "Name must be at least 2 characters.";
    else if (n.length > 50) e.name = "Name is too long (max 50 characters).";

    if (!s) e.subject = "Please enter a subject to learn.";
    else if (s.length < 3) e.subject = "Subject must be at least 3 characters.";
    else if (s.length > 100) e.subject = "Subject is too long (max 100 characters).";
    setFErr(e);
    return Object.keys(e).length === 0;
  }

  // ── Start / save profile ────────────────────────────────────────────────────
  async function handleStart() {
    if (!validate()) return;
    const p = { ...form, name: form.name.trim(), subject: form.subject.trim(), completed: 0, topics: [] };
    setProfile(p);
    await saveProfile(p);
    setScreen("dashboard");
  }

  // ── Generate lesson ─────────────────────────────────────────────────────────
  async function startLesson() {
    setError(""); setLoading(true); setLesson(""); setScreen("lesson");
    try {
      const styleMap = {
        story:    "Use vivid stories, analogies, and real-world narratives to explain concepts",
        examples: "Lead with 2-3 concrete examples before explaining the underlying theory",
        theory:   "Explain the deep theory and underlying logic first, then examples",
        steps:    "Break everything into clearly numbered steps with sub-steps where needed",
      };
      const done = profile.topics.length > 0
        ? `Topics already covered (DO NOT repeat these): ${profile.topics.join(", ")}. Teach the NEXT logical topic.`
        : "This is the very first lesson. Start with the most essential foundational concept.";

      const system = `You are an expert, warm, and adaptive personal tutor.
Student: ${profile.name}
Subject: ${profile.subject}
Level: ${profile.level}
Teaching style: ${styleMap[profile.style]}
${done}

Write a lesson for ONE specific topic. Format your response EXACTLY like this:
TOPIC: [topic name, max 6 words]
---
[lesson content]

Rules:
- 3-5 paragraphs only
- No markdown headers or bullet lists inside the lesson
- Adapt vocabulary and complexity strictly to ${profile.level}
- Be warm, encouraging, and specific to ${profile.subject}
- End with one thought-provoking question to consider`;

      const raw = await askClaude(system, "Please generate my next personalized lesson.");
      const topicMatch = raw.match(/TOPIC:\s*(.+)/);
      const t = topicMatch ? topicMatch[1].trim() : "Core Concepts";
      const content = raw.replace(/TOPIC:.*(\n---\n?)?/, "").trim();
      if (!content) throw new Error("The lesson content was empty. Please try again.");
      setTopic(t);
      setLesson(content);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // ── Generate quiz ───────────────────────────────────────────────────────────
  async function generateQuiz() {
    setError(""); setLoading(true); setQuiz([]); setAnswers({}); setScore(null); setScreen("quiz");
    try {
      const system = `You are a quiz generator. Output ONLY a valid JSON array. No markdown, no preamble, no explanation whatsoever.
Generate exactly 4 multiple-choice questions testing understanding of "${topic}" in ${profile.subject} for a ${profile.level} learner.
JSON schema for each item: { "question": "string", "options": ["A text", "B text", "C text", "D text"], "correct": 0 }
"correct" is the zero-based index (0-3) of the correct option.
Make questions specific, clear, and at the right difficulty for ${profile.level}.`;

      const raw = await askClaude(system, `Lesson content to base questions on:\n\n${lesson}`);
      const q = parseQuiz(raw);

      // Validate structure
      q.forEach((item, i) => {
        if (!item.question?.trim()) throw new Error(`Question ${i + 1} is missing text.`);
        if (!Array.isArray(item.options) || item.options.length !== 4)
          throw new Error(`Question ${i + 1} must have exactly 4 options.`);
        if (typeof item.correct !== "number" || item.correct < 0 || item.correct > 3)
          throw new Error(`Question ${i + 1} has an invalid correct answer index.`);
      });

      setQuiz(q);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // ── Submit quiz ─────────────────────────────────────────────────────────────
  function submitQuiz() {
    const answered = Object.keys(answers).length;
    if (answered < quiz.length) {
      setError(`Please answer all ${quiz.length} questions before submitting. (${quiz.length - answered} remaining)`);
      return;
    }
    setError("");
    let correct = 0;
    quiz.forEach((q, i) => { if (answers[i] === q.correct) correct++; });
    setScore(correct);

    const updated = { ...profile, completed: profile.completed + 1, topics: [...profile.topics, topic] };
    setProfile(updated);
    saveProfile(updated);
    setScreen("results");
  }

  // ── Switch subject ──────────────────────────────────────────────────────────
  function switchSubject() {
    setError("");
    setForm({ name: profile.name, subject: "", level: "Beginner", style: "examples" });
    setFErr({});
    setScreen("onboard");
  }

  // ── Reset everything ────────────────────────────────────────────────────────
  async function resetAll() {
    try { await window.storage.delete("le_profile_v2"); } catch {}
    setProfile(null);
    setForm({ name: "", subject: "", level: "Beginner", style: "examples" });
    setFErr({});
    setError("");
    setTopic(""); setLesson(""); setQuiz([]); setAnswers({}); setScore(null);
    setScreen("onboard");
  }

  // ── Error Banner ────────────────────────────────────────────────────────────
  const ErrorBanner = () => error ? (
    <div style={S.errBox}>
      <span style={{ color: C.danger, fontSize: 18, flexShrink: 0 }}>⚠</span>
      <div>
        <p style={{ ...S.errMsg, fontWeight: 700, marginBottom: 3 }}>Something went wrong</p>
        <p style={S.errMsg}>{error}</p>
      </div>
    </div>
  ) : null;

  // ── Loading placeholder ─────────────────────────────────────────────────────
  const LoadingView = ({ emoji, title, sub }) => (
    <div style={{ textAlign: "center", padding: "4rem 0" }}>
      <div style={{ fontSize: 40, marginBottom: 14 }}>{emoji}</div>
      <h2 style={{ ...S.h2, marginBottom: 6 }}>{title}</h2>
      <p style={S.p}>{sub}</p>
      <div style={{ marginTop: 20, display: "flex", justifyContent: "center", gap: 6 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 6, height: 6, borderRadius: "50%", background: C.accent,
            animation: `pulse 1.2s ${i * 0.2}s infinite ease-in-out`,
          }} />
        ))}
      </div>
      <style>{`@keyframes pulse { 0%,80%,100%{opacity:.2;transform:scale(.8)} 40%{opacity:1;transform:scale(1)} }`}</style>
    </div>
  );

  // ── RENDER ──────────────────────────────────────────────────────────────────
  if (screen === "loading") return (
    <div style={{ ...S.app, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <LoadingView emoji="⚡" title="Starting up..." sub="Loading your learning engine" />
    </div>
  );

  return (
    <div style={S.app}>
      {/* Top bar */}
      <div style={S.topbar}>
        <span style={S.logo}>⚡ LearnEngine</span>
        {profile && (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={S.chip}>{profile.subject}</span>
            <span style={S.chip}>{profile.completed} lessons</span>
          </div>
        )}
      </div>

      <div style={S.wrap}>
        <ErrorBanner />

        {/* ═══ ONBOARDING ═══════════════════════════════════════════════════ */}
        {screen === "onboard" && (
          <>
            <div style={{ paddingTop: 8, marginBottom: 28 }}>
              <h1 style={S.h1}>Your personal AI tutor,<br />built around you.</h1>
              <p style={S.p}>Answer 4 questions. Get lessons, quizzes, and a learning path matched to exactly how your brain works — no generic content.</p>
            </div>

            <div style={S.card}>
              {/* Name */}
              <div style={{ marginBottom: 20 }}>
                <label style={S.label}>Your name</label>
                <input
                  style={{ ...S.input, ...(fErr.name ? S.inputErr : {}) }}
                  placeholder="e.g. Arjun"
                  value={form.name}
                  maxLength={50}
                  onChange={e => { setForm({ ...form, name: e.target.value }); setFErr({ ...fErr, name: "" }); }}
                />
                {fErr.name && <p style={S.errTxt}>{fErr.name}</p>}
              </div>

              {/* Subject */}
              <div style={{ marginBottom: 20 }}>
                <label style={S.label}>What do you want to learn?</label>
                <input
                  style={{ ...S.input, ...(fErr.subject ? S.inputErr : {}) }}
                  placeholder="e.g. Python, Organic Chemistry, Guitar, World History..."
                  value={form.subject}
                  maxLength={100}
                  onChange={e => { setForm({ ...form, subject: e.target.value }); setFErr({ ...fErr, subject: "" }); }}
                />
                {fErr.subject && <p style={S.errTxt}>{fErr.subject}</p>}
              </div>

              {/* Level */}
              <div style={{ marginBottom: 20 }}>
                <label style={S.label}>Your current level</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {LEVELS.map(l => (
                    <button key={l} onClick={() => setForm({ ...form, level: l })} style={{ ...S.selBtn(form.level === l), padding: "10px 14px" }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: form.level === l ? C.accent : C.text, fontFamily: "system-ui, sans-serif" }}>{l}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Learning style */}
              <div style={{ marginBottom: 24 }}>
                <label style={S.label}>How do you learn best?</label>
                {STYLES.map(st => (
                  <button key={st.id} onClick={() => setForm({ ...form, style: st.id })} style={S.selBtn(form.style === st.id)}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: form.style === st.id ? C.accent : C.text, display: "block", fontFamily: "system-ui, sans-serif" }}>{st.label}</span>
                    <span style={{ fontSize: 12, color: C.muted, fontFamily: "system-ui, sans-serif" }}>{st.desc}</span>
                  </button>
                ))}
              </div>

              <button style={S.btn} onClick={handleStart} disabled={loading}>
                Build my learning path →
              </button>
            </div>
          </>
        )}

        {/* ═══ DASHBOARD ════════════════════════════════════════════════════ */}
        {screen === "dashboard" && profile && (
          <>
            <div style={{ paddingTop: 8, marginBottom: 20 }}>
              <h1 style={{ ...S.h1, fontSize: 22 }}>Welcome back, {profile.name}.</h1>
              <p style={S.p}>Your personalized {profile.subject} journey — picking up exactly where you left off.</p>
            </div>

            <div style={S.row}>
              <div style={S.stat}><div style={S.statN}>{profile.completed}</div><div style={S.statL}>Lessons done</div></div>
              <div style={S.stat}><div style={S.statN}>{profile.topics.length}</div><div style={S.statL}>Topics covered</div></div>
              <div style={S.stat}><div style={{ ...S.statN, fontSize: 14, paddingTop: 4 }}>{profile.level}</div><div style={S.statL}>Your level</div></div>
            </div>

            {profile.topics.length > 0 && (
              <div style={S.card}>
                <p style={{ ...S.label, marginBottom: 10 }}>Covered topics</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {profile.topics.map((t, i) => (
                    <span key={i} style={{ background: C.border, color: C.muted, fontSize: 12, padding: "3px 10px", borderRadius: 99, fontFamily: "system-ui, sans-serif" }}>✓ {t}</span>
                  ))}
                </div>
              </div>
            )}

            <div style={S.card}>
              <h2 style={{ ...S.h2, marginBottom: 6 }}>
                {profile.completed === 0 ? "Ready for your first lesson?" : "Ready for the next lesson?"}
              </h2>
              <p style={{ ...S.p, marginBottom: 20 }}>
                {profile.completed === 0
                  ? `We'll start with the foundations of ${profile.subject}, taught in a way that matches how you think.`
                  : `The AI will pick the perfect next topic — building on what you've already learned.`}
              </p>
              <button style={S.btn} onClick={startLesson} disabled={loading}>
                {profile.completed === 0 ? "Start my first lesson →" : "Continue learning →"}
              </button>
            </div>

            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 4 }}>
              <button style={S.btnSec} onClick={switchSubject}>Switch subject</button>
              <button style={{ ...S.btnSec, color: C.danger, borderColor: "#6e2c31" }} onClick={resetAll}>Reset all data</button>
            </div>
          </>
        )}

        {/* ═══ LESSON ═══════════════════════════════════════════════════════ */}
        {screen === "lesson" && (
          <>
            {loading ? (
              <LoadingView emoji="📖" title="Crafting your lesson..." sub={`Adapting ${profile?.subject} to your ${profile?.level} level`} />
            ) : lesson ? (
              <>
                <div style={{ marginBottom: 20, paddingTop: 8 }}>
                  <span style={{ ...S.chip, marginBottom: 10, display: "inline-block" }}>{profile?.subject} · {profile?.level}</span>
                  <h1 style={{ ...S.h1, fontSize: 22 }}>{topic}</h1>
                </div>
                <div style={S.card}>
                  <p style={S.body}>{lesson}</p>
                </div>
                <button style={S.btn} onClick={generateQuiz} disabled={loading}>
                  Take the quiz →
                </button>
                <div style={{ textAlign: "center", marginTop: 12 }}>
                  <button style={S.btnSec} onClick={() => { setError(""); setScreen("dashboard"); }}>← Dashboard</button>
                </div>
              </>
            ) : error ? (
              <div style={{ textAlign: "center", padding: "3rem 0" }}>
                <p style={S.p}>The lesson couldn't load. See the error message above.</p>
                <button style={{ ...S.btn, marginTop: 12 }} onClick={startLesson}>Try again</button>
                <div style={{ marginTop: 12 }}>
                  <button style={S.btnSec} onClick={() => { setError(""); setScreen("dashboard"); }}>← Back</button>
                </div>
              </div>
            ) : null}
          </>
        )}

        {/* ═══ QUIZ ═════════════════════════════════════════════════════════ */}
        {screen === "quiz" && (
          <>
            {loading ? (
              <LoadingView emoji="🧠" title="Building your quiz..." sub="Creating questions based on what you just learned" />
            ) : quiz.length > 0 ? (
              <>
                <div style={{ paddingTop: 8, marginBottom: 20 }}>
                  <p style={{ ...S.label, marginBottom: 6 }}>Quiz — {topic}</p>
                  <div style={S.progress}><div style={S.progFill(Object.keys(answers).length / quiz.length * 100)} /></div>
                  <p style={S.p}>{Object.keys(answers).length} of {quiz.length} answered</p>
                </div>

                {quiz.map((q, qi) => {
                  const userAns = answers[qi];
                  const submitted = score !== null;
                  return (
                    <div key={qi} style={{ ...S.card, marginBottom: 14 }}>
                      <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 14, fontFamily: "system-ui, sans-serif", color: C.text, lineHeight: 1.5 }}>
                        <span style={{ color: C.accent, marginRight: 8 }}>Q{qi + 1}.</span>{q.question}
                      </p>
                      {q.options.map((opt, oi) => {
                        const isSelected = userAns === oi;
                        const isCorrect  = submitted && oi === q.correct;
                        const isWrong    = submitted && isSelected && oi !== q.correct;
                        return (
                          <button
                            key={oi}
                            style={S.optBtn(isSelected, isCorrect, isWrong)}
                            onClick={() => { if (!submitted) { setAnswers({ ...answers, [qi]: oi }); setError(""); } }}
                          >
                            <span style={{ color: C.muted, minWidth: 20, fontWeight: 600 }}>{["A","B","C","D"][oi]}</span>
                            <span style={{ flex: 1 }}>{opt}</span>
                            {isCorrect && <span style={{ color: C.success }}>✓</span>}
                            {isWrong   && <span style={{ color: C.danger }}>✗</span>}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}

                {score === null ? (
                  <button style={S.btn} onClick={submitQuiz}>Submit answers →</button>
                ) : (
                  <button style={S.btn} onClick={() => setScreen("results")}>See my results →</button>
                )}
                <div style={{ textAlign: "center", marginTop: 12 }}>
                  <button style={S.btnSec} onClick={() => { setError(""); setScreen("lesson"); }}>← Back to lesson</button>
                </div>
              </>
            ) : error ? (
              <div style={{ textAlign: "center", padding: "3rem 0" }}>
                <p style={S.p}>The quiz couldn't be generated. See the error above.</p>
                <button style={{ ...S.btn, marginTop: 12 }} onClick={generateQuiz}>Regenerate quiz</button>
                <div style={{ marginTop: 12 }}>
                  <button style={S.btnSec} onClick={() => { setError(""); setScreen("lesson"); }}>← Back to lesson</button>
                </div>
              </div>
            ) : null}
          </>
        )}

        {/* ═══ RESULTS ══════════════════════════════════════════════════════ */}
        {screen === "results" && score !== null && (
          <>
            <div style={{ textAlign: "center", padding: "2rem 0 1rem" }}>
              <div style={{ fontSize: 52, marginBottom: 14 }}>
                {score === quiz.length ? "🏆" : score >= 3 ? "🎯" : score >= 2 ? "📈" : "💪"}
              </div>
              <h1 style={{ ...S.h1, textAlign: "center", fontSize: 36 }}>{score}/{quiz.length}</h1>
              <p style={{ ...S.p, fontSize: 16, color: score === quiz.length ? C.success : score >= 2 ? C.accent : C.danger }}>
                {score === quiz.length ? "Perfect! You've fully grasped this topic." :
                  score >= 3 ? "Strong understanding. Keep building on this." :
                    score >= 2 ? "Decent grasp. The next lesson will reinforce it." :
                      "This topic needs more time — and that's completely fine."}
              </p>
            </div>

            <div style={S.row}>
              <div style={S.stat}><div style={S.statN}>{profile?.completed}</div><div style={S.statL}>Total lessons</div></div>
              <div style={S.stat}><div style={S.statN}>{Math.round(score / quiz.length * 100)}%</div><div style={S.statL}>This quiz score</div></div>
              <div style={S.stat}><div style={S.statN}>{profile?.topics.length}</div><div style={S.statL}>Topics mastered</div></div>
            </div>

            <div style={{ ...S.card, borderColor: "#3fb95040" }}>
              <p style={{ ...S.label, marginBottom: 6 }}>Topic completed</p>
              <p style={{ fontSize: 15, color: C.success, margin: 0, fontFamily: "system-ui, sans-serif" }}>✓ {topic}</p>
            </div>

            <button style={S.btn} onClick={startLesson}>Next lesson →</button>
            <div style={{ textAlign: "center", marginTop: 12 }}>
              <button style={S.btnSec} onClick={() => { setError(""); setScreen("dashboard"); }}>← Dashboard</button>
            </div>
          </>
        )}

      </div>
    </div>
  );
}
