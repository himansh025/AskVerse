import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  Bookmark,
  Compass,
  Home,
  LogOut,
  Orbit,
  Plus,
  Search,
  UserRound,
} from "lucide-react";
import { login, logout } from "./features/auth/authSlice";
import Auth from "./pages/Auth";
import Feed from "./pages/FeedPage";
import Ask from "./pages/AskQuestionPage";
import Explore from "./pages/TagsPage";
import Profile from "./pages/ProfilePage";
import Discussion from "./pages/QuestionDetailsPage";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./features/auth/ProtectedRoute";
import api, { feedback } from "./config/api";
import { Community, useCommunity, type Member } from "./community";
import "./design.css";

export default function App() {
  const user = useSelector((s: { auth: { user?: Member } }) => s.auth.user);
  const dispatch = useDispatch(),
    navigate = useNavigate();
  const [pending, wait] = useState(!!localStorage.getItem("token"));
  const [error, fail] = useState("");
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token || user) return;
    let current = true;
    api
      .get("/api/v1/users/me")
      .then(({ data }) => {
        if (!data?.data?.id) throw Error();
        if (current) {
          wait(false);
          dispatch(login({ user: data.data, token }));
        }
      })
      .catch((e) => {
        if (!current) return;
        wait(false);
        if ([401, 403].includes(e.response?.status)) {
          localStorage.removeItem("token");
          dispatch(logout());
          navigate("/login", {
            replace: true,
            state: { message: "Session expired. Please log in again." },
          });
        } else fail(feedback(e));
      });
    return () => {
      current = false;
    };
  }, [dispatch, navigate, user]);
  if (pending)
    return (
      <div role="status" className="p-10 text-center">
        Restoring your session…
      </div>
    );
  if (error)
    return (
      <div role="alert">
        {error} <button onClick={() => location.reload()}>Retry</button>{" "}
        <button
          onClick={() => {
            localStorage.removeItem("token");
            dispatch(logout());
            fail("");
            navigate("/login");
          }}
        >
          Log out
        </button>
      </div>
    );
  return (
    <Routes>
      <Route path="/login" element={<Auth key="login" />} />
      <Route path="/signup" element={<Auth key="signup" signup />} />
      <Route
        path="*"
        element={<Shell key={user?.id ?? "guest"} user={user} />}
      />
    </Routes>
  );
}

function Shell({ user }: { user?: Member }) {
  const ctx = useCommunity(user),
    dispatch = useDispatch(),
    navigate = useNavigate();
  const { pathname, search } = useLocation();
  const landing = !user && pathname === "/";
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <Community.Provider value={ctx}>
      <div className={landing ? "site landing" : "site"}>
        <header>
          <div className="wrap row">
            <Link to="/" className="brand">
              <Orbit />
              AskVerse
            </Link>
            {user ? (
              <>
                <form
                  className="field global"
                  onSubmit={(e) => {
                    e.preventDefault();
                    navigate(
                      "/?q=" +
                        encodeURIComponent(
                          String(new FormData(e.currentTarget).get("q")),
                        ),
                    );
                  }}
                >
                  <Search />
                  <input
                    name="q"
                    aria-label="Search AskVerse"
                    placeholder="Search AskVerse"
                  />
                </form>
                <Link className="av-primary" to="/ask">
                  <Plus />
                  Ask question
                </Link>
                <Link className="account" to="/profile">
                  {user.name}
                </Link>
                <button
                  aria-label="Log out"
                  onClick={() => {
                    localStorage.removeItem("token");
                    dispatch(logout());
                    navigate("/login");
                  }}
                >
                  <LogOut />
                </button>
              </>
            ) : (
              <>
                <Link to="/tags">Explore</Link>
                <Link to="/login">Log in</Link>
                <Link className="av-primary" to="/signup">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </header>
        <div className={user ? "wrap workspace" : ""}>
          {user && (
            <nav>
              {[
                ["/", "Home", Home],
                ["/tags", "Explore", Compass],
                ["/saved", "Saved", Bookmark],
                ["/profile", "Profile", UserRound],
              ].map(([url, label, Icon]) => (
                <NavLink key={String(url)} to={String(url)}>
                  <Icon />
                  {String(label)}
                </NavLink>
              ))}
              <div className="follows">
                <small>Following</small>
                {ctx.followed.data.map((t) => (
                  <Link key={t.id} to={"/tags/" + t.id}>
                    # {t.name}
                  </Link>
                ))}
                <Link to="/tags">Browse topics →</Link>
              </div>
            </nav>
          )}
          <div className="min-w-0">
            {ctx.error && (
              <div role="alert">
                {ctx.error}{" "}
                <button onClick={() => ctx.fail("")}>Dismiss</button>
              </div>
            )}
            <Routes>
              <Route path="/" element={<Feed key={pathname + search} />} />
              <Route path="/saved" element={<Feed key="saved" library />} />
              <Route path="/tags" element={<Explore />} />
              <Route path="/tags/:id" element={<Feed key={pathname} />} />
              <Route
                path="/question/:id"
                element={<Discussion key={pathname} />}
              />
              <Route element={<ProtectedRoute />}>
                <Route path="/ask" element={<Ask />} />
                <Route path="/profile" element={<Profile />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </div>
      </div>
    </Community.Provider>
  );
}
