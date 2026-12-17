import { useState } from "react";
import { ArrowUp, Bookmark, Share2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api, { feedback } from "../config/api";
import { useApp, type Question } from "../community";
export function Vote({
  kind,
  id,
  count = 0,
}: {
  kind: "questions" | "answers" | "following";
  id: number;
  count?: number;
}) {
  const { activity, user, fail } = useApp(),
    navigate = useNavigate();
  const [busy, wait] = useState(false),
    [total, set] = useState<number>();
  const selected = activity.data[kind].includes(id);
  async function toggle() {
    if (!user)
      return navigate("/login", { state: { from: window.location.pathname } });
    wait(true);
    try {
      const r = await api.put(
        "/api/v1/community/" + kind + "/" + id + "?enabled=" + !selected,
      );
      set(r.data);
      activity.set((old) => ({
        ...old,
        [kind]: selected
          ? old[kind].filter((i) => i !== id)
          : [...old[kind], id],
      }));
    } catch (e) {
      fail(feedback(e));
    } finally {
      wait(false);
    }
  }
  return (
    <button
      className="chip"
      aria-label={
        kind === "following"
          ? undefined
          : (selected ? "Remove upvote" : "Upvote") +
            " (" +
            (total ?? count) +
            ")"
      }
      aria-pressed={selected}
      disabled={busy || activity.loading}
      onClick={toggle}
    >
      {kind === "following" ? (
        selected ? (
          "Following"
        ) : (
          "+ Follow"
        )
      ) : (
        <>
          <ArrowUp />
          {total ?? count}
        </>
      )}
    </button>
  );
}
export function Save({ q }: { q: Question }) {
  const { saved, save } = useApp();
  const active = saved.some((s) => s.id === q.id);
  return (
    <button
      className="ml-auto"
      aria-label={"Save " + q.title}
      aria-pressed={active}
      onClick={() =>
        save(active ? saved.filter((s) => s.id !== q.id) : [q, ...saved])
      }
    >
      <Bookmark fill={active ? "currentColor" : "none"} />
    </button>
  );
}
export function Share({ id }: { id: number }) {
  const [state, set] = useState("Share");
  return (
    <button
      className="row ml-auto"
      onClick={async () => {
        const url = location.origin + "/question/" + id;
        try {
          await navigator.clipboard.writeText(url);
          set("Copied!");
          setTimeout(() => set("Share"), 1800);
        } catch {
          window.prompt("Copy link", url);
        }
      }}
    >
      <Share2 />
      {state}
    </button>
  );
}
