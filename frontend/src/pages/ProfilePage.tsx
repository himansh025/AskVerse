import { useState } from "react";
import { Link } from "react-router-dom";
import { Award } from "lucide-react";
import {
  useApp,
  useData,
  type Question,
  type Answer,
  type Member,
} from "../community";
import EditProfileModal from "../components/EditProfileModal";
type Profile = Member & {
  coverPicture?: string;
  bio?: string;
  location?: string;
  questions: Question[];
  answers: Answer[];
  comments: Answer[];
};
export default function ProfilePage() {
  const { user, activity, followed } = useApp();
  const profile = useData<Profile | null>("users/profile/" + user!.id, null);
  const p = profile.data;
  const [tab, set] = useState("Answers"),
    [editing, edit] = useState(false);
  if (!p)
    return profile.error ? (
      <button role="alert" onClick={profile.refresh}>
        {profile.error} Retry
      </button>
    ) : (
      <p>Loading profile…</p>
    );
  const votes =
    p.answers.reduce((n, a) => n + a.likeCount, 0) +
    p.questions.reduce((n, q) => n + (q.voteCount || 0), 0);
  const badges = [
    p.questions.length && "First question",
    p.answers.length && "First answer",
    p.comments.length && "Conversation starter",
    votes >= 10 && "10 upvotes",
  ].filter(Boolean);
  const entries =
    tab === "Answers"
      ? p.answers
      : tab === "Questions"
        ? p.questions
        : p.comments;
  return (
    <main className="columns">
      <section className="stack min-w-0">
        <div className="banner art h-40">
          {p.coverPicture && (
            <img
              className="w-full h-full object-cover"
              src={p.coverPicture}
              alt=""
            />
          )}
        </div>
        <div className="row flex-wrap">
          <span className="avatar large">
            {p.profilePicture ? (
              <img src={p.profilePicture} alt="" />
            ) : (
              p.name[0]
            )}
          </span>
          <div>
            <h1>{p.name}</h1>@{p.username}
          </div>
          <button className="chip ml-auto" onClick={() => edit(true)}>
            Edit profile
          </button>
        </div>
        <p>
          {p.location} {p.bio}
        </p>
        <div className="row flex-wrap">
          <span className="chip">{votes} reputation · 1 per upvote</span>
          <span>{activity.data.following.length} following</span>
        </div>
        <div className="tabs">
          {["Answers", "Questions", "Comments"].map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => set(t)}>
              {t}
            </button>
          ))}
        </div>
        {!entries.length && <p>No {tab.toLowerCase()} yet.</p>}
        {[...entries].reverse().map((e) => (
          <article className="panel stack" key={e.id}>
            {"title" in e ? (
              <Link to={"/question/" + e.id}>
                <h2>{e.title}</h2>
              </Link>
            ) : e.questionId ? (
              <Link className="accent" to={"/question/" + e.questionId}>
                View discussion →
              </Link>
            ) : null}
            <p className="line-clamp-4">{e.content}</p>
          </article>
        ))}
      </section>
      <aside className="stack">
        <section className="panel stack">
          <h2>Achievements</h2>
          {badges.length
            ? badges.map((b) => (
                <div key={String(b)} className="row">
                  <Award color="#c5790c" />
                  {b}
                </div>
              ))
            : "Ask your first question to earn a badge."}
        </section>
        <section className="panel stack">
          <h2>Topics</h2>
          {followed.data.map((t) => (
            <Link key={t.id} to={"/tags/" + t.id}>
              # {t.name}
            </Link>
          ))}
          <Link className="accent" to="/tags">
            Explore topics →
          </Link>
        </section>
      </aside>
      {editing && (
        <EditProfileModal
          isOpen
          userId={p.id}
          profileData={p}
          onClose={() => {
            edit(false);
            profile.refresh();
          }}
        />
      )}
    </main>
  );
}
