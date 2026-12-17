import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useApp, useData, type Question, type Answer } from "../community";
import api, { feedback } from "../config/api";
import Text from "../components/Markdown";
import { Vote, Save, Share } from "../components/Actions";

function Compose({
  questionId,
  answerId,
  parentCommentId,
  done,
}: {
  questionId?: number;
  answerId?: number;
  parentCommentId?: number;
  done: () => void;
}) {
  const { user } = useApp();
  const [content, set] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const name = questionId ? "answer" : "comment";
  if (!user)
    return (
      <Link
        className="accent"
        to="/login"
        state={{ from: window.location.pathname }}
      >
        Log in to {name}
      </Link>
    );
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!content.trim() || busy) return;
        wait(true);
        fail("");
        try {
          await api.post("/api/v1/" + name + "s", {
            userId: user.id,
            content,
            questionId,
            answerId,
            parentCommentId,
          });
          set("");
          done();
        } catch (e) {
          fail(feedback(e));
        } finally {
          wait(false);
        }
      }}
    >
      <textarea
        required
        rows={questionId ? 4 : 2}
        maxLength={questionId ? undefined : 255}
        aria-label={name}
        placeholder={questionId ? "Write an answer…" : "Write a comment…"}
        value={content}
        onChange={(e) => set(e.target.value)}
      />
      {error && <div role="alert">{error}</div>}
      <button
        className="av-primary self-end"
        disabled={busy || !content.trim()}
      >
        {busy ? "Posting…" : "Post " + name}
      </button>
    </form>
  );
}
function Comments({ answerId }: { answerId: number }) {
  const [limit, more] = useState(30);
  const list = useData<Answer[]>(
    "comments/answer/" + answerId + "?size=" + limit,
    [],
  );
  const [reply, set] = useState<number>();
  function thread(parent?: number): React.ReactNode {
    return list.data
      .filter((c) =>
        parent
          ? c.parentCommentId === parent
          : !list.data.some((p) => p.id === c.parentCommentId),
      )
      .map((c) => (
        <div key={c.id} className="stack border-l-2 border-violet-200 pl-3">
          <b>{c.user?.username}</b>
          <p>{c.content}</p>
          <button
            className="accent self-start"
            onClick={() => set(reply === c.id ? undefined : c.id)}
          >
            Reply
          </button>
          {reply === c.id && (
            <Compose
              answerId={answerId}
              parentCommentId={c.id}
              done={() => {
                set(undefined);
                list.refresh();
                more(limit + 1);
              }}
            />
          )}
          {thread(c.id)}
        </div>
      ));
  }
  return (
    <div className="stack">
      {list.error && <div role="alert">{list.error}</div>}
      {thread()}
      {list.data.length >= limit && (
        <button onClick={() => more(limit + 30)}>More comments</button>
      )}
      <Compose
        answerId={answerId}
        done={() => {
          list.refresh();
          more(limit + 1);
        }}
      />
    </div>
  );
}
export default function Discussion() {
  const { user } = useApp(),
    { id } = useParams();
  const item = useData<Question | null>("questions/" + id, null);
  const q = item.data;
  const [limit, more] = useState(20),
    [open, set] = useState<number>(),
    [top, sort] = useState(true),
    [error, fail] = useState("");
  const answers = useData<Answer[]>(
    "answers/question/" + id + "?size=" + limit,
    [],
  );
  const related = useData<Question[]>("questions/all?size=30", []);
  if (!q)
    return item.error ? (
      <button role="alert" onClick={item.refresh}>
        {item.error} Retry
      </button>
    ) : (
      <p>Loading discussion…</p>
    );
  const list = [...answers.data].sort(
    (a, b) =>
      Number(b.id === q.acceptedAnswerId) -
        Number(a.id === q.acceptedAnswerId) ||
      (top ? b.likeCount - a.likeCount : b.id - a.id),
  );
  return (
    <main className={"columns " + (user ? "" : "wrap public")}>
      <section className="stack min-w-0">
        <Link className="accent" to="/">
          ← Back to feed
        </Link>
        <div className="row">
          <span className="avatar">{q.username?.[0]}</span>
          {q.username}
          <Save q={q} />
        </div>
        <h1>{q.title}</h1>
        <Text>{q.content}</Text>
        <div className="row flex-wrap">
          {q.tags?.map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </div>
        <div className="row">
          <Vote kind="questions" id={q.id} count={q.voteCount} />
          <Share id={q.id} />
        </div>
        <Compose
          questionId={q.id}
          done={() => {
            item.refresh();
            answers.refresh();
            more(Math.max(limit, q.answerCount + 1));
          }}
        />
        <div className="row spread">
          <h2>{q.answerCount} answers</h2>
          <select
            aria-label="Sort answers"
            value={top ? "Top" : "Newest"}
            onChange={(e) => sort(e.target.value === "Top")}
          >
            <option>Top</option>
            <option>Newest</option>
          </select>
        </div>
        {answers.error && (
          <button role="alert" onClick={answers.refresh}>
            {answers.error} Retry
          </button>
        )}
        {error && <div role="alert">{error}</div>}
        {list.map((a) => {
          const accepted = a.id === q.acceptedAnswerId;
          return (
            <article className="panel stack" key={a.id}>
              <div className="row spread">
                <b>{a.user?.username}</b>
                {accepted && (
                  <strong className="text-emerald-700">✓ Accepted</strong>
                )}
              </div>
              <Text>{a.content}</Text>
              <div className="row flex-wrap">
                <Vote kind="answers" id={a.id} count={a.likeCount} />
                <button
                  onClick={() => {
                    set(open === a.id ? undefined : a.id);
                    if (open === a.id) answers.refresh();
                  }}
                >
                  {open === a.id
                    ? "Hide comments"
                    : a.commentCount + " comments"}
                </button>
                {user && q.authorId === user.id && (
                  <button
                    className="accent ml-auto"
                    onClick={async () => {
                      try {
                        await api.put(
                          "/api/v1/community/accept/" +
                            q.id +
                            "/" +
                            a.id +
                            "?enabled=" +
                            !accepted,
                        );
                        fail("");
                        item.refresh();
                      } catch (e) {
                        fail(feedback(e));
                      }
                    }}
                  >
                    {accepted ? "Undo acceptance" : "Accept answer"}
                  </button>
                )}
              </div>
              {open === a.id && <Comments answerId={a.id} />}
            </article>
          );
        })}
        {list.length < q.answerCount && (
          <button onClick={() => more(limit + 20)}>Load more answers</button>
        )}
      </section>
      <aside className="panel stack">
        <h2>Related questions</h2>
        {related.data
          .filter(
            (s) => s.id !== q.id && s.tags?.some((t) => q.tags?.includes(t)),
          )
          .slice(0, 5)
          .map((s) => (
            <Link key={s.id} to={"/question/" + s.id}>
              {s.title}
            </Link>
          ))}
        <Link className="accent" to="/tags">
          Explore topics →
        </Link>
      </aside>
    </main>
  );
}
