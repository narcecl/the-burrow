/**
 * The parents' wall settings, Burrow Koin: what each task and zone pays (run ISA wall-kit, ISC-76, ISC-121):
 * lane G's file, one section of /wall-settings (WallSettings.tsx). A parent
 * signed in on a phone sets it here; nothing in it is reachable from the wall.
 *
 * Approved mockup beats-9-parents.html, screen 4: pick a girl, her switch, and
 * each of her tasks and zones with Less and More in whole Koin. A task pays the
 * same for every girl who does it; a change pays from the next tick on. One tap
 * sends it: there is no Save step.
 */
import { KOIN } from './koin-styles.ts';
import { useRef, useState } from 'react';
import type { WallSettingsSectionProps } from '../sections.ts';
import { GirlPicker, KoinHead, KoinWaiting, useKoinFamily } from './KoinParts.tsx';
import { payWords, sendEarns, sendFailureWords, sendPay, stepPay, tasksOf, type KoinFamily, type KoinTask } from './koin-client.ts';

export const READY: boolean = true;

export type PayActions = { onPick: (girl: string) => void; onEarns: (girl: string, earns: boolean) => void; onPay: (task: KoinTask, koin: number) => void };

export function PayView({ family, picked, saving, message, actions }: { family: KoinFamily; picked: string | null; saving: string | null; message: string; actions: PayActions }) {
  const girl = family.people.find((p) => p.id === picked) ?? null;
  const tasks = girl ? tasksOf(family, girl.id) : [];
  return (
    <>
      <GirlPicker girls={family.people} picked={picked} onPick={actions.onPick} note="none" />
      {girl ? (
        <section className={KOIN.card} aria-label={`Cuánto pagan las tareas de ${girl.name}`}>
          <button type="button" className={KOIN.switch} aria-pressed={girl.earns} disabled={saving !== null} onClick={() => actions.onEarns(girl.id, !girl.earns)}>
            <span>{girl.name} gana Koin</span><b className={KOIN.switchWord}>{girl.earns ? 'Sí' : 'No'}</b>
          </button>
          {tasks.length ? null : <p className={KOIN.empty}>{girl.name} aún no tiene tareas ni zonas.</p>}
          {tasks.map((task) => (
            <div className={KOIN.pay} key={task.id} data-koin-task={task.id}>
              <div className={KOIN.payText}>
                <b>{/(?:zone|zona)$/i.test(task.name) ? <span className={KOIN.zone}>Zona</span> : null}{task.name}</b>
                <span>{payWords(task)}{task.who.length > 1 ? ' · igual para quien la haga' : ''}</span>
              </div>
              <div className={KOIN.step} role="group" aria-label={`Cuánto paga ${task.name}`}>
                <button type="button" className={KOIN.stepButton} aria-label={`Pagar menos por ${task.name}`} disabled={saving !== null || (task.pays ?? 0) <= 0} onClick={() => actions.onPay(task, stepPay(task.pays, -1))}>Menos</button>
                <span className={KOIN.value}>{task.pays ?? 0}</span>
                <button type="button" className={KOIN.stepButton} aria-label={`Pagar más por ${task.name}`} disabled={saving !== null} onClick={() => actions.onPay(task, stepPay(task.pays, 1))}>Más</button>
              </div>
            </div>
          ))}
          <p className={KOIN.note}>Un cambio paga desde su próximo registro. Lo que ya ganó queda como estaba.</p>
        </section>
      ) : <p className={KOIN.emptyOnGround}>Elige a un niño para ver cuánto pagan sus tareas.</p>}
      {message ? <p className={KOIN.messageOnGround} role="status">{message}</p> : null}
    </>
  );
}

export function PaySection({ go }: WallSettingsSectionProps) {
  const { family, problem, reload } = useKoinFamily();
  const [picked, setPicked] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  // One change at a time: every control waits while a write is out, so none is sent from numbers that write may change.
  const sending = useRef(false);
  const send = async (id: string, work: () => Promise<unknown>, done: string) => {
    if (sending.current) return;
    sending.current = true;
    setSaving(id); setMessage('');
    try { await work(); await reload(); setMessage(done); }
    // A pay is set, not added, so tapping again sends the same number and never pays twice.
    catch (error) { setMessage(sendFailureWords(error, 'Toca de nuevo para fijarlo: envía el mismo número, nunca más.')); }
    finally { sending.current = false; setSaving(null); }
  };
  const shown = picked ?? family?.people[0]?.id ?? null;
  return (
    <section className={KOIN.page} aria-label="Lo que pagan las tareas">
      <KoinHead title="Lo que pagan las tareas" sub="en Koin enteros" go={go} />
      {family ? (
        <PayView family={family} picked={shown} saving={saving} message={message} actions={{
          onPick: setPicked,
          onEarns: (girl, earns) => void send(girl, () => sendEarns(girl, earns), earns ? 'Ahora gana Koin.' : 'Dejó de ganar Koin.'),
          onPay: (task, koin) => void send(task.id, () => sendPay(task.id, koin), koin ? `${task.name} paga ${koin} Koin desde el próximo registro.` : `${task.name} ya no paga nada.`),
        }} />
      ) : <KoinWaiting problem={problem} message={message} opening="Abriendo lo que pagan las tareas…" />}
    </section>
  );
}
