import { useMemo, useState } from "react";

function Sidebar({
  user,
  avatarSrc,
  getInitials,
  links,
  searchValue,
  onSearchChange,
  isDarkMode,
  onToggleDarkMode,
  onLogout,
  children
}) {
  const [open, setOpen] = useState(false);
  const topLinks = useMemo(() => links.slice(0, 6), [links]);

  return (
    <>
      <div className="sidebar-nav-surface fixed left-0 right-0 top-0 z-30 px-6 py-3 transition-colors">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="icon-btn text-xl"
              aria-label="Open sidebar"
            >
              ☰
            </button>
            <input
              type="text"
              placeholder="Search students, jobs, or skills"
              value={searchValue}
              onChange={(event) => onSearchChange(event.target.value)}
              className={`input-field rounded-full lg:w-80 ${
                isDarkMode
                  ? "border-white/10 bg-white/10 text-white placeholder:text-slate-300"
                  : "bg-slate-50"
              }`}
            />
          </div>
          <nav className="flex flex-1 gap-2 overflow-x-auto pb-1 lg:justify-end">
            {topLinks.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                className={`soft-btn whitespace-nowrap px-3 py-2 text-xs ${
                  isDarkMode
                    ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white"
                    : ""
                }`}
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={onToggleDarkMode}
              className={`soft-btn whitespace-nowrap px-3 py-2 text-xs ${
                isDarkMode
                  ? "border-white/10 bg-white/10 text-white hover:bg-white/15"
                  : "bg-slate-100"
              }`}
            >
              {isDarkMode ? "Light Mode" : "Dark Mode"}
            </button>
          </nav>
        </div>
      </div>

      {open ? (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          className="fixed inset-0 z-40 bg-slate-950/50"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        className={`sidebar-drawer fixed left-0 top-0 z-50 h-screen w-80 max-w-[85vw] transform transition-transform duration-300 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col">
          <div className={isDarkMode ? "border-b border-white/10 p-5" : "border-b border-slate-200 p-5"}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-brand-200 text-lg font-semibold text-brand-800">
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(user?.name || "User")
                  )}
                </div>
                <div>
                  <p className="text-lg font-semibold">{user?.name || "Guest User"}</p>
                  <p className={`text-sm ${isDarkMode ? "text-slate-300" : "text-slate-500"}`}>
                    {user?.email || "No email"}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.2em] text-brand-300">
                    {user?.role || "guest"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="icon-btn text-sm"
                aria-label="Close sidebar"
              >
                ✕
              </button>
            </div>
          </div>

          <div className={isDarkMode ? "border-b border-white/10 p-4" : "border-b border-slate-200 p-4"}>
            <div className="space-y-2">
              {links.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={() => setOpen(false)}
                  className={`sidebar-link ${isDarkMode ? "text-slate-200 hover:bg-white/10 hover:text-white" : ""}`}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>

          <div className={isDarkMode ? "border-t border-white/10 p-4" : "border-t border-slate-200 p-4"}>
            <button
              type="button"
              onClick={onLogout}
              className="w-full rounded-xl bg-rose-500/15 px-4 py-3 text-left text-sm font-semibold text-rose-300 transition hover:bg-rose-500/25"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
