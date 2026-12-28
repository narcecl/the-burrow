/**
 * The parents' wall settings, Burrow Koin: what the kids asked for, approved or refused (run ISA wall-kit, ISC-83, ISC-140):
 * lane G's file, one section of /wall-settings (WallSettings.tsx). A parent
 * signed in on a phone sets it here; nothing in it is reachable from the wall.
 *
 * Approved mockup beats-9-parents.html, screen 2: each request a girl made at
 * the wall, what it costs and what she has left after it (her Koin is already
 * set aside), and one tap says yes or sends it back. No extra step. If the other
 * parent answered first, the tap says who and how, and nothing changes.
 */
import { KOIN } from './koin-styles.ts';
import { useState } from 'react';
import { houseTimeZone } from '../../../wall/home/header.ts';
import type { WallSettingsSectionProps } from '../sections.ts';
import { KoinHead, KoinWaiting, useKoinFamily } from './KoinParts.tsx';
import { answeredWords, answerReplyWords, koinWords, sendAnswer, sendFailureWords, type KoinFamily } from './koin-client.ts';

export const READY: boolean = true;

const time = (at: string) => new Date(at).toLocaleTimeString('es', { timeZone: houseTimeZone(), hour: 'numeric', minute: '2-digit' });

export function AsksView({ asks, saving, message, onAnswer }: { asks: KoinFamily['asks']; saving: number | null; message: string; onAnswer: (seq: number, yes: boolean) => void }) {
  return (
    <>
      {message ? <p className={KOIN.messageOnGround} role="status">{message}</p> : null}
      {asks.waiting.length ? asks.waiting.map((ask) => (
        <section key={ask.seq} className={KOIN.askCard} aria-label={`${ask.name} pidió ${ask.item_name}`} data-koin-ask={ask.seq}>
          <p className={KOIN.askWho}><b>{ask.name}</b> pidió esto en la pared, {time(ask.at)}</p>
          <p className={KOIN.askItem}><b>{ask.item_name}</b><span>{ask.price} Koin</span></p>
          <p className={KOIN.askAfter}>Apartados {ask.price} · queda {koinWords(ask.balance)}</p>
          <div className={KOIN.choice}>
            <button type="button" className={KOIN.answer} disabled={saving === ask.seq} onClick={() => onAnswer(ask.seq, true)}>Aprobar</button>
            <button type="button" className={KOIN.answerNo} disabled={saving === ask.seq} onClick={() => onAnswer(ask.seq, false)}>Devolver</button>
          </div>
        </section>
      )) : <p className={KOIN.emptyOnGround}>Nada está esperando. Cuando un niño pida en la pared, aparece aquí.</p>}
      {asks.answered_today.length ? (
        <section className={KOIN.card} aria-label="Respondidos hoy">
          <h2 className="label">Respondidos hoy</h2>
          {asks.answered_today.map((a) => <p key={a.seq} className={KOIN.answered}><b>{a.name} · {a.item_name}</b><span>{answeredWords(a)}</span></p>)}
        </section>
      ) : null}
    </>
  );
}

export function AsksSection({ go }: WallSettingsSectionProps) {
  const { family, problem, reload } = useKoinFamily();
  const [saving, setSaving] = useState<number | null>(null), [message, setMessage] = useState('');
  const onAnswer = async (seq: number, yes: boolean) => {
    const ask = family?.asks.waiting.find((a) => a.seq === seq);
    if (!ask || saving !== null) return;
    setSaving(seq); setMessage('');
    try { const reply = await sendAnswer(seq, yes); setMessage(answerReplyWords(reply, ask.item_name, ask.name)); await reload(); }
    catch (error) { setMessage(sendFailureWords(error, 'Toca de nuevo: un pedido se responde una vez, y el segundo toque dice quién respondió.')); }
    finally { setSaving(null); }
  };
  const waiting = family?.asks.waiting.length ?? 0;
  return (
    <section className={KOIN.page} aria-label="Pedidos">
      <KoinHead title="Pedidos" sub={family ? (waiting ? `${waiting} esperando por ti` : 'nada esperando') : 'lo que pidieron los niños'} go={go} />
      {family ? <AsksView asks={family.asks} saving={saving} message={message} onAnswer={(seq, yes) => void onAnswer(seq, yes)} /> : <KoinWaiting problem={problem} message={message} opening="Abriendo los pedidos…" />}
    </section>
  );
}
