import { useState } from 'react';
import { api } from '../api.ts';
import { Masthead } from '../ui.tsx';

const LAST_USERNAME = 'burrow:last-username';

const LABEL = 'mt-[18px] mb-2 block font-display text-[11px] uppercase tracking-[.26em] text-on-bg-3';
const FIELD =
  'mt-3.5 w-full rounded-(--radius) border-2 border-line-soft bg-surface p-3.5 font-body text-[16px] text-ink placeholder:text-ink-2 placeholder:opacity-100';

export function SignIn({ onDone }: { onDone: () => void }) {
  const [username, setUsername] = useState(() => localStorage.getItem(LAST_USERNAME) ?? '');
  const [password, setPassword] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  async function attempt() {
    if (busy) return;
    const normalizedUsername = username.trim().toLowerCase();
    setBusy(true);
    setNote('');
    try {
      await api.signIn(normalizedUsername, password);
      localStorage.setItem(LAST_USERNAME, normalizedUsername);
      onDone();
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'eso no funcionó');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app">
      <div className="weave" />
      <div className="inner mx-auto max-w-[520px]">
        <Masthead sub="inicia sesión" />
        <div className="mx-auto max-w-[420px] px-4 pb-10">
          <form
            aria-busy={busy}
            onSubmit={(event) => {
              event.preventDefault();
              void attempt();
            }}
          >
            <label className={LABEL} htmlFor="signin-username">Usuario</label>
            <input
              className={FIELD}
              id="signin-username"
              name="username"
              type="text"
              autoFocus
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="nombre.apellido"
              required
              value={username}
              onChange={(event) => setUsername(event.currentTarget.value)}
            />
            <label className={LABEL} htmlFor="signin-password">Contraseña</label>
            <input
              className={FIELD}
              id="signin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="contraseña"
              required
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
            />
            <button
              className="mt-[18px] block min-h-11 w-full min-w-11 cursor-pointer rounded-sm border-0 bg-accent p-3.5 text-center font-display text-[13px] uppercase tracking-[.12em] text-surface disabled:cursor-default disabled:border disabled:border-dashed disabled:border-disabled-line disabled:bg-surface-3 disabled:font-normal disabled:text-ink-2"
              type="submit"
              disabled={busy}
            >
              {busy ? 'Entrando…' : 'Entrar'}
            </button>
          </form>
          <p className="mt-3.5 min-h-[18px] text-center text-[12.5px] text-on-accent" aria-live="polite">{note}</p>
        </div>
      </div>
    </div>
  );
}
