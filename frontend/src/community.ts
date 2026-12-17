import { createContext, useContext, useEffect, useState } from "react";
import api, { feedback } from "./config/api";
export type Member = {
  id: number;
  name: string;
  username: string;
  profilePicture?: string;
};
export type Tag = { id: number; name: string; questionCount: number };
export type Question = {
  id: number;
  title: string;
  content: string;
  username: string;
  authorId: number;
  voteCount: number;
  answerCount: number;
  acceptedAnswerId?: number;
  tags: string[];
  collection?: string;
};
export type Answer = {
  id: number;
  user: Member;
  questionId: number;
  content: string;
  likeCount: number;
  commentCount: number;
  parentCommentId?: number;
};
type Activity = { questions: number[]; answers: number[]; following: number[] };
export function useData<T>(path: string, initial: T) {
  const [data, set] = useState(initial),
    [error, fail] = useState(""),
    [loading, wait] = useState(!!path),
    [version, bump] = useState(0);
  useEffect(() => {
    if (!path) return;
    const c = new AbortController();
    wait(true);
    fail("");
    api
      .get("/api/v1/" + path, { signal: c.signal })
      .then((r) => {
        if (!c.signal.aborted) set(r.data.data ?? r.data);
      })
      .catch((e) => {
        if (!c.signal.aborted) fail(feedback(e));
      })
      .finally(() => {
        if (!c.signal.aborted) wait(false);
      });
    return () => c.abort();
  }, [path, version]);
  return { data, set, error, loading, refresh: () => bump((v) => v + 1) };
}
export function useCommunity(user?: Member) {
  const tags = useData<Tag[]>("tags", []);
  const followed = useData<Tag[]>(
    user ? "users/" + user.id + "/followedTags" : "",
    [],
  );
  const activity = useData<Activity>(user ? "community" : "", {
    questions: [],
    answers: [],
    following: [],
  });
  const key = "askverse:saved:" + (user?.id ?? "guest");
  const [saved, setSaved] = useState<Question[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
      return [];
    }
  });
  const [error, fail] = useState("");
  function save(next: Question[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setSaved(next);
    } catch {
      fail("Unable to save. Check browser storage.");
    }
  }
  return { user, tags, followed, activity, saved, save, error, fail };
}
export const Community = createContext<ReturnType<typeof useCommunity> | null>(
  null,
);
export function useApp() {
  return useContext(Community)!;
}
