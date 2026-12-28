/**
 * The parents' wall settings, Burrow Koin given or taken by hand, with a reason (run ISA wall-kit, ISC-85):
 * lane G's file, one section of /wall-settings (WallSettings.tsx). A parent
 * signed in on a phone sets it here; nothing in it is reachable from the wall.
 *
 * Approved mockup beats-9-parents.html, screen 3: pick a girl, Give or Take,
 * how many, why; the page shows her balance before and after, and one tap
 * sends it. A take never puts her below zero. The entry carries its own key,
 * kept until the server answers, so a retry never gives twice.
 */
import { KOIN } from './koin-styles.ts';
import { useRef, useState } from 'react';
import type { WallSettingsSectionProps } from '../sections.ts';
import { GirlPicker, KoinHead, KoinWaiting, useKoinFamily } from './KoinParts.tsx';
import { entryWords, handCheck, koinWords, newRequestKey, sendFailureWords, sendHand, type KoinFamily } from './koin-client.ts';

export const READY: boolean = true;

export const HAND_CHOICES = [1, 2, 5, 10] as const;

export type GiveDraft = { girl: string | null; give: boolean; amount: number; reason: string };
export type GiveActions = { onDraft: (draft: GiveDraft) => void; onSend: () => void };

export function GiveView({ family, draft, saving, message, actions }: { family: KoinFamily; draft: GiveDraft; saving: boolean; message: string; actions: GiveActions }) {
  const girl = family.people.find((p) => p.id === draft.girl) ?? null;
  const check = girl ? handCheck(girl, draft.give, draft.amount, draft.reason) : null;
  const set = (change: Partial<GiveDraft>) => { if (!saving) actions.onDraft({ ...draft, ...change }); };
  return (
    <>
      <GirlPicker girls={family.people} picked={draft.girl} onPick={(id) => set({ girl: id })} note="balance" />
      {girl ? (
        <section className={KOIN.card} aria-label={`Regalar o retirar a ${girl.name}`}>
          <div className={KOIN.choice} role="group" aria-label="Regalar o retirar">
            <button type="button" className={KOIN.chosen} aria-pressed={draft.give} disabled={saving} onClick={() => set({ give: true })}>Regalar</button>
            <button type="button" className={KOIN.chosen} aria-pressed={!draft.give} disabled={saving} onClick={() => set({ give: false })}>Retirar</button>
          </div>
          <div className={KOIN.choice} role="group" aria-label="Cuántos">
            {HAND_CHOICES.map((n) => <button type="button" key={n} className={KOIN.chosen} aria-pressed={draft.amount === n} disabled={saving} onClick={() => set({ amount: n })}>{n}</button>)}
          </div>
          <label className="tasks-field">O escribe cuántos
            <input type="number" inputMode="numeric" min={1} max={1000} step={1} value={draft.amount || ''} disabled={saving}
              onChange={(e) => { const amount = Number(e.currentTarget.value); set({ amount }); }} />
          </label>
          <label className="tasks-field">Por qué (lo leen en la pared)
            <input type="text" maxLength={140} value={draft.reason} disabled={saving} onChange={(e) => { const reason = e.currentTarget.value; set({ reason }); }} />
          </label>
          {check?.ok ? <p className={KOIN.after}>{girl.name}: {koinWords(girl.balance)}, luego {koinWords(check.after)}</p> : null}
          {check && !check.ok ? <p className={KOIN.why}>{check.why}</p> : null}
          <button type="button" className={KOIN.send} disabled={saving || !check?.ok} onClick={actions.onSend}>{check?.ok ? check.label : draft.give ? 'Regalar' : 'Retirar'}</button>
          {girl.history.length ? (
            <details className={KOIN.history}><summary>El Koin más reciente de {girl.name}</summary>
              <ul>{girl.history.slice(0, 10).map((entry) => <li key={entry.seq}>{entryWords(entry)}</li>)}</ul>
            </details>
          ) : null}
        </section>
      ) : <p className={KOIN.emptyOnGround}>Elige a un niño para regalar o retirar Koin.</p>}
      {message ? <p className={KOIN.messageOnGround} role="status">{message}</p> : null}
    </>
  );
}

export function GiveSection({ go }: WallSettingsSectionProps) {
  const { family, problem, reload } = useKoinFamily();
  const [draft, setDraft] = useState<GiveDraft>({ girl: null, give: true, amount: 5, reason: '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const savingRef = useRef(false);
  // One key per entry: a new draft gets a new key, a retry of the same draft keeps it.
  const key = useRef(newRequestKey());
  const onDraft = (next: GiveDraft) => {
    if (savingRef.current) return;
    // Tapping what is already picked changes nothing, so it keeps the key: a retry after a lost answer never gives twice.
    const same = next.girl === draft.girl && next.give === draft.give && next.amount === draft.amount && next.reason === draft.reason;
    if (!same) key.current = newRequestKey();
    setDraft(next); setMessage('');
  };
  const onSend = async () => {
    if (savingRef.current) return;
    const girl = family?.people.find((p) => p.id === draft.girl);
    if (!girl || !handCheck(girl, draft.give, draft.amount, draft.reason).ok) return;
    const sent = { ...draft }, requestKey = key.current;
    savingRef.current = true;
    setSaving(true); setMessage('');
    try {
      const answer = await sendHand({ user_id: girl.id, amount: sent.give ? sent.amount : -sent.amount, reason: sent.reason.trim(), request_key: requestKey });
      key.current = newRequestKey();
      if (answer.state === 'cannot_afford') setMessage(`${girl.name} tiene ${koinWords(answer.balance)}. Retirar no puede dejarla en negativo.`);
      else { setMessage(`${sent.give ? 'Regalado' : 'Retirado'}. ${girl.name} ahora tiene ${koinWords(answer.balance)}.`); setDraft({ ...sent, reason: '' }); }
      await reload();
    } catch (error) {
      // The key is kept, so tapping the same button again is answered with the first entry if it was saved.
      setMessage(sendFailureWords(error, `Toca ${sent.give ? 'Regalar' : 'Retirar'} de nuevo para comprobar: no ${sent.give ? 'regalará' : 'retirará'} dos veces. Si cambias algo primero, es un movimiento nuevo.`));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  return (
    <section className={KOIN.page} aria-label="Regalar o retirar Koin">
      <KoinHead title="Regalar o retirar" sub="Koin a mano" go={go} />
      {family ? <GiveView family={family} draft={draft} saving={saving} message={message} actions={{ onDraft, onSend: () => void onSend() }} /> : <KoinWaiting problem={problem} message={message} opening="Abriendo el Koin de los niños…" />}
    </section>
  );
}
