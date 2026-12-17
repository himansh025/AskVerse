import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, Flame, MessageCircle, Search } from "lucide-react";
import api from "../config/api";
import { useApp, type Question } from "../community";
import { Save, Share, Vote } from "../components/Actions";
import { Topic } from "./TagsPage";
const size = 20;
export default function Feed({ library = false }: { library?: boolean }) {
  const { user, saved, save, tags, followed, activity } = useApp();
  const id = user?.id,
    tag = useParams().id,
    landing = !id && !library && !tag;
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") || "");
  const [topic, setTopic] = useState("");
  const [collection, choose] = useState("");
  const [tab, setTab] = useState(
    landing ? "Most discussed" : id && !tag && !library ? "For you" : "Latest",
  );
  const [items, setItems] = useState<Question[]>([]);
  const [page, setPage] = useState(0);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setError(false);
    const path = tag
      ? "questions/tag/" + tag
      : id
        ? "feed/" + id
        : "questions/all";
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
  }, [id, page, retry, tag]);

  const source = library
    ? saved.map((s) => ({ ...s, ...items.find((q) => q.id === s.id) }))
    : items;
  const counts = new Map<string, number>();
  for (const q of source)
    for (const t of q.tags ?? []) counts.set(t, (counts.get(t) ?? 0) + 1);
  const topics = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 7);
  const query = search.trim().toLowerCase();
  const visible = source.filter(
    (q) =>
      (!collection || q.collection === collection) &&
      (!topic || q.tags?.includes(topic)) &&
      (tab !== "Unanswered" || q.answerCount === 0) &&
      [q.title, q.content, q.username, ...(q.tags ?? [])].some((v) =>
        v?.toLowerCase().includes(query),
      ),
  );
  if (tab === "Most discussed")
    visible.sort((a, b) => (b.answerCount ?? 0) - (a.answerCount ?? 0));
  const score = (q: Question) =>
    Number(activity.data.following.includes(q.authorId)) +
    Number(followed.data.some((t) => q.tags?.includes(t.name)));
  if (tab === "For you") visible.sort((a, b) => score(b) - score(a));
  const authors = [
    ...new Map(
      items
        .filter((q) => q.authorId && q.authorId !== id)
        .map((q) => [q.authorId, q.username]),
    ).entries(),
  ].slice(0, 4);
  const collections = [
    ...new Set(saved.flatMap((q) => (q.collection ? [q.collection] : []))),
  ];
  const searchBox = (
    <form
      className="field"
      onSubmit={(e) => {
        e.preventDefault();
        document.getElementById("results")?.scrollIntoView();
      }}
    >
      <Search />
      <input
        type="search"
        aria-label="Search loaded questions"
        placeholder={
          library ? "Search within saved" : "What are you curious about?"
        }
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <button aria-label="Show results" className="av-primary">
        <ArrowRight />
      </button>
    </form>
  );
  return (
    <>
      {landing && (
        <section className="hero art">
          <div className="wrap">
            <h1>
              Ask anything.
              <br />
              Discover <em>more.</em>
            </h1>
            <p>Get answers from people who share your curiosity.</p>
            {searchBox}
          </div>
        </section>
      )}
      <main className={user ? "" : "wrap public"}>
        {landing && tags.data.length > 0 && (
          <>
            <div className="row spread">
              <h2>Explore topics</h2>
              <Link className="accent" to="/tags">
                All topics →
              </Link>
            </div>
            <div className="tiles">
              {tags.data.slice(0, 6).map((t, i) => (
                <Topic key={t.id} tag={t} index={i} compact />
              ))}
            </div>
          </>
        )}
        {library ? (
          <>
            <h1>Saved questions</h1>
            {searchBox}
            <div className="tabs">
              <button aria-pressed={!collection} onClick={() => choose("")}>
                All saved
              </button>
              {collections.map((c) => (
                <button
                  key={c}
                  aria-pressed={collection === c}
                  onClick={() => choose(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </>
        ) : tag ? (
          <h1>
            # {tags.data.find((t) => String(t.id) === tag)?.name || "Topic"}
          </h1>
        ) : null}
        <div className={id && !library ? "columns" : ""}>
          <section className="stack min-w-0" id="results">
            {id && !tag && !library && (
              <div className="banner art">
                <h2>Welcome back, {user.name}</h2>
                <p>What are you curious about today?</p>
              </div>
            )}
            {landing && (
              <h2 className="row">
                <Flame color="#ef6415" />
                {search
                  ? "Search results"
                  : tab === "Most discussed"
                    ? "Most discussed"
                    : "Questions"}
              </h2>
            )}
            {!landing && !library && searchBox}
            {!library && (
              <div className="tabs">
                {[
                  ...(id && !tag ? ["For you"] : []),
                  "Latest",
                  "Most discussed",
                  "Unanswered",
                ].map((t) => (
                  <button
                    key={t}
                    aria-pressed={t === tab}
                    onClick={() => setTab(t)}
                  >
                    {t}
                  </button>
                ))}
                <Link to="/saved">Saved ({saved.length})</Link>
              </div>
            )}
            <small>
              {visible.length} of {source.length}{" "}
              {library ? "saved in this browser" : "loaded questions"}{" "}
              {topic && (
                <button className="chip" onClick={() => setTopic("")}>
                  {topic} ×
                </button>
              )}
            </small>
            <div className={landing ? "gridcards" : "stack"}>
              {visible.map((q) => (
                <article key={q.id} className="panel stack">
                  <div className="row">
                    <span className="avatar">{q.username?.[0] || "?"}</span>
                    <b>{q.username || "Anonymous"}</b>
                    <Save q={q} />
                  </div>
                  <Link to={"/question/" + q.id}>
                    <h2>{q.title}</h2>
                    <p className="line-clamp-2 mt-2">
                      {q.content.replace(/[*_`#>]/g, "")}
                    </p>
                  </Link>
                  <div className="row flex-wrap">
                    {q.tags?.map((t) => (
                      <button
                        className="chip"
                        key={t}
                        onClick={() => setTopic(t)}
                      >
                        # {t}
                      </button>
                    ))}
                  </div>
                  <div className="row border-t border-slate-100 pt-3 mt-auto">
                    <Vote kind="questions" count={q.voteCount} id={q.id} />
                    <Link className="row" to={"/question/" + q.id}>
                      <MessageCircle />
                      {q.answerCount}{" "}
                      {q.answerCount === 1 ? "answer" : "answers"}
                    </Link>
                    <Share id={q.id} />
                  </div>
                  {library && (
                    <button
                      className="accent text-left"
                      onClick={() => {
                        const c = prompt(
                          "Collection name (leave blank to remove)",
                          q.collection || "",
                        );
                        if (c !== null) {
                          save(
                            saved.map((s) =>
                              s.id === q.id
                                ? { ...s, collection: c.trim() }
                                : s,
                            ),
                          );
                          choose("");
                        }
                      }}
                    >
                      {q.collection
                        ? "Move from " + q.collection
                        : "+ Add to collection"}
                    </button>
                  )}
                </article>
              ))}
            </div>
            {!visible.length && (library || (!busy && !error)) && (
              <p className="panel">
                {library && !saved.length
                  ? "Bookmark a question to read it later."
                  : "No matches in this list."}
              </p>
            )}
            {!library &&
              (busy ? (
                <p role="status">Loading questions…</p>
              ) : error ? (
                <button role="alert" onClick={() => setRetry(retry + 1)}>
                  Couldn’t load questions. Retry
                </button>
              ) : (
                more && (
                  <button className="accent" onClick={() => setPage(page + 1)}>
                    Load more questions
                  </button>
                )
              ))}
          </section>
          {id && !library && (
            <aside className="stack">
              <section className="panel stack">
                <h2>Popular topics</h2>
                {topics.map(([t, n], i) => (
                  <button
                    className="row text-left"
                    key={t}
                    onClick={() => setTopic(t)}
                  >
                    <span className="avatar">{i + 1}</span>
                    {t}
                    <small className="ml-auto">{n}</small>
                  </button>
                ))}
                <Link to="/tags" className="accent">
                  Explore topics →
                </Link>
              </section>
              {!!authors.length && (
                <section className="panel stack">
                  <h2>Community members</h2>
                  {authors.map(([author, name]) => (
                    <div className="row spread" key={author}>
                      {name}
                      <Vote kind="following" id={author} />
                    </div>
                  ))}
                </section>
              )}
            </aside>
          )}
        </div>
      </main>
    </>
  );
}
