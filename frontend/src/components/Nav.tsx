"use client";

import {
  ChartNoAxesColumn,
  ChevronsUpDown,
  CircleHelp,
  FileUp,
  Gauge,
  House,
  Inbox,
  List,
  type LucideIcon,
  Menu,
  MessageSquareText,
  Monitor,
  Moon,
  Repeat,
  ScanLine,
  Settings,
  Sun,
  WalletCards,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useChatBusy } from "@/features/chat/chatStore";
import { api } from "@/lib/api";
import { firebaseEnabled, signInWithGoogle, signOut, signOutSession } from "@/lib/auth";
import { useAuthMode } from "@/lib/authMode";
import { useApi, useDataVersion, useMe } from "@/lib/hooks";
import { LOCALES, defineMessages, setLocale, useLocale, useT } from "@/lib/i18n";
import { type ThemeChoice, setTheme, useThemeChoice } from "@/lib/theme";
import { switchUser, useAuthUser, useSession, useUserId } from "@/lib/user";
import { Brand } from "./Logo";

const messages = defineMessages({
  en: {
    dashboard: "Summary",
    chat: "Ask Kasa",
    reports: "Reports",
    expenses: "Expenses",
    receipts: "Scan receipt",
    import: "Import statement",
    inbox: "Inbox",
    budgets: "Budgets",
    subscriptions: "Subscriptions",
    house: "House",
    settings: "Settings",
    help: "Help",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    main: "Main",
    answering: "Kasa is answering",
    pending: "pending",
    theme: "Theme",
    light: "Light",
    system: "System",
    dark: "Dark",
    language: "Language",
    account: "Account and display",
    devUser: "Dev user",
    switch: "Switch",
    signOut: "Sign out",
    signIn: "Sign in with Google",
    signOutSession: "Sign out",
    signingOut: "Signing out",
    signInAccount: "Sign in",
  },
  tr: {
    dashboard: "Özet",
    chat: "Kasa'ya sor",
    reports: "Raporlar",
    expenses: "Harcamalar",
    receipts: "Fiş tara",
    import: "Ekstre yükle",
    inbox: "Gelen kutusu",
    budgets: "Bütçeler",
    subscriptions: "Abonelikler",
    house: "Ev",
    settings: "Ayarlar",
    help: "Yardım",
    openMenu: "Menüyü aç",
    closeMenu: "Menüyü kapat",
    main: "Ana menü",
    answering: "Kasa cevaplıyor",
    pending: "bekliyor",
    theme: "Tema",
    light: "Açık",
    system: "Sistem",
    dark: "Koyu",
    language: "Dil",
    account: "Hesap ve görünüm",
    devUser: "Dev kullanıcı",
    switch: "Geç",
    signOut: "Çıkış yap",
    signIn: "Google ile giriş yap",
    signOutSession: "Oturumu kapat",
    signingOut: "Oturum kapatılıyor",
    signInAccount: "Giriş yap",
  },
});
type Key = keyof (typeof messages)["en"];

type Item = { href: string; label: Key; icon: LucideIcon };

// Three groups, told apart by spacing: what you look at daily, what you record, what you plan.
const GROUPS: Item[][] = [
  [
    { href: "/", label: "dashboard", icon: WalletCards },
    { href: "/chat", label: "chat", icon: MessageSquareText },
    { href: "/inbox", label: "inbox", icon: Inbox },
  ],
  [
    { href: "/expenses", label: "expenses", icon: List },
    { href: "/receipts", label: "receipts", icon: ScanLine },
    { href: "/import", label: "import", icon: FileUp },
    { href: "/reports", label: "reports", icon: ChartNoAxesColumn },
  ],
  [
    { href: "/budgets", label: "budgets", icon: Gauge },
    { href: "/subscriptions", label: "subscriptions", icon: Repeat },
    { href: "/houses", label: "house", icon: House },
  ],
];

const isActive = (href: string, pathname: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

/** The app frame: a fixed sidebar on large screens, a top bar with a drawer on small ones. */
export function Nav() {
  const t = useT(messages);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);
  // Close the drawer after navigating.
  if (open && openedAt !== pathname) {
    setOpen(false);
    setOpenedAt(pathname);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background px-3 lg:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="main-menu"
          aria-label={t("openMenu")}
          onClick={() => {
            setOpen(true);
            setOpenedAt(pathname);
          }}
          className="inline-flex size-10 items-center justify-center rounded-lg hover:bg-foreground/5"
        >
          <Menu aria-hidden className="size-5" />
        </button>
        <Link href="/">
          <Brand />
        </Link>
      </header>

      {open && <div aria-hidden className="fixed inset-0 z-40 bg-black/45 lg:hidden" onClick={() => setOpen(false)} />}

      <nav
        id="main-menu"
        aria-label={t("main")}
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col overscroll-contain bg-sidebar transition-[transform,visibility] duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none lg:visible lg:w-60 lg:translate-x-0 ${open ? "visible translate-x-0 shadow-pop" : "invisible -translate-x-full"}`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between pr-3 pl-5 lg:h-16">
          <Link href="/">
            <Brand />
          </Link>
          <button
            type="button"
            aria-label={t("closeMenu")}
            onClick={() => setOpen(false)}
            className="inline-flex size-9 items-center justify-center rounded-lg text-muted hover:bg-foreground/5 lg:hidden"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 pt-1 pb-4">
          {GROUPS.map((items) => (
            <ul key={items[0].href} className="flex flex-col gap-0.5">
              {items.map((item) => (
                <NavLink key={item.href} item={item} active={isActive(item.href, pathname)} />
              ))}
            </ul>
          ))}
        </div>
        <AccountBox pathname={pathname} />
      </nav>
    </>
  );
}

function NavLink({ item, active }: { item: Item; active: boolean }) {
  const t = useT(messages);
  const userId = useUserId();
  const chatBusy = useChatBusy(userId);
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[15px] transition-colors ${
          active
            ? "bg-background font-medium text-foreground shadow-card"
            : "text-muted hover:bg-foreground/[0.05] hover:text-foreground"
        }`}
      >
        <Icon aria-hidden className={`size-[18px] shrink-0 ${active ? "text-accent" : ""}`} strokeWidth={1.75} />
        <span className="flex-1 truncate">{t(item.label)}</span>
        {item.href === "/chat" && chatBusy && (
          <span className="flex items-center gap-1.5 text-xs text-accent">
            <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-accent motion-reduce:animate-none" />
            <span className="sr-only">{t("answering")}</span>
          </span>
        )}
        {item.href === "/inbox" && <InboxCount />}
      </Link>
    </li>
  );
}

function InboxCount() {
  const t = useT(messages);
  const changed = useDataVersion("inbox");
  const expenses = useDataVersion("expenses");
  const pending = useApi(() => api.inbox.list("pending"), [changed, expenses]);
  const n = pending.data?.length ?? 0;
  if (n === 0) return null;
  return (
    <span className="min-w-5 rounded-md bg-accent px-1.5 text-center text-xs leading-5 font-medium text-accent-foreground tabular-nums">
      {n}
      <span className="sr-only"> {t("pending")}</span>
    </span>
  );
}

const THEMES: { value: ThemeChoice; label: Key; icon: LucideIcon }[] = [
  { value: "light", label: "light", icon: Sun },
  { value: "system", label: "system", icon: Monitor },
  { value: "dark", label: "dark", icon: Moon },
];

function ThemeSwitch() {
  const t = useT(messages);
  const choice = useThemeChoice();
  return (
    <div role="radiogroup" aria-label={t("theme")} className="grid flex-1 grid-cols-3 gap-0.5 rounded-lg bg-foreground/[0.06] p-0.5">
      {THEMES.map((theme) => {
        const Icon = theme.icon;
        const on = choice === theme.value;
        return (
          <button
            key={theme.value}
            type="button"
            role="radio"
            aria-checked={on}
            title={t(theme.label)}
            onClick={() => setTheme(theme.value)}
            className={`flex h-7 items-center justify-center rounded-md text-xs transition-colors ${on ? "bg-card font-medium text-foreground shadow-card" : "text-muted hover:text-foreground"}`}
          >
            <Icon aria-hidden className="size-3.5" />
            <span className="sr-only">{t(theme.label)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** TR / EN toggle. */
export function LanguageSwitch() {
  const t = useT(messages);
  const locale = useLocale();
  return (
    <div role="radiogroup" aria-label={t("language")} className="flex gap-0.5 rounded-lg bg-foreground/[0.06] p-0.5">
      {LOCALES.map((l) => (
        <button
          key={l.value}
          type="button"
          role="radio"
          aria-checked={locale === l.value}
          lang={l.value}
          title={l.label}
          onClick={() => setLocale(l.value)}
          className={`h-7 rounded-md px-2.5 text-xs font-medium uppercase transition-colors ${locale === l.value ? "bg-card text-foreground shadow-card" : "text-muted hover:text-foreground"}`}
        >
          {l.value}
        </button>
      ))}
    </div>
  );
}

/** The signed-in person at the foot of the sidebar; opens settings, help, theme and language. */
function AccountBox({ pathname }: { pathname: string }) {
  const t = useT(messages);
  const me = useMe();
  const userId = useUserId();
  const session = useSession();
  const auth = useAuthMode();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);
  if (open && openedAt !== pathname) {
    setOpen(false);
    setOpenedAt(pathname);
  }
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      box.current?.querySelector<HTMLButtonElement>("[data-account]")?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const name = me.data?.display_name || session?.user?.display_name || userId || "?";
  const loginEmail = session
    ? (me.data?.login_email ?? me.data?.email ?? session.user?.login_email ?? session.user?.email ?? null)
    : null;
  // The dev switcher only makes sense when the server takes X-User-Id and nobody signed in.
  const devSwitch = !session && !firebaseEnabled && auth.mode === "dev";
  const row = "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm hover:bg-foreground/[0.05]";
  return (
    <div ref={box} className="relative shrink-0 p-3">
      {open && (
        <div
          id="account-menu"
          className="animate-pop absolute inset-x-3 bottom-full flex origin-bottom flex-col gap-1 rounded-xl border border-border bg-card p-1.5 shadow-pop"
        >
          <Link href="/settings" className={row}>
            <Settings aria-hidden className="size-4 text-muted" /> {t("settings")}
          </Link>
          <Link href="/help" className={row}>
            <CircleHelp aria-hidden className="size-4 text-muted" /> {t("help")}
          </Link>
          <div className="my-1 flex gap-1.5">
            <ThemeSwitch />
            <LanguageSwitch />
          </div>
          {session ? (
            <SignOutButton />
          ) : firebaseEnabled ? (
            <AccountMenu />
          ) : devSwitch ? (
            <>
              <DevUserSwitcher compact />
              <Link href="/login" className={`${row} justify-center text-accent`}>
                {t("signInAccount")}
              </Link>
            </>
          ) : null}
        </div>
      )}
      <button
        type="button"
        data-account
        aria-expanded={open}
        aria-controls="account-menu"
        title={t("account")}
        onClick={() => {
          setOpen((o) => !o);
          setOpenedAt(pathname);
        }}
        className="flex w-full min-w-0 items-center gap-2.5 rounded-lg p-2 text-left transition-colors hover:bg-foreground/[0.05] aria-expanded:bg-foreground/[0.05]"
      >
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground text-sm font-medium text-background uppercase"
        >
          {name.slice(0, 1)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{name}</span>
          {loginEmail && <span className="block truncate text-xs text-muted">{loginEmail}</span>}
          {devSwitch && <span className="block truncate text-xs text-muted">dev: {userId}</span>}
        </span>
        <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-muted" />
      </button>
    </div>
  );
}

/** Ends the Kasa account session (POST /auth/logout) and goes to the sign-in page. */
export function SignOutButton({ className = "" }: { className?: string }) {
  const t = useT(messages);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await signOutSession();
        router.replace("/login");
      }}
      className={`h-8 rounded-md border border-border px-2 text-sm hover:bg-foreground/5 disabled:opacity-50 ${className}`}
    >
      {busy ? t("signingOut") : t("signOutSession")}
    </button>
  );
}

export function AccountMenu() {
  const t = useT(messages);
  const user = useAuthUser();
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {user ? (
        <>
          <span className="min-w-0 truncate text-muted">{user.email ?? user.displayName}</span>
          <button
            type="button"
            onClick={() => run(signOut)}
            className="h-8 rounded-md border border-border px-2 hover:bg-foreground/5"
          >
            {t("signOut")}
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => run(signInWithGoogle)}
          className="h-8 rounded-md bg-accent px-3 text-accent-foreground hover:opacity-90"
        >
          {t("signIn")}
        </button>
      )}
      {error && (
        <span role="alert" className="text-danger">
          {error}
        </span>
      )}
    </div>
  );
}

/** Dev mode only (no Firebase config): pick any user id, sent as X-User-Id.
 * `compact` hides the label visually (the sidebar box already says "dev"). */
export function DevUserSwitcher({ idPrefix = "dev-user", compact = false }: { idPrefix?: string; compact?: boolean }) {
  const t = useT(messages);
  const userId = useUserId();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = new FormData(e.currentTarget).get("user");
    switchUser(String(value ?? ""));
  }

  return (
    <form key={userId} onSubmit={onSubmit} className="flex min-w-0 items-center gap-2 text-sm">
      <label htmlFor={idPrefix} className={`whitespace-nowrap text-muted ${compact ? "sr-only" : ""}`}>
        {t("devUser")}
      </label>
      <input
        id={idPrefix}
        name="user"
        defaultValue={userId}
        autoComplete="off"
        placeholder={t("devUser")}
        title={t("devUser")}
        className={`h-8 min-w-0 rounded-md border border-border bg-background px-2 ${compact ? "flex-1" : "w-28"}`}
      />
      <button type="submit" className="h-8 whitespace-nowrap rounded-md border border-border px-2 hover:bg-foreground/5">
        {t("switch")}
      </button>
    </form>
  );
}
