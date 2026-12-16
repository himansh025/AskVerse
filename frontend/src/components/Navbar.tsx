import { Link, NavLink } from "react-router-dom";
import { Orbit, LogOut, Plus, UserRound } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../features/auth/authSlice";

export default function Navbar() {
  const user = useSelector(
    (state: { auth: { user: unknown } }) => state.auth.user,
  );
  const dispatch = useDispatch();
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <nav className="max-w-6xl mx-auto flex items-center gap-4 sm:gap-7 px-4 h-17 text-sm font-semibold">
        <Link
          to="/"
          className="flex items-center gap-2 text-xl tracking-tight font-bold mr-auto"
        >
          <Orbit
            className="bg-indigo-600 text-white p-1.5 rounded-xl"
            size={36}
          />
          AskVerse
        </Link>
        {user ? (
          <>
            <NavLink
              className="hidden sm:block aria-current:text-indigo-600"
              to="/"
            >
              Feed
            </NavLink>
            <NavLink to="/tags">Topics</NavLink>
            <Link to="/ask" aria-label="Ask a question" className="av-primary">
              <Plus size={18} />
              <span className="hidden sm:inline">Ask question</span>
            </Link>
            <Link to="/profile" aria-label="Profile">
              <UserRound size={20} />
            </Link>
            <Link
              to="/login"
              aria-label="Log out"
              onClick={() => {
                localStorage.removeItem("token");
                dispatch(logout());
              }}
            >
              <LogOut size={19} />
            </Link>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link className="av-primary" to="/signup">
              Sign up
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
