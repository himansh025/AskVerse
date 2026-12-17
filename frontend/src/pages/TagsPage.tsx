import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Atom, BookOpen, Code2, Globe, Orbit, PenTool } from "lucide-react";
import { useApp, type Tag } from "../community";
import api, { feedback } from "../config/api";
import AddTagModal from "../features/tags/AddTagModal";

export function Topic({
  tag,
  index,
  compact = false,
}: {
  tag: Tag;
  index: number;
  compact?: boolean;
}) {
  const { user, followed, fail } = useApp(),
    navigate = useNavigate();
  const active = followed.data.some((t) => t.id === tag.id);
  const [busy, wait] = useState(false);
  const Icon = /space|astro/i.test(tag.name)
    ? Orbit
    : /design|art/i.test(tag.name)
      ? PenTool
      : /science|physics/i.test(tag.name)
        ? Atom
        : /tech|java|python|code|react/i.test(tag.name)
          ? Code2
          : [Globe, BookOpen][index % 2];
  async function follow() {
    if (!user) return navigate("/login");
    wait(true);
    try {
      const url = "/api/v1/users/" + user.id;
      if (active) await api.delete(url + "/unfollowTag/" + tag.id);
      else await api.post(url + "/followTag/" + tag.id);
      followed.set((old) =>
        active ? old.filter((t) => t.id !== tag.id) : [...old, tag],
      );
    } catch (e) {
      fail(feedback(e));
    } finally {
      wait(false);
    }
  }
  const path = "/tags/" + tag.id;
  if (compact)
    return (
      <Link className="panel row" to={path}>
        <Icon color="var(--purple)" />
        {tag.name}
      </Link>
    );
  return (
    <article className="panel stack">
      <Link to={path}>
        <div
          className="topic art"
          style={{ filter: "hue-rotate(" + index * 58 + "deg)" }}
        >
          <Icon />
        </div>
        <h2>{tag.name}</h2>
      </Link>
      <div className="row spread">
        <small>{tag.questionCount} questions</small>
        <button
          className="chip"
          disabled={busy || followed.loading}
          onClick={follow}
        >
          {active ? "✓ Following" : "+ Follow"}
        </button>
      </div>
    </article>
  );
}
export default function Explore() {
  const { user, tags, followed } = useApp();
  const [show, set] = useState(false),
    [query, search] = useState(""),
    [mine, filter] = useState(false);
  const list = tags.data.filter(
    (t) =>
      (!mine || followed.data.some((f) => f.id === t.id)) &&
      t.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <main className={"stack " + (user ? "" : "wrap public")}>
      <div className="row spread">
        <h1>Explore topics</h1>
        {user && (
          <button className="chip" onClick={() => set(true)}>
            + New topic
          </button>
        )}
      </div>
      <input
        className="field"
        type="search"
        placeholder="Filter topics…"
        aria-label="Filter topics"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {user && (
        <div className="tabs">
          <button aria-pressed={!mine} onClick={() => filter(false)}>
            All topics
          </button>
          <button aria-pressed={mine} onClick={() => filter(true)}>
            Following
          </button>
        </div>
      )}
      {tags.error ? (
        <button role="alert" onClick={tags.refresh}>
          {tags.error} Retry
        </button>
      ) : tags.loading ? (
        "Loading…"
      ) : !list.length ? (
        "No matching topics."
      ) : null}
      <div className="gridcards">
        {list.map((t) => (
          <Topic key={t.id} tag={t} index={tags.data.indexOf(t)} />
        ))}
      </div>
      <AddTagModal
        isOpen={show}
        onClose={() => set(false)}
        onTagAdded={tags.refresh}
      />
    </main>
  );
}
