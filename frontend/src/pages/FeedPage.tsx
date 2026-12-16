import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  Bookmark,
  Search,
  Hash,
  MessageCircle,
  ArrowUpRight,
  PenLine,
  X,
  Flame,
} from "lucide-react";
import api from "../config/api";

type Question = {
  id: number;
  title: string;
  content: string;
  username: string;
  tags: string[];
  answerCount?: number;
};
const size = 20;
const tabs = ["Latest", "Most discussed", "Unanswered", "Saved"] as const;

export default function FeedPage() {
  const id = useSelector(
    (state: { auth: { user?: { id: number } } }) => state.auth.user?.id,
  );
  return <Feed key={id ?? "guest"} id={id} />;
}

function Feed({ id }: { id?: number }) {
  const key = "askverse:saved:" + (id ?? "guest");
  const [saved, setSaved] = useState<Question[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
      return [];
    }
  });
  const [notice, setNotice] = useState("");
  const [items, setItems] = useState<Question[]>([]);
  const [page, setPage] = useState(0);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [more, setMore] = useState(false);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Latest");
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setError(false);
    const path = id ? "feed/" + id : "questions/all";
    api
      .get("/api/v1/" + path, {
        params: { page, size },
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        const batch: Question[] = data.data ?? data;
        if (!Array.isArray(batch)) throw Error();
        setItems((old) =>
          Array.from(
            new Map([...old, ...batch].map((q) => [q.id, q])).values(),
          ),
        );
        setMore(batch.length === size);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [id, page, retry]);

  function toggle(q: Question) {
    const next = saved.some((s) => s.id === q.id)
      ? saved.filter((s) => s.id !== q.id)
      : [q, ...saved];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setSaved(next);
      setNotice("");
    } catch {
      setNotice("Unable to save changes. Check browser storage.");
    }
  }

  const library = tab === "Saved";
  const source = library
    ? saved.map((s) => items.find((q) => q.id === s.id) ?? s)
    : items;
  const counts = new Map<string, number>();
  for (const q of source)
    for (const t of q.tags ?? []) counts.set(t, (counts.get(t) ?? 0) + 1);
  const topics = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 7);
  const query = search.trim().toLowerCase();
  const visible = source.filter(
    (q) =>
      (!topic || q.tags?.includes(topic)) &&
      (tab !== "Unanswered" || q.answerCount === 0) &&
      [q.title, q.content, q.username, ...(q.tags ?? [])].some((v) =>
        v?.toLowerCase().includes(query),
      ),
  );
  if (tab === "Most discussed")
    visible.sort((a, b) => (b.answerCount ?? 0) - (a.answerCount ?? 0));
  function filterTopic(t: string) {
    setTopic(topic === t ? "" : t);
    window.scrollTo(0, 0);
  }

  return (
    <main className="av-feed">
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-r from-[#201a51] via-[#393090] to-[#6850e5] text-white px-6 sm:px-10 py-8">
        <img
          src="/orbit.svg"
          alt=""
          className="absolute right-0 top-0 h-full hidden md:block"
        />
        <div className="relative">
          <h1 className="text-3xl sm:text-4xl tracking-tight font-bold">
            Explore questions
          </h1>
          <label className="mt-5 flex gap-3 items-center bg-white text-slate-500 px-4 rounded-xl max-w-lg shadow-lg">
            <Search size={20} />
            <input
              type="search"
              aria-label="Search loaded questions"
              placeholder="Search questions, topics or people"
              className="w-full min-w-0 py-3.5 text-sm text-slate-900 outline-indigo-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
      </section>
      <div className="grid lg:grid-cols-[1fr_18rem] gap-6 mt-6">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap gap-1 text-sm font-semibold text-slate-600">
            {tabs.map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => {
                  setTab(t);
                  setTopic("");
                }}
                className="rounded-xl px-3 py-2.5"
              >
                {t}
                {t === "Saved" && " (" + saved.length + ")"}
              </button>
            ))}
          </div>
          <div
            className="flex gap-3 items-center text-sm text-slate-500"
            aria-live="polite"
          >
            {topic && (
              <button
                className="flex items-center gap-1 text-indigo-700"
                onClick={() => setTopic("")}
              >
                #{topic}
                <X size={15} />
              </button>
            )}
            {visible.length} of {source.length}{" "}
            {library ? "saved on this browser" : "loaded questions"}
          </div>
          {notice && <p role="alert">{notice}</p>}
          {visible.map((q) => {
            const marked = saved.some((s) => s.id === q.id);
            const url = "/question/" + q.id;
            return (
              <article
                key={q.id}
                className="av-panel p-5 sm:p-6 hover:border-indigo-300 transition-colors"
              >
                <div className="flex items-center gap-3 text-sm font-semibold">
                  <span
                    className={
                      "rounded-full grid place-items-center size-9 shrink-0 " +
                      [
                        "bg-teal-100 text-teal-800",
                        "bg-violet-100 text-violet-800",
                        "bg-orange-100 text-orange-800",
                      ][q.id % 3]
                    }
                  >
                    {q.username?.[0]?.toUpperCase() || "?"}
                  </span>
                  {q.username || "Anonymous"}
                  <button
                    className="ml-auto p-2 rounded-lg text-slate-500"
                    aria-label={"Save " + q.title}
                    aria-pressed={marked}
                    onClick={() => toggle(q)}
                  >
                    <Bookmark
                      size={19}
                      fill={marked ? "currentColor" : "none"}
                    />
                  </button>
                </div>
                <Link to={url} className="block mt-3 hover:text-indigo-700">
                  <h2 className="font-bold tracking-tight text-xl sm:text-2xl">
                    {q.title}
                  </h2>
                  <p className="mt-2 text-slate-600 leading-relaxed line-clamp-2">
                    {q.content}
                  </p>
                </Link>
                <div className="flex flex-wrap gap-2 my-4">
                  {q.tags?.map((t) => (
                    <button
                      key={t}
                      className="rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 px-3 py-1.5"
                      onClick={() => filterTopic(t)}
                    >
                      #{t}
                    </button>
                  ))}
                </div>
                <Link
                  to={url}
                  className="flex items-center gap-2 border-t border-slate-100 pt-4 text-sm font-semibold text-slate-600"
                >
                  <MessageCircle size={17} />
                  {q.answerCount ?? ""}{" "}
                  {q.answerCount === 1 ? "answer" : "answers"}
                  <span className="ml-auto flex items-center gap-1 text-indigo-700">
                    {q.answerCount === 0
                      ? "Write an answer"
                      : "Join discussion"}
                    <ArrowUpRight size={17} />
                  </span>
                </Link>
              </article>
            );
          })}
          {!visible.length && (library || (!busy && !error)) && (
            <div className="av-panel p-8 text-center">
              {library && !saved.length
                ? "Bookmark a question to read it later here."
                : "No matching questions in this list."}
              {(search || topic) && (
                <button
                  className="block mx-auto mt-3 text-indigo-700"
                  onClick={() => {
                    setTopic("");
                    setSearch("");
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
          {!library && (
            <div className="text-center py-3 font-semibold text-indigo-700">
              {busy ? (
                <p role="status">Loading questions…</p>
              ) : error ? (
                <button onClick={() => setRetry(retry + 1)}>
                  Couldn’t load questions. Retry
                </button>
              ) : (
                more && (
                  <button onClick={() => setPage(page + 1)}>
                    Load more questions
                  </button>
                )
              )}
            </div>
          )}
        </div>
        <aside className="space-y-5">
          <Link
            to="/ask"
            className="av-panel flex items-center gap-3 p-5 text-indigo-700 font-semibold hover:border-indigo-400"
          >
            <PenLine size={20} />
            Ask a question
            <ArrowUpRight className="ml-auto" size={18} />
          </Link>
          {topics.length > 0 && (
            <section className="av-panel p-5">
              <h2 className="flex items-center gap-2 font-bold mb-4">
                <Flame className="text-orange-500" size={21} />
                Top topics
              </h2>
              {topics.map(([t, n]) => (
                <button
                  key={t}
                  onClick={() => filterTopic(t)}
                  aria-pressed={topic === t}
                  className="flex w-full items-center rounded-lg gap-2 p-2 text-sm text-slate-600 font-medium"
                >
                  <Hash size={16} className="text-indigo-500" />
                  <span className="truncate">{t}</span>
                  <span className="ml-auto">{n}</span>
                </button>
              ))}
              <Link
                className="block mt-3 pt-4 border-t border-slate-100 text-indigo-700 text-sm font-semibold"
                to="/tags"
              >
                Explore all topics →
              </Link>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
