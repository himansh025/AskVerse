import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { feedback } from "../config/api";
import { useApp, useData, type Question } from "../community";
import Text from "../components/Markdown";
import AddTagModal from "../features/tags/AddTagModal";
export default function Ask() {
  const { user, tags } = useApp(),
    navigate = useNavigate();
  const key = "askverse:draft:" + user!.id;
  const [draft, set] = useState<{
    title: string;
    content: string;
    tagIds: number[];
  }>(() => {
    const empty = { title: "", content: "", tagIds: [] };
    try {
      return JSON.parse(localStorage.getItem(key) || "null") || empty;
    } catch {
      return empty;
    }
  });
  const [preview, toggle] = useState(false),
    [adding, modal] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [status, notify] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const recent = useData<Question[]>("questions/all?size=30", []);
  const { title, content, tagIds } = draft;
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(draft));
      notify("Draft saved in this browser");
    } catch {
      notify("Draft could not be saved");
    }
  }, [draft, key]);
  function format(prefix: string, suffix: string) {
    const el = ref.current!;
    const start = el.selectionStart,
      end = el.selectionEnd;
    const text = content.slice(start, end) || "text";
    set({
      ...draft,
      content:
        content.slice(0, start) + prefix + text + suffix + content.slice(end),
    });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + prefix.length,
        start + prefix.length + text.length,
      );
    });
  }
  async function submit() {
    if (!title.trim() || !content.trim())
      return fail("Enter a title and details.");
    wait(true);
    fail("");
    try {
      const r = await api.post("/api/v1/questions", {
        ...draft,
        userId: user!.id,
      });
      if (!r.data?.data?.id) throw Error();
      try {
        localStorage.removeItem(key);
      } catch {
        notify("Clear your local draft manually.");
      }
      navigate("/question/" + r.data.data.id);
    } catch (e) {
      fail(feedback(e));
    } finally {
      wait(false);
    }
  }
  const matches = recent.data
    .filter((q) =>
      title
        .toLowerCase()
        .split(/\s+/)
        .some((w) => w.length > 3 && q.title.toLowerCase().includes(w)),
    )
    .slice(0, 3);
  return (
    <main className="columns">
      <section className="stack">
        <h1>Ask a question</h1>
        <small>{status}</small>
        <div className="panel stack">
          <label>
            Title
            <input
              className="field"
              maxLength={255}
              placeholder="What would you like to know?"
              value={title}
              onChange={(e) => set({ ...draft, title: e.target.value })}
            />
          </label>
          <h2>Details</h2>
          <div className="tabs">
            {["Write", "Preview"].map((t, i) => (
              <button
                key={t}
                aria-pressed={preview === !!i}
                onClick={() => toggle(!!i)}
              >
                {t}
              </button>
            ))}
          </div>
          {preview ? (
            <Text>{content || "Nothing to preview yet."}</Text>
          ) : (
            <>
              <div className="row flex-wrap">
                {[
                  ["Bold", "**", "**"],
                  ["Italic", "*", "*"],
                  ["Link", "[", "](https://)"],
                  ["List", "\n- ", ""],
                  ["Quote", "\n> ", ""],
                  ["Code", "`", "`"],
                ].map(([label, a, b]) => (
                  <button
                    className="chip"
                    key={label}
                    onClick={() => format(a, b)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <textarea
                aria-label="Details"
                ref={ref}
                rows={8}
                value={content}
                placeholder="Share context and what you’ve tried…"
                onChange={(e) => set({ ...draft, content: e.target.value })}
              />
            </>
          )}
          <h2>Topics</h2>
          <div className="row flex-wrap">
            {tags.data
              .filter((t) => tagIds.includes(t.id))
              .map((t) => (
                <button
                  key={t.id}
                  className="chip"
                  onClick={() =>
                    set({ ...draft, tagIds: tagIds.filter((i) => i !== t.id) })
                  }
                >
                  {t.name} ×
                </button>
              ))}
            <select
              aria-label="Add topic"
              value=""
              onChange={(e) =>
                set({ ...draft, tagIds: [...tagIds, Number(e.target.value)] })
              }
            >
              <option value="" disabled>
                Add topic
              </option>
              {tags.data
                .filter((t) => !tagIds.includes(t.id))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </select>
            <button className="accent" onClick={() => modal(true)}>
              + New topic
            </button>
          </div>
          {error && <div role="alert">{error}</div>}
          <div className="row justify-end">
            <Link to="/">Cancel</Link>
            <button className="av-primary" onClick={submit} disabled={busy}>
              {busy ? "Posting…" : "Post question"}
            </button>
          </div>
        </div>
      </section>
      <aside className="stack">
        <div className="panel stack">
          <h2>Writing tips</h2>
          <p>
            Ask one specific question. Include the context someone needs to
            reproduce your problem.
          </p>
          <p>Choose relevant topics to help people find it.</p>
        </div>
        {!!matches.length && (
          <div className="panel stack">
            <h2>Possible matches</h2>
            {matches.map((q) => (
              <Link key={q.id} to={"/question/" + q.id}>
                {q.title}
              </Link>
            ))}
          </div>
        )}
      </aside>
      <AddTagModal
        isOpen={adding}
        onClose={() => modal(false)}
        onTagAdded={tags.refresh}
      />
    </main>
  );
}
