import React, { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Database,
  Download,
  FileText,
  Mail,
  MessageSquare,
  RefreshCw,
  Table2,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const CURRENCY = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function App() {
  const [activeApp, setActiveApp] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activityLog, setActivityLog] = useState([]);
  const [isWindowMinimized, setIsWindowMinimized] = useState(false);
  const [isWindowMaximized, setIsWindowMaximized] = useState(false);
  const [isWindowOpening, setIsWindowOpening] = useState(false);
  const [windowMotion, setWindowMotion] = useState("");
  const [isNotepadOpen, setIsNotepadOpen] = useState(false);
  const [notepadText, setNotepadText] = useState("");
  const [notepadPos, setNotepadPos] = useState({ x: 180, y: 120 });
  const dragRef = useRef({ dragging: false, startX: 0, startY: 0, originX: 180, originY: 120 });

  useEffect(() => {
    appendActivity("Agent is idle and waiting for a dashboard request.", "wait");
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("centi-notepad-content");
    if (saved !== null) {
      setNotepadText(saved);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("centi-notepad-content", notepadText);
  }, [notepadText]);

  useEffect(() => {
    function handleMouseMove(event) {
      if (!dragRef.current.dragging) return;
      const x = dragRef.current.originX + (event.clientX - dragRef.current.startX);
      const y = dragRef.current.originY + (event.clientY - dragRef.current.startY);
      setNotepadPos({ x: Math.max(12, x), y: Math.max(12, y) });
    }

    function handleMouseUp() {
      dragRef.current.dragging = false;
    }

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  useEffect(() => {
    if (activeApp !== "bi") return;
    setIsWindowOpening(true);
    const timer = setTimeout(() => setIsWindowOpening(false), 320);
    return () => clearTimeout(timer);
  }, [activeApp]);

  function appendActivity(text, tone = "system") {
    const item = {
      id: `a-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      text,
      tone,
      at: new Date().toLocaleTimeString(),
    };
    setActivityLog((prev) => [item, ...prev].slice(0, 30));
  }

  async function loadDashboardFromBlob() {
    if (isLoading) return;

    setIsLoading(true);
    const tempId = `auto-${Date.now()}`;
    const pendingSession = {
      id: tempId,
      question: "Automated BI snapshot from blob",
      status: "running",
      feedback: null,
      chartType: "bar",
      response: null,
    };

    setSessions([pendingSession]);
    setActiveSessionId(tempId);
    appendActivity("Avatar is fetching BI data from blob storage.", "read");

    try {
      const response = await fetch(`${API_BASE_URL}/api/blob-dashboard`);
      if (!response.ok) throw new Error(`Blob endpoint returned ${response.status}`);

      const payload = await response.json();
      if (!payload || typeof payload !== "object" || !payload.result) {
        throw new Error("Blob payload is missing expected dashboard data.");
      }

      const sessionId = payload.id || tempId;
      const commentary = Array.isArray(payload.commentary) ? payload.commentary : [];
      const sessionPayload = {
        id: sessionId,
        question: payload.question || "Automated BI snapshot from blob",
        status: "done",
        feedback: null,
        chartType: payload.chartDefault || "bar",
        response: payload,
      };

      setSessions([sessionPayload]);
      setActiveSessionId(sessionId);
      streamCommentary(sessionId, commentary.length ? commentary : [
        "Connecting to blob storage...",
        "Blob data loaded into the dashboard.",
        "Results delivered.",
      ]);
      appendActivity("Avatar loaded BI data from blob storage.", "visual");
    } catch (error) {
      const fallback = buildFallbackResponse("Automated BI snapshot (demo)", error.message);
      const sessionPayload = {
        id: tempId,
        question: "Automated BI snapshot (demo data)",
        status: "done",
        feedback: null,
        chartType: fallback.chartDefault || "bar",
        response: fallback,
      };

      setSessions([sessionPayload]);
      setActiveSessionId(tempId);
      streamCommentary(tempId, [
        "Connecting to blob storage...",
        "Blob data is not available yet.",
        "Showing polished demo dataset.",
      ]);
      appendActivity("Blob data is unavailable, so avatar showed curated demo data.", "plan");
    } finally {
      setIsLoading(false);
    }
  }

  function streamCommentary(sessionId, steps) {
    if (!steps.length) return;
    let idx = 0;
    const interval = setInterval(() => {
      if (idx >= steps.length) {
        clearInterval(interval);
        return;
      }
      const line = {
        id: `${sessionId}-${idx}-${Date.now()}`,
        sessionId,
        text: steps[idx],
        at: new Date().toLocaleTimeString(),
      };
      appendActivity(steps[idx], classifyAgentStep(steps[idx]));
      idx += 1;
    }, 700);
  }

  function updateFeedback(sessionId, feedback) {
    setSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, feedback } : s)));
  }

  function openBiDashboard() {
    appendActivity("Agent initialized desktop application context.", "system");
    setActiveApp("bi");
    setIsWindowMinimized(false);
    setIsWindowMaximized(false);
    appendActivity("Agent opened BI dashboard workspace.", "deliver");
    loadDashboardFromBlob();
  }

  function closeBiDashboard() {
    setActiveApp(null);
    setIsWindowMinimized(false);
    appendActivity("Agent closed BI workspace and returned to desktop idle state.", "system");
  }

  function minimizeBiDashboard() {
    if (windowMotion) return;

    if (isWindowMinimized) {
      setIsWindowMinimized(false);
      setWindowMotion("is-restoring");
      appendActivity("Agent restored BI dashboard window.", "system");
      setTimeout(() => setWindowMotion(""), 320);
      return;
    }

    setWindowMotion("is-minimizing");
    appendActivity("Agent minimized BI dashboard window.", "system");
    setTimeout(() => {
      setIsWindowMinimized(true);
      setWindowMotion("");
    }, 230);
  }

  function toggleBiWindowSize() {
    setIsWindowMinimized(false);
    setIsWindowMaximized((prev) => {
      const next = !prev;
      appendActivity(next ? "Agent maximized BI dashboard window." : "Agent restored BI dashboard size.", "system");
      return next;
    });
  }

  function clearCommentary() {
    setActivityLog([]);
  }

  function openNotepad() {
    setIsNotepadOpen(true);
  }

  function closeNotepad() {
    setIsNotepadOpen(false);
  }

  function startNotepadDrag(event) {
    dragRef.current.dragging = true;
    dragRef.current.startX = event.clientX;
    dragRef.current.startY = event.clientY;
    dragRef.current.originX = notepadPos.x;
    dragRef.current.originY = notepadPos.y;
  }

  return (
    <main className="desktop-shell">
      {activeApp === "bi" && (
        <section
          className={`app-window ${isWindowMinimized ? "is-minimized" : ""} ${isWindowMaximized ? "is-maximized" : "is-restored"} ${isWindowOpening ? "is-opening" : ""} ${windowMotion}`}
          aria-label="Conversational BI Dashboard"
        >
          <header className="window-bar">
            <div className="window-controls" aria-label="Window controls">
              <button className="traffic-btn close" type="button" onClick={closeBiDashboard} aria-label="Close app" />
              <button
                className="traffic-btn minimize"
                type="button"
                onClick={minimizeBiDashboard}
                aria-label={isWindowMinimized ? "Restore app" : "Minimize app"}
              />
              <button
                className="traffic-btn maximize"
                type="button"
                onClick={toggleBiWindowSize}
                aria-label={isWindowMaximized ? "Restore window" : "Maximize window"}
              />
            </div>
            <div className="window-title">
              <BarChart3 size={17} />
              Conversational BI Dashboard
            </div>
            <div className="window-actions">
              <button className="window-refresh" type="button" onClick={clearCommentary}>
                <RefreshCw size={15} />
                Clear Commentary
              </button>
            </div>
          </header>

          <div className="dashboard-layout">
            <aside className="history-pane">
              <h5>Session History</h5>
              <div className="history-list">
                {sessions.length === 0 && <p className="muted">No questions yet.</p>}
                {sessions.map((item) => (
                  <button
                    key={item.id}
                    className={`history-item ${activeSessionId === item.id ? "active" : ""}`}
                    type="button"
                    onClick={() => setActiveSessionId(item.id)}
                  >
                    <span>{item.question}</span>
                    <small>{item.status}</small>
                  </button>
                ))}
              </div>
            </aside>

            <section className="chat-pane">
              <div className="chat-thread">
                {sessions.length === 0 && (
                  <div className="empty-state">
                    <h3>BI dashboard is preparing data</h3>
                    <p>The avatar loads data from blob storage automatically.</p>
                  </div>
                )}
                {sessions
                  .slice()
                  .reverse()
                  .map((session) => (
                    <ChatItem
                      key={session.id}
                      session={session}
                      onFeedback={updateFeedback}
                    />
                  ))}
              </div>
            </section>

          </div>
        </section>
      )}

      <aside className="live-commentry-panel" aria-label="Live commentry">
        <div className="lc-header">
          <div className="lc-title-wrap">
            <span className="lc-signal-dot" aria-hidden="true"></span>
            <h2>Live Commentary</h2>
          </div>
          <span className="lc-live-pill">LIVE</span>
        </div>

        <div className="lc-activity-head">
          <span className="lc-activity-title">Activity</span>
          <small>{activityLog.length} events</small>
        </div>

        <div className="live-commentry-list">
          {activityLog.length === 0 && <div className="activity-empty muted">Waiting for agent actions...</div>}
          {activityLog.map((item) => (
            <div key={item.id} className={`activity-item tone-${item.tone}`}>
              <span className="activity-dot" aria-hidden="true"></span>
              <div className="activity-content">
                <div className="activity-meta">
                  <span className={`activity-tag tone-${item.tone}`}>{activityToneLabel(item.tone)}</span>
                  <small>{item.at}</small>
                </div>
                <p>{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </aside>

      <nav className="dock" aria-label="Application dock">
        <button
          className={`dock-item ${activeApp === "bi" ? "active" : ""}`}
          type="button"
          onClick={openBiDashboard}
          onDoubleClick={openBiDashboard}
          title="My System & App"
        >
          <span className="dock-icon bi">
            <BarChart3 size={20} />
          </span>
          <span>BI Dash</span>
        </button>
        <button
          className={`dock-item ${isNotepadOpen ? "active" : ""}`}
          type="button"
          onClick={openNotepad}
          title="Notepad"
        >
          <span className="dock-icon notes">
            <FileText size={19} />
          </span>
          <span>Notepad</span>
        </button>
        <button className="dock-item disabled" type="button" aria-disabled="true" tabIndex="-1">
          <span className="dock-icon mail">
            <Mail size={19} />
          </span>
          <span>Outlook</span>
        </button>
        <button className="dock-item disabled" type="button" aria-disabled="true" tabIndex="-1">
          <span className="dock-icon teams">
            <MessageSquare size={19} />
          </span>
          <span>Teams</span>
        </button>
      </nav>

      {isNotepadOpen && (
        <section
          className="notepad-window"
          style={{ left: `${notepadPos.x}px`, top: `${notepadPos.y}px` }}
          aria-label="Notepad"
        >
          <header className="notepad-header" onMouseDown={startNotepadDrag}>
            <h3>Notepad</h3>
            <button className="notepad-close" type="button" onClick={closeNotepad} aria-label="Close notepad">
              x
            </button>
          </header>
          <textarea
            value={notepadText}
            onChange={(event) => setNotepadText(event.target.value)}
            placeholder="Write your notes here..."
            aria-label="Notepad text"
          />
        </section>
      )}
    </main>
  );
}

function ChatItem({ session, onFeedback }) {
  const response = session.response;
  const availableCharts = response?.availableCharts || ["bar", "line", "scatter", "table"];
  const exportChartType = availableCharts.includes("bar")
    ? "bar"
    : (availableCharts.find((type) => type !== "table") || "bar");

  return (
    <article className="chat-item">
      {/* <div className="question-bubble">{session.question}</div> */}

      {session.status === "running" && (
        <div className="answer-card">
          <p className="muted">Working on your query...</p>
        </div>
      )}

      {response && (
        <div className="answer-card">
          <p>{response.explanation}</p>
          <details>
            <summary>View SQL</summary>
            <pre>{response.sql}</pre>
          </details>

          <ResultMasonry available={availableCharts} result={response.result} id={session.id} />

          <div className="answer-actions">
            <button
              type="button"
              onClick={() => exportCsv(response.result?.records || [], session.id)}
            >
              <Download size={15} />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => exportPng(`chart-${session.id}-${exportChartType}`)}
            >
              <Download size={15} />
              Export PNG
            </button>
            <button
              type="button"
              className={session.feedback === "up" ? "selected" : ""}
              onClick={() => onFeedback(session.id, "up")}
            >
              <ThumbsUp size={15} />
            </button>
            <button
              type="button"
              className={session.feedback === "down" ? "selected" : ""}
              onClick={() => onFeedback(session.id, "down")}
            >
              <ThumbsDown size={15} />
            </button>
          </div>
          {session.feedback && <small className="feedback-note">Thanks for the feedback.</small>}
        </div>
      )}
    </article>
  );
}

function ResultMasonry({ available, result, id }) {
  if (!result) return null;

  const items = [
    { id: "bar", title: "Revenue by Category" },
    { id: "line", title: "Monthly Revenue Trend" },
    { id: "scatter", title: "Store Revenue Scatter" },
    { id: "table", title: "Record Table" },
  ].filter((item) => available.includes(item.id));

  return (
    <div className="masonry-layout">
      {items.map((item) => (
        <section key={item.id} className={`masonry-item ${item.id === "table" ? "table" : ""}`}>
          <h4>{item.title}</h4>
          <ResultView chartType={item.id} result={result} id={`${id}-${item.id}`} />
        </section>
      ))}
    </div>
  );
}

function ResultView({ chartType, result, id }) {
  if (!result) return null;
  if (chartType === "line") {
    return <LineChart data={result.charts?.monthlySales || []} svgId={`chart-${id}`} />;
  }
  if (chartType === "scatter") {
    return <ScatterChart data={result.charts?.topStores || []} svgId={`chart-${id}`} />;
  }
  if (chartType === "table") {
    return <ResultTable records={result.records || []} />;
  }
  return <BarChart data={result.charts?.revenueByCategory || []} svgId={`chart-${id}`} />;
}

function BarChart({ data, svgId }) {
  const max = Math.max(...data.map((d) => d.revenue), 1);
  return (
    <svg id={svgId} className="result-svg" viewBox="0 0 680 240" role="img" aria-label="Revenue by category">
      {data.map((item, idx) => {
        const x = 30 + idx * 126;
        const height = (item.revenue / max) * 140;
        return (
          <g key={item.category}>
            <rect x={x} y={180 - height} width="82" height={height} rx="8" fill={item.color || "#6fa4f2"} />
            <text x={x + 41} y="200" textAnchor="middle">
              {item.category}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function LineChart({ data, svgId }) {
  if (!data.length) return null;
  const values = data.map((d) => d.revenue);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = data
    .map((d, i) => {
      const x = 40 + i * (580 / Math.max(data.length - 1, 1));
      const y = 180 - ((d.revenue - min) / range) * 130;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg id={svgId} className="result-svg" viewBox="0 0 680 240" role="img" aria-label="Monthly revenue trend">
      <polyline points={points} fill="none" stroke="#63a0f3" strokeWidth="4" />
      {data.map((d, i) => {
        const x = 40 + i * (580 / Math.max(data.length - 1, 1));
        const y = 180 - ((d.revenue - min) / range) * 130;
        return (
          <g key={d.month}>
            <circle cx={x} cy={y} r="4.5" fill="#3ac8a0" />
            <text x={x} y="206" textAnchor="middle">
              {d.month}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function ScatterChart({ data, svgId }) {
  const max = Math.max(...data.map((d) => d.revenue), 1);
  return (
    <svg id={svgId} className="result-svg" viewBox="0 0 680 240" role="img" aria-label="Store revenue scatter chart">
      {data.map((d, i) => {
        const x = 80 + i * 110;
        const y = 180 - (d.revenue / max) * 130;
        return (
          <g key={d.store}>
            <circle cx={x} cy={y} r="8" fill="#6fa4f2" />
            <text x={x} y="205" textAnchor="middle">
              {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function ResultTable({ records }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Store</th>
            <th>Region</th>
            <th>Category</th>
            <th>Revenue</th>
            <th>Units</th>
          </tr>
        </thead>
        <tbody>
          {records.map((item, idx) => (
            <tr key={`${item.store}-${idx}`}>
              <td>{item.store}</td>
              <td>{item.region}</td>
              <td>{item.category}</td>
              <td>{CURRENCY.format(item.revenue || 0)}</td>
              <td>{item.unitsSold || 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function exportCsv(records, sessionId) {
  const header = ["store", "region", "category", "revenue", "unitsSold", "margin", "inventoryStatus"];
  const rows = records.map((row) =>
    header.map((column) => JSON.stringify(String(row[column] === undefined ? "" : row[column]))).join(",")
  );
  const csv = [header.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `query-${sessionId}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function exportPng(svgId) {
  const svgElement = document.getElementById(svgId);
  if (!svgElement) return;
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svgElement);
  const image = new Image();
  const svgBlob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);

  image.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 800;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 80, 90, 1040, 560);
    const pngUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `chart-${Date.now()}.png`;
    link.href = pngUrl;
    link.click();
    URL.revokeObjectURL(url);
  };

  image.src = url;
}

function buildFallbackResponse(question, reason) {
  return {
    id: `fallback-${Date.now()}`,
    question,
    sql: "SELECT category, SUM(revenue) AS total_revenue FROM retail_sales_snapshot GROUP BY category ORDER BY total_revenue DESC;",
    explanation: "Displaying curated demo intelligence while blob data is initializing.",
    availableCharts: ["bar", "line", "scatter", "table"],
    chartDefault: "bar",
    commentary: [
      "Reading your question...",
      "Checking data service...",
      "Using fallback data from local store...",
      "Results delivered.",
    ],
    result: {
      metadata: { source: "frontend-fallback", notice: reason },
      charts: {
        revenueByCategory: [
          { category: "Consumer Tech", revenue: 1240000, color: "#4f8dff" },
          { category: "Home Living", revenue: 980000, color: "#36c7a1" },
          { category: "Fashion", revenue: 870000, color: "#f7b84f" },
          { category: "Wellness", revenue: 760000, color: "#f08db2" },
          { category: "Groceries", revenue: 710000, color: "#8fa9ff" },
        ],
        monthlySales: [
          { month: "Jan", revenue: 3120000 },
          { month: "Feb", revenue: 3285000 },
          { month: "Mar", revenue: 3410000 },
          { month: "Apr", revenue: 3660000 },
          { month: "May", revenue: 3895000 },
          { month: "Jun", revenue: 4210000 },
          { month: "Jul", revenue: 4475000 },
          { month: "Aug", revenue: 4725000 },
        ],
        topStores: [
          { store: "San Francisco Prime", region: "West", revenue: 742000 },
          { store: "New York Midtown", region: "East", revenue: 699000 },
          { store: "Dallas Legacy", region: "South", revenue: 655000 },
          { store: "Chicago River North", region: "Midwest", revenue: 612000 },
          { store: "Seattle Aurora", region: "West", revenue: 583000 },
          { store: "Miami Brickell", region: "South", revenue: 561000 },
        ],
      },
      records: [
        {
          store: "San Francisco Prime",
          region: "West",
          category: "Consumer Tech",
          revenue: 742000,
          unitsSold: 2940,
          margin: "36.4%",
          inventoryStatus: "Healthy",
        },
        {
          store: "New York Midtown",
          region: "East",
          category: "Fashion",
          revenue: 699000,
          unitsSold: 5180,
          margin: "33.8%",
          inventoryStatus: "Healthy",
        },
        {
          store: "Dallas Legacy",
          region: "South",
          category: "Home Living",
          revenue: 655000,
          unitsSold: 3780,
          margin: "31.7%",
          inventoryStatus: "Healthy",
        },
        {
          store: "Chicago River North",
          region: "Midwest",
          category: "Wellness",
          revenue: 612000,
          unitsSold: 4460,
          margin: "29.9%",
          inventoryStatus: "Watch",
        },
        {
          store: "Seattle Aurora",
          region: "West",
          category: "Groceries",
          revenue: 583000,
          unitsSold: 7340,
          margin: "24.3%",
          inventoryStatus: "Replenish",
        },
        {
          store: "Miami Brickell",
          region: "South",
          category: "Consumer Tech",
          revenue: 561000,
          unitsSold: 2510,
          margin: "35.1%",
          inventoryStatus: "Healthy",
        },
      ],
    },
  };
}

function classifyAgentStep(text) {
  const step = String(text || "").toLowerCase();
  if (
    step.includes("backend is unavailable") ||
    step.includes("service was unavailable") ||
    step.includes("failed") ||
    step.includes("error")
  ) {
    return "error";
  }
  if (step.includes("waiting") || step.includes("idle")) return "wait";
  if (step.includes("reading")) return "read";
  if (
    step.includes("generating") ||
    step.includes("checking") ||
    step.includes("fallback")
  ) {
    return "plan";
  }
  if (step.includes("running") || step.includes("query") || step.includes("executing")) return "exec";
  if (step.includes("chart") || step.includes("visual") || step.includes("results delivered") || step.includes("delivered")) {
    return "visual";
  }
  return "system";
}

function activityToneLabel(tone) {
  const map = {
    read: "Detection",
    plan: "Plan",
    exec: "Exec",
    visual: "Success",
    deliver: "Deliver",
    wait: "Waiting",
    error: "Alert",
    system: "System",
  };
  return map[tone] || "Activity";
}

export default App;
