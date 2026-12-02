import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import data from "./generated/agents.json";
import { fetchConfig, PasswordRequiredError, setPassword, streamPost } from "./api.js";

const TEAM = "__team__";
const ORCHESTRATOR = "orchestrator";
const STORAGE_KEY = "experts21.chats.v1";
const AGENTS = data.agents;
const BY_NAME = Object.fromEntries(AGENTS.map((a) => [a.name, a]));
const GROUP_COLORS = {
  Coordination: "#b7791f",
  "Strategy & market": "#7c3aed",
  "Coffee & product": "#c2410c",
  Finance: "#15803d",
  "Legal & regulatory": "#b91c1c",
  "Design, build & technology": "#0e7490",
  "Operations & people": "#1d4ed8",
  "Marketing & growth": "#be185d",
  "Team maintenance": "#475569",
};

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? { chats: {}, team: [] };
  } catch {
    return { chats: {}, team: [] };
  }
}

function Markdown({ children }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}

function Avatar({ agent, size = 36 }) {
  const color = GROUP_COLORS[agent.group] ?? "#475569";
  return (
    <span className="avatar" style={{ background: color, width: size, height: size, fontSize: size * 0.42 }}>
      {agent.first.slice(0, 1)}
    </span>
  );
}

function ModelBadge({ model }) {
  return <span className={`badge badge-${model}`}>{model}</span>;
}

// ---------------------------------------------------------------- sidebar
function Sidebar({ selected, onSelect, open }) {
  const [filter, setFilter] = useState("");
  const orchestrator = BY_NAME[ORCHESTRATOR];
  const groups = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = AGENTS.filter((a) => a.name !== ORCHESTRATOR).filter(
      (a) => !q || [a.first, a.title, a.name, a.group, a.voice].join(" ").toLowerCase().includes(q),
    );
    return data.groups
      .map((g) => ({ group: g, agents: list.filter((a) => a.group === g) }))
      .filter((g) => g.agents.length);
  }, [filter]);

  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="brand">
        <span className="brand-mark">☕</span>
        <div>
          <div className="brand-title">eXPERTS21</div>
          <div className="brand-sub">Miami specialty coffee shop advisors</div>
        </div>
      </div>

      <button className={`team-button ${selected === TEAM ? "active" : ""}`} onClick={() => onSelect(TEAM)}>
        <Avatar agent={orchestrator} size={40} />
        <span>
          <strong>Ask the whole team</strong>
          <small>
            {orchestrator.first} (orchestrator) picks the experts and combines their answers · <ModelBadge model={orchestrator.model} />
          </small>
        </span>
      </button>

      <input className="filter" placeholder="Search experts…" value={filter} onChange={(e) => setFilter(e.target.value)} />

      <nav className="agent-list">
        {groups.map(({ group, agents }) => (
          <div key={group} className="group">
            <div className="group-title" style={{ color: GROUP_COLORS[group] }}>
              {group}
            </div>
            {agents.map((a) => (
              <button
                key={a.name}
                className={`agent-item ${selected === a.name ? "active" : ""}`}
                onClick={() => onSelect(a.name)}
                title={`${a.voice}\n\nWorking style: ${a.style}`}
              >
                <Avatar agent={a} />
                <span className="agent-text">
                  <span className="agent-line">
                    <strong>{a.first}</strong> <ModelBadge model={a.model} />
                  </span>
                  <span className="agent-title">{a.title}</span>
                  <span className="agent-voice">{a.voice}</span>
                </span>
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-foot">{AGENTS.length} agents · built {new Date(data.generatedAt).toLocaleDateString()}</div>
    </aside>
  );
}

// ---------------------------------------------------------------- headers
function AgentHeader({ agent }) {
  const [more, setMore] = useState(false);
  return (
    <header className="chat-header">
      <Avatar agent={agent} size={48} />
      <div className="header-text">
        <h1>
          {agent.first} <span className="muted">· {agent.title}</span> <ModelBadge model={agent.model} />
        </h1>
        <p className="voice">
          <strong>Voice:</strong> {agent.voice}
        </p>
        <p className="voice">
          <strong>Working style:</strong> {agent.style}
        </p>
        <button className="link" onClick={() => setMore(!more)}>
          {more ? "Hide details" : "Skills & knowledge"}
        </button>
        {more && (
          <div className="details">
            <p>{agent.description}</p>
            <div className="chips">
              {agent.skills.map((s) => (
                <span key={s} className="chip">
                  {s}
                </span>
              ))}
            </div>
            <p className="muted small">
              Knowledge folder: {agent.knowledgeFiles.length ? agent.knowledgeFiles.join(", ") : "empty"}
            </p>
          </div>
        )}
      </div>
    </header>
  );
}

function TeamHeader() {
  const o = BY_NAME[ORCHESTRATOR];
  return (
    <header className="chat-header">
      <Avatar agent={o} size={48} />
      <div className="header-text">
        <h1>
          Ask the whole team <span className="muted">· run by {o.first}, the orchestrator</span> <ModelBadge model={o.model} />
        </h1>
        <p className="voice">
          {o.first} reads your question, picks the smallest panel of experts that covers it, briefs each one, runs them in
          parallel, then combines their memos into one answer, with any disagreements spelled out.
        </p>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------- message views
function ChatView({ messages }) {
  return messages.map((m, i) =>
    m.role === "user" ? (
      <div key={i} className="msg user">
        <div className="bubble">{m.content}</div>
      </div>
    ) : (
      <div key={i} className="msg assistant">
        <div className="bubble">
          {m.notice && <div className="notice">{m.notice}</div>}
          {m.content ? <Markdown>{m.content}</Markdown> : m.pending ? <Thinking /> : null}
          {m.error && <div className="error">⚠ {m.error}</div>}
        </div>
      </div>
    ),
  );
}

function Thinking({ label = "Thinking" }) {
  return (
    <span className="thinking">
      {label}
      <span className="dots">
        <i />
        <i />
        <i />
      </span>
    </span>
  );
}

function ExpertCard({ expert }) {
  const agent = BY_NAME[expert.agent];
  const [open, setOpen] = useState(false);
  const status = expert.error ? "failed" : expert.done ? "done" : expert.text ? "writing" : "thinking";
  return (
    <div className={`expert-card ${status}`}>
      <button className="expert-head" onClick={() => setOpen(!open)}>
        <Avatar agent={agent} size={28} />
        <span className="expert-name">
          <strong>{agent.first}</strong> <span className="muted">{agent.title}</span> <ModelBadge model={agent.model} />
        </span>
        <span className={`status status-${status}`}>{status}</span>
        <span className="chev">{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="expert-body">
          <div className="brief">
            <strong>Brief from the orchestrator:</strong> {expert.task}
          </div>
          {expert.text ? <Markdown>{expert.text}</Markdown> : !expert.error && <Thinking />}
          {expert.error && <div className="error">⚠ {expert.error}</div>}
        </div>
      )}
    </div>
  );
}

function TeamView({ turns }) {
  const o = BY_NAME[ORCHESTRATOR];
  return turns.map((t) => (
    <div key={t.id} className="team-turn">
      <div className="msg user">
        <div className="bubble">{t.question}</div>
      </div>
      <div className="msg assistant">
        <div className="bubble wide">
          {!t.plan && !t.error && <Thinking label={`${o.first} is choosing the experts`} />}
          {t.plan && (
            <div className="plan">
              <div className="plan-title">
                <strong>{o.first}'s plan:</strong> {t.plan.restated}
              </div>
              {t.plan.mode === "panel" && (
                <div className="experts">
                  {t.experts.map((e) => (
                    <ExpertCard key={e.agent} expert={e} />
                  ))}
                </div>
              )}
            </div>
          )}
          {t.stage === "synthesizing" && !t.answer && <Thinking label={`${o.first} is combining the answers`} />}
          {t.answer && (
            <div className="final">
              <Markdown>{t.answer}</Markdown>
            </div>
          )}
          {t.notice && <div className="notice">{t.notice}</div>}
          {t.error && <div className="error">⚠ {t.error}</div>}
        </div>
      </div>
    </div>
  ));
}

function PasswordModal({ onSubmit, onCancel }) {
  const [value, setValue] = useState("");
  return (
    <div className="modal-backdrop">
      <form
        className="modal"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(value);
        }}
      >
        <h2>Password required</h2>
        <p>This site is protected. Enter the password set in the APP_PASSWORD environment variable.</p>
        <input type="password" autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit">Save</button>
        </div>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------- app
export default function App() {
  const [selected, setSelected] = useState(TEAM);
  const [state, setState] = useState(loadState);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [askPassword, setAskPassword] = useState(false);
  const [config, setConfig] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const abortRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    fetchConfig().then(setConfig);
  }, []);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const messages = selected === TEAM ? null : state.chats[selected] ?? [];
  const turns = state.team;
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, turns, selected]);

  const select = (name) => {
    if (busy) return;
    setSelected(name);
    setSidebarOpen(false);
  };

  // ------------- one expert
  const updateChat = (agent, fn) =>
    setState((s) => ({ ...s, chats: { ...s.chats, [agent]: fn(s.chats[agent] ?? []) } }));
  const updateLast = (agent, patch) =>
    updateChat(agent, (msgs) => [...msgs.slice(0, -1), { ...msgs.at(-1), ...(typeof patch === "function" ? patch(msgs.at(-1)) : patch) }]);

  async function sendDirect(text) {
    const agent = selected;
    const history = (state.chats[agent] ?? []).filter((m) => !m.error && m.content).map(({ role, content }) => ({ role, content }));
    updateChat(agent, (msgs) => [...msgs, { role: "user", content: text }, { role: "assistant", content: "", pending: true }]);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await streamPost(
        "/api/chat",
        { agent, messages: [...history, { role: "user", content: text }] },
        {
          signal: controller.signal,
          onEvent: (ev) => {
            if (ev.type === "text") updateLast(agent, (m) => ({ content: m.content + ev.text }));
            if (ev.type === "notice") updateLast(agent, { notice: ev.message });
          },
        },
      );
      updateLast(agent, { pending: false });
    } catch (err) {
      if (err instanceof PasswordRequiredError) {
        updateChat(agent, (msgs) => msgs.slice(0, -2));
        setInput(text);
        setAskPassword(true);
      } else {
        updateLast(agent, { pending: false, error: controller.signal.aborted ? "Stopped." : err.message });
      }
    }
  }

  // ------------- whole team (orchestrator)
  const updateTurn = (id, fn) => setState((s) => ({ ...s, team: s.team.map((t) => (t.id === id ? { ...t, ...fn(t) } : t)) }));

  async function sendTeam(question) {
    const id = Date.now();
    const history = state.team.filter((t) => t.answer && !t.error).map((t) => ({ question: t.question, answer: t.answer }));
    setState((s) => ({ ...s, team: [...s.team, { id, question, stage: "planning", experts: [] }] }));
    const controller = new AbortController();
    abortRef.current = controller;
    const opts = { signal: controller.signal };
    try {
      // Step 1: the orchestrator plans the panel
      const { plan } = await streamPost("/api/plan", { question, history }, opts);
      updateTurn(id, () => ({ plan, stage: plan.mode === "panel" ? "experts" : "done", experts: plan.experts.map((e) => ({ ...e, text: "" })) }));
      if (plan.mode === "direct") {
        updateTurn(id, () => ({ answer: plan.direct_answer }));
        return;
      }

      // Step 2: the experts answer their briefs in parallel
      const setExpert = (agent, fn) =>
        updateTurn(id, (t) => ({ experts: t.experts.map((e) => (e.agent === agent ? { ...e, ...fn(e) } : e)) }));
      const orchestratorName = BY_NAME[ORCHESTRATOR].first;
      const memoText = Object.fromEntries(plan.experts.map((e) => [e.agent, { text: "", error: "" }]));
      const results = await Promise.allSettled(
        plan.experts.map((e) =>
          streamPost(
            "/api/chat",
            {
              agent: e.agent,
              messages: [
                {
                  role: "user",
                  content: `Brief from ${orchestratorName}, the orchestrator, for this question from the consultant:\n\n> ${question}\n\nYour task:\n${e.task}\n\nAnswer as an advisory memo, under 350 words.`,
                },
              ],
            },
            {
              ...opts,
              onEvent: (ev) => {
                if (ev.type !== "text") return;
                memoText[e.agent].text += ev.text;
                setExpert(e.agent, (x) => ({ text: x.text + ev.text }));
              },
            },
          ).then(
            () => setExpert(e.agent, () => ({ done: true })),
            (err) => {
              memoText[e.agent].error = err.message;
              setExpert(e.agent, () => ({ error: err.message }));
              throw err;
            },
          ),
        ),
      );
      if (controller.signal.aborted) throw new Error("Stopped.");
      const passwordFailure = results.find((r) => r.status === "rejected" && r.reason instanceof PasswordRequiredError);
      if (passwordFailure) throw passwordFailure.reason;
      if (results.every((r) => r.status === "rejected")) throw new Error("None of the experts could answer. See the errors above.");

      // Step 3: the orchestrator combines the memos
      updateTurn(id, () => ({ stage: "synthesizing" }));
      const memos = plan.experts.map((e) => ({ agent: e.agent, ...memoText[e.agent] }));
      await streamPost(
        "/api/synthesize",
        { question, history, plan, memos },
        {
          ...opts,
          onEvent: (ev) => {
            if (ev.type === "text") updateTurn(id, (t) => ({ answer: (t.answer ?? "") + ev.text }));
            if (ev.type === "notice") updateTurn(id, () => ({ notice: ev.message }));
          },
        },
      );
      updateTurn(id, () => ({ stage: "done" }));
    } catch (err) {
      if (err instanceof PasswordRequiredError) {
        setState((s) => ({ ...s, team: s.team.filter((t) => t.id !== id) }));
        setInput(question);
        setAskPassword(true);
      } else {
        updateTurn(id, () => ({ stage: "done", error: controller.signal.aborted ? "Stopped." : err.message }));
      }
    }
  }

  async function send(e) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setBusy(true);
    try {
      if (selected === TEAM) await sendTeam(text);
      else await sendDirect(text);
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  function clear() {
    if (busy) return;
    if (selected === TEAM) setState((s) => ({ ...s, team: [] }));
    else setState((s) => ({ ...s, chats: { ...s.chats, [selected]: [] } }));
  }

  const agent = selected === TEAM ? null : BY_NAME[selected];
  const empty = selected === TEAM ? turns.length === 0 : messages.length === 0;
  const placeholder = selected === TEAM ? "Ask the whole team a question…" : `Ask ${agent.first} a question…`;

  return (
    <div className="app">
      <Sidebar selected={selected} onSelect={select} open={sidebarOpen} />
      <main className="main">
        <button className="menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Show experts">
          ☰ Experts
        </button>
        {selected === TEAM ? <TeamHeader /> : <AgentHeader agent={agent} />}
        {config && !config.apiKeyConfigured && (
          <div className="banner">
            ANTHROPIC_API_KEY isn't set for this site. Add it in Netlify under Site configuration → Environment variables,
            then redeploy.
          </div>
        )}

        <section className="messages">
          {empty && (
            <div className="empty">
              {selected === TEAM ? (
                <>
                  <p>Try one of these:</p>
                  {[
                    "Should we open our first café in Brickell or Coral Gables?",
                    "How much money should we raise, and how should we split equity vs. an SBA loan?",
                    "Plan our opening: permits, build-out, hiring and pre-opening marketing, week by week.",
                  ].map((q) => (
                    <button key={q} className="example" onClick={() => setInput(q)}>
                      {q}
                    </button>
                  ))}
                </>
              ) : (
                <p>
                  {agent.first} answers as an advisory memo, using the research in docs/, {agent.skills.length} preloaded skills and
                  the knowledge folder knowledge/{agent.name}/.
                </p>
              )}
            </div>
          )}
          {selected === TEAM ? <TeamView turns={turns} /> : <ChatView messages={messages} />}
          <div ref={endRef} />
        </section>

        <form className="composer" onSubmit={send}>
          <textarea
            value={input}
            placeholder={placeholder}
            rows={2}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) send(e);
            }}
          />
          <div className="composer-actions">
            {busy ? (
              <button type="button" className="secondary" onClick={() => abortRef.current?.abort()}>
                Stop
              </button>
            ) : (
              <button type="button" className="secondary" onClick={clear} disabled={empty}>
                Clear
              </button>
            )}
            <button type="submit" disabled={busy || !input.trim()}>
              {selected === TEAM ? "Ask the team" : "Send"}
            </button>
          </div>
        </form>
        <p className="disclaimer">
          Advisors, not licensed professionals. Have an attorney, CPA, architect or insurance broker sign off on binding decisions.
        </p>
      </main>
      {askPassword && (
        <PasswordModal
          onSubmit={(v) => {
            setPassword(v);
            setAskPassword(false);
          }}
          onCancel={() => setAskPassword(false)}
        />
      )}
    </div>
  );
}
