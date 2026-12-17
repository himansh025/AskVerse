import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Orbit,
  LoaderCircle,
  Mail,
  LockKeyhole,
  AtSign,
  UserRound,
} from "lucide-react";
import api, { feedback } from "../config/api";
import { login } from "../features/auth/authSlice";

export default function Auth({ signup = false }: { signup?: boolean }) {
  const [form, set] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
  });
  const [busy, wait] = useState(false),
    [slow, delay] = useState(false),
    [show, reveal] = useState(false);
  const [error, fail] = useState("");
  const navigate = useNavigate(),
    dispatch = useDispatch(),
    location = useLocation();
  useEffect(() => {
    if (busy) {
      const t = setTimeout(() => delay(true), 4000);
      return () => clearTimeout(t);
    }
  }, [busy]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const { password } = form,
      email = form.email.trim(),
      username = form.username.trim(),
      name = form.name.trim();
    if (signup && (!name || !username))
      return fail("Enter your name and username.");
    if (signup && /\s/.test(username))
      return fail("Choose a username without spaces.");
    wait(true);
    fail("");
    try {
      if (signup) {
        const { data } = await api.post("/api/v1/users/signup", {
          email,
          password,
          username,
          name,
        });
        if (!data?.data?.id) throw Error();
        navigate("/login", {
          state: { message: "Account created. Log in to continue." },
        });
        return;
      }
      const { data } = await api.post("/api/v1/users/signin", {
        email,
        password,
      });
      const token = data?.data?.token;
      if (typeof token !== "string" || !token.trim())
        return fail(
          "Login failed. The server returned no session. Please retry.",
        );
      const result = await api.get("/api/v1/users/me", {
        headers: { Authorization: "Bearer " + token },
      });
      const user = result.data?.data;
      if (!user?.id) return fail("Could not load your profile. Please retry.");
      localStorage.setItem("token", token);
      dispatch(login({ user, token }));
      const back = location.state?.from;
      navigate(
        typeof back === "string" && /^\/(question|tags)\/\d+$/.test(back)
          ? back
          : "/",
        { replace: true },
      );
    } catch (err) {
      fail(feedback(err));
    } finally {
      wait(false);
      delay(false);
    }
  }
  const strength = [
    form.password.length >= 8,
    form.password.length >= 12,
    /[A-Z]/.test(form.password) && /[a-z]/.test(form.password),
    /[^a-zA-Z]/.test(form.password),
  ].filter(Boolean).length;
  const fields = [
    ...(signup ? (["name", "username"] as const) : []),
    "email",
    "password",
  ] as const;
  return (
    <main className="auth">
      <section className="art">
        <Link className="brand" to="/">
          <Orbit />
          AskVerse
        </Link>
        <h1>{signup ? "Join AskVerse." : "Welcome back."}</h1>
        <p>
          {signup
            ? "Ask questions. Share what you know."
            : "Your next great conversation is waiting."}
        </p>
      </section>
      <form onSubmit={submit}>
        <h1>{signup ? "Create your account" : "Log in to AskVerse"}</h1>
        <p>
          {signup ? "Already a member? " : "New here? "}
          <Link className="accent" to={signup ? "/login" : "/signup"}>
            {signup ? "Log in" : "Create an account"}
          </Link>
        </p>
        {error ? (
          <div role="alert">{error}</div>
        ) : (
          location.state?.message && (
            <p role="status">{location.state.message}</p>
          )
        )}
        {fields.map((k) => {
          const Icon = {
            email: Mail,
            password: LockKeyhole,
            name: UserRound,
            username: AtSign,
          }[k];
          return (
            <div key={k}>
              <label htmlFor={k}>
                {
                  {
                    name: "Full name",
                    username: "Username",
                    email: "Email",
                    password: "Password",
                  }[k]
                }
              </label>
              <div className="field">
                <Icon />
                <input
                  id={k}
                  required
                  disabled={busy}
                  autoComplete={
                    k === "password"
                      ? signup
                        ? "new-password"
                        : "current-password"
                      : k
                  }
                  type={
                    k === "password" && !show
                      ? "password"
                      : k === "email"
                        ? "email"
                        : "text"
                  }
                  minLength={signup && k === "password" ? 8 : 1}
                  maxLength={k === "password" ? undefined : 255}
                  value={form[k]}
                  onChange={(e) => set({ ...form, [k]: e.target.value })}
                />
                {k === "password" && (
                  <button
                    type="button"
                    aria-label={show ? "Hide password" : "Show password"}
                    onClick={() => reveal(!show)}
                  >
                    {show ? <EyeOff /> : <Eye />}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {signup && (
          <small>
            {form.password.length < 8
              ? "Use at least 8 characters"
              : strength === 4
                ? "Strong password"
                : strength >= 3
                  ? "Moderate password"
                  : "Try a longer password with numbers or symbols"}{" "}
            <meter min="0" max="4" value={strength} />
          </small>
        )}
        {slow && (
          <p role="status">
            Still connecting to AskVerse. This may take a minute.
          </p>
        )}
        <button className="av-primary" disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle className="animate-spin" />
              {signup ? "Creating account…" : "Logging in…"}
            </>
          ) : (
            <>
              {signup ? "Create account" : "Log in"}
              <ArrowRight />
            </>
          )}
        </button>
      </form>
    </main>
  );
}
