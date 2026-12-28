import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { api, isRefusal, type MusicBrowse, type MusicGroup, type MusicItem, type MusicPlay, type MusicQuestion, type MusicQueue, type MusicResult, type MusicRoom, type MusicRooms, type MusicSections, type Person } from '../api.ts';
import { createVolumeSender, createVolumeSettler } from '../music-volume.ts';
import { musicFailure } from '../music-errors.ts';
import { scheduleMusicSearch } from '../music-search.ts';
import { DeskMasthead } from '../desk-head.tsx';
import { Icon } from '../icons.tsx';
import { readSince, saveLanded } from '../draft.ts';
import { kept } from '../kept.ts';
import { back, forgetOpened, initialOpened, useOpened } from '../navigation.ts';

/* Estilos compartidos. `BOX` e `INHERIT` son la base de los botones: tamaño táctil y tipografía heredada. */
const BOX = 'min-h-11 min-w-11 cursor-pointer disabled:cursor-default focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2';
const RING = 'focus-visible:outline-on-accent';
const SHEET_RING = 'focus-visible:outline-accent';
const INHERIT = '[font-family:inherit] [font-weight:inherit] [line-height:inherit]';
const DIM = 'disabled:opacity-60';
const PANEL = 'rounded-(--radius) border-2 border-line bg-surface text-ink shadow-card';
const HEADING = 'mx-0 mt-6 mb-3 [font:400_12px_var(--display)] uppercase tracking-[.16em] text-on-accent max-[1100px]:text-[11px] max-[1100px]:tracking-(--track) max-[1100px]:text-on-bg-3';
const COPY = 'text-[14px] leading-[1.5]';
const ICON = `${BOX} ${INHERIT} ${DIM} ${RING} w-11 flex-[0_0_44px] border-0 bg-transparent p-0 [font-size:inherit]`;
const SKIP = `${BOX} ${INHERIT} ${DIM} ${RING} w-11 max-w-16 flex-[0_0_44px] border-0 bg-transparent p-0 text-[24px] text-on-bg`;
const PLAY_BUTTON = `${BOX} ${INHERIT} ${RING} grid place-items-center rounded-[50%] border-0 bg-accent p-0 text-surface disabled:border disabled:border-dashed disabled:border-disabled-line disabled:bg-disabled-bg disabled:text-disabled-ink [&_svg.i]:fill-current! [&_svg.i]:stroke-[2.4]!`;
const PLAY_SMALL = `${PLAY_BUTTON} size-11 flex-[0_0_44px] text-[18px] [&_svg.i]:size-5!`;
const PLAY_LARGE = `${PLAY_BUTTON} size-16 flex-[0_0_64px] text-[24px] [&_svg.i]:size-7!`;
const CHIP = `${BOX} ${INHERIT} ${DIM} ${RING} min-w-11 shrink-0 truncate rounded-[99px] border-[1.5px] border-gold-ink bg-surface-2 px-[9px] py-[5px] text-[12px] text-ink`;
/* Hoja de habitaciones. */
const ACTION = `${BOX} ${DIM} ${SHEET_RING} rounded-sm border bg-surface tracking-[.04em] max-[1100px]:text-[12px]`;
const ACTION_FONT = '[font:10px_var(--display)]';
const ACTION_ACCENT = 'border-accent text-accent';
const SMALL_ACTION = `${ACTION} ${ACTION_FONT} ${ACTION_ACCENT} max-w-[82px] px-2 py-[5px]`;
const SHEET_TITLE = 'mx-0 my-3 [font:400_24px_var(--display)] tracking-normal text-ink';
const SHEET_COPY = 'text-[14px] leading-[1.5] text-ink-2';
const SHEET_CTA = `${BOX} ${INHERIT} ${DIM} ${SHEET_RING} mt-2 w-full rounded-(--radius) border-2 p-3 [font-size:inherit]`;
/** La tarjeta de Música en Inicio; Inicio la usa también para el hueco mientras carga. */
export const MUSIC_HOME_CARD = 'mx-0 mt-0 mb-[18px] min-w-0 rounded-(--radius) border border-line bg-surface p-4 font-body text-ink shadow-card';
export const MUSIC_HOME_COPY = 'mx-0 my-1 text-[13px] text-ink-2';

const ALBUM_ACTION = `${BOX} ${INHERIT} ${DIM} ${RING} rounded-(--radius) border px-3 py-2.5 text-[14px] aria-pressed:underline`;

/** An album's or artist's opened level (O18): the item's id, never the item. */
type MusicCollectionLevel = string;

const labels = { track: 'Canción', album: 'Álbum', artist: 'Artista', playlist: 'Lista' };
const sectionLabels = { songs: 'Canciones', artists: 'Artistas', albums: 'Álbumes', playlists: 'Listas' } as const;
const STATE_WORDS: Record<string, string> = { Playing: 'Reproduciendo', Paused: 'Pausado', Idle: 'Inactivo', Offline: 'Sin conexión', 'TV audio': 'Audio de TV' };
const stateWord = (state: string) => STATE_WORDS[state] ?? state;
// The transport triangles carry U+FE0E (text presentation): without it iOS
// draws ▶ and ◀ as blue emoji tiles inside the red Play disc (phone pass P6).
const PLAY = '▶︎';
const PREVIOUS = '▮◀︎';
const NEXT = '▶︎▮';
/** The round Play disc draws an icon, never a text glyph (Prayer phase 48, ISC-34). The aria-label says which. */
function PlayIcon({ pending, playing }: { pending: boolean; playing: boolean }) {
  return <Icon name={pending ? 'dots' : playing ? 'pause' : 'play'} />;
}
const clock = (value: number) => `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`;
function Art({ src, title, large = false, className = 'size-11' }: { src?: string | null; title: string; large?: boolean; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return <div className={`grid place-items-center overflow-hidden rounded-sm bg-[linear-gradient(150deg,var(--accent-2),var(--bg-2))] text-on-bg ${large ? 'aspect-square h-auto border border-line shadow-card [font:64px_var(--display)]' : '[font:20px_var(--display)]'} shrink-0 ${className}`}>{src && !failed ? <img className="size-full object-cover" src={src} alt="" onError={() => setFailed(true)} /> : <span aria-hidden="true">{title.slice(0, 2) || '♫'}</span>}</div>;
}
export function MusicBadge({ state, symbol, className = '' }: { state: MusicRoom['state']; symbol: string; className?: string }) {
  return <span className={`inline-flex items-center gap-[5px] whitespace-nowrap rounded-sm border border-ink-2 bg-surface px-[7px] py-1 [font:10px_var(--display)] uppercase tracking-[.1em] text-ink-2 max-[1100px]:px-1.5 max-[1100px]:py-[3px] max-[1100px]:text-[11px] data-[state=Idle]:border-dashed data-[state=Offline]:border-dotted data-[state=Offline]:bg-surface-3 data-[state=Playing]:border-accent-2 data-[state=Playing]:bg-accent-2 data-[state=Playing]:text-surface data-[state=TV_audio]:text-gold-ink data-[state=TV_audio]:[border:3px_double_var(--gold-ink)] ${className}`} data-state={state}><span aria-hidden="true">{symbol}</span>{stateWord(state)}</span>;
}
function RoomChip({ room, onClick, className = 'max-w-[140px]' }: { room: MusicRoom | null; onClick: () => void; className?: string }) {
  return <button className={`${CHIP} ${className}`} title={room?.group_names.join(', ')} aria-label={room ? `Reproducir en ${room.group_names.join(', ')}` : 'Elegir una habitación'} onClick={onClick}>♧ {room ? `${room.name}${room.members.length > 1 ? ` + ${room.members.length - 1}` : ''}` : 'Elegir habitación'} ▾</button>;
}
export function MusicMiniPlayer({ room, pending, onOpen, onRooms, onControl }: { room: MusicRoom | null; pending: boolean; onOpen: () => void; onRooms: () => void; onControl: () => void }) {
  return <div className={`fixed bottom-[calc(71px+env(safe-area-inset-bottom))] left-1/2 z-40 flex w-[calc(100%-20px)] max-w-[736px] items-center gap-[5px] px-[7px] pt-2.5 pb-2 [transform:translateX(-50%)] ${PANEL} max-[1100px]:grid max-[1100px]:w-[calc(100%-32px)] max-[1100px]:grid-cols-[minmax(0,1fr)_auto] max-[1100px]:gap-x-2 max-[1100px]:gap-y-1.5 max-[1100px]:px-2 max-[1100px]:[grid-template-areas:'song_play'_'chip_play'] min-[1100px]:bottom-6 min-[1100px]:left-[calc(50%+var(--side-width)/2)] min-[1100px]:w-[calc(100%-var(--side-width)-96px-2*var(--sp-4))] min-[1100px]:max-w-[calc(var(--frame-width)-2*var(--sp-4))]`} aria-label="Mini-reproductor" data-window-fixed="">
    <progress className="absolute top-0 left-0 h-[3px] w-full appearance-none border-0 bg-surface-3 text-gold-ink [&::-moz-progress-bar]:bg-gold-ink [&::-webkit-progress-bar]:bg-surface-3 [&::-webkit-progress-value]:bg-gold-ink" value={room?.position ?? 0} max={room?.duration || 1} aria-label="Posición de la canción" />
    <button className={`${BOX} ${INHERIT} ${DIM} ${RING} flex min-w-0! flex-1 items-center gap-2 border-0 bg-transparent p-0 text-left text-ink [font-size:inherit] max-[1100px]:[grid-area:song]`} onClick={onOpen} aria-label="Abrir Reproduciendo ahora"><Art className="size-[38px]" src={room?.art} title={room?.title || 'Música'} /><span className="block min-w-0 flex-1"><b className="block truncate text-[14px] font-normal">{room?.title || 'Elige algo para reproducir'}</b><small className="mt-[3px] block truncate text-[12px] text-ink-2">{room ? <>{room.symbol} {stateWord(room.state)}{room.artist ? ` · ${room.artist}` : ''}</> : 'Tu música, por toda la casa'}</small></span></button>
    <RoomChip className="max-w-[120px] max-[1100px]:max-w-full max-[1100px]:[justify-self:start] max-[1100px]:[grid-area:chip]" room={room} onClick={onRooms} />
    <button className={`${PLAY_SMALL} max-[1100px]:self-center max-[1100px]:[grid-area:play]`} onClick={onControl} disabled={pending || !room?.playable || room.state === 'TV audio'} aria-label={pending ? 'Comprobando altavoz' : room?.state === 'Playing' ? 'Pausar' : 'Reproducir'}><PlayIcon pending={pending} playing={room?.state === 'Playing'} /></button>
  </div>;
}
function Sheet({ children, label, onClose }: { children: ReactNode; label: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const focusable = () => [...(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]') ?? [])];
    focusable()[0]?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const elements = focusable(); const first = elements[0], last = elements.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); previous?.focus(); };
  }, []);
  const content = <div className="fixed top-0 right-0 bottom-[calc(76px+env(safe-area-inset-bottom))] left-0 z-100 flex items-end justify-center bg-[color-mix(in_srgb,var(--bg-2)_85%,transparent)] font-body min-[1100px]:bottom-0"><div className="box-border w-full max-w-[760px] overflow-auto rounded-t-[12px] border-2 border-line bg-surface px-3 pt-2 pb-6 text-ink max-[1100px]:max-h-[calc(100dvh-100px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-[1100px]:mb-6 min-[1100px]:max-h-[90dvh] min-[1100px]:rounded-[12px]" ref={ref} role="dialog" aria-modal="true" aria-label={label}><div className="mx-auto mt-0 mb-2.5 h-1 w-9 rounded-[4px] bg-line-soft" />{children}</div></div>;
  // Escape the shell's stacking context so the Perch cannot paint over the sheet.
  return typeof document === 'undefined' ? content : createPortal(content, document.body);
}
export function TakeoverSheet({ question, pending, onConfirm, onCancel, message }: { question: MusicQuestion; pending: boolean; onConfirm: () => void; onCancel: () => void; message?: string }) {
  const adding = question.action === 'add';
  const owners = [...new Set(question.people.map(person => `de ${person.name}`))].join(' y ');
  return <Sheet label={adding ? '¿Agregar música?' : '¿Reemplazar música?'} onClose={onCancel}>
    {question.people.map((person, index) => <p className="text-[18px] leading-[1.5] text-ink" key={index}>{person.tv ? <><b>{person.room}</b> está en <b>Audio de TV</b>.</> : <><b>{person.name}</b> está reproduciendo <i>{person.title || 'música'}</i> en <b>{person.room}</b>.</>}</p>)}
    {adding ? <h2 className={SHEET_TITLE}>¿Agregar <i>{question.requested || 'tu música'}</i> a la música {owners} en {question.rooms.join(' y ')}?</h2> : <h2 className={SHEET_TITLE}>¿Reproducir <i>{question.requested || 'tu música'}</i> ahí en su lugar?</h2>}{question.grouped_message ? <p className={`border border-dashed border-line-soft p-3 ${SHEET_COPY}`}>♧ {question.grouped_message}</p> : null}
    {message ? <p className={SHEET_COPY} role="status">{message}</p> : null}
    <button className={`${SHEET_CTA} border-accent bg-accent text-surface`} disabled={pending} onClick={onConfirm}>{pending ? 'Comprobando altavoz…' : adding ? 'Agregar esta música' : 'Reproducir la mía'}</button>
    <button className={`${SHEET_CTA} border-line-soft bg-surface text-ink`} disabled={pending} onClick={onCancel}>Cancelar</button>
  </Sheet>;
}
function Volume({ room, send, variant = 'normal' }: { room: MusicRoom; send: (value: number) => Promise<unknown>; variant?: 'normal' | 'compact' | 'now' }) {
  const [value, setValue] = useState(room.volume); const changing = useRef(false); const latest = useRef(send); latest.current = send;
  const settler = useRef<ReturnType<typeof createVolumeSettler> | null>(null);
  useEffect(() => { const s = createVolumeSettler(async next => { try { return await latest.current(next); } finally { changing.current = false; } }); settler.current = s; return () => { s.dispose(); settler.current = null; }; }, [room.id]);
  useEffect(() => { if (!changing.current) setValue(room.volume); }, [room.volume]);
  const compact = variant === 'compact';
  const label = { normal: 'mt-2.5 gap-2 text-[12px]', compact: 'm-0 w-20 min-w-0 flex-[0_0_80px] gap-[3px] text-[10px] max-[1100px]:text-[12px]', now: 'm-0 min-w-0 flex-1 gap-2 text-[12px] text-on-bg-2' }[variant];
  const slider = { normal: 'min-w-0 flex-1 accent-gold-ink', compact: 'm-0 w-full min-w-0 flex-1 accent-gold-ink', now: 'min-w-0 flex-1 accent-on-accent' }[variant];
  return <label className={`flex min-h-11 items-center ${label}`} data-music={`volume-${variant}`}>{compact ? null : 'Volumen'} <input className={`min-h-11 touch-pan-y ${slider}`} aria-label={`Volumen de ${room.name}`} type="range" min="0" max="1" step=".01" value={value} disabled={room.state === 'Offline'} onChange={e => { const next = Number(e.currentTarget.value); changing.current = true; setValue(next); settler.current?.change(next); }} /><output className={`text-right ${compact ? 'min-w-4' : 'min-w-6'}`}>{Math.round(value * 100)}</output></label>;
}
function Seek({ room, pending, send }: { room: MusicRoom | null; pending: boolean; send: (value: number) => void }) {
  const [value, setValue] = useState(room?.position ?? 0); const dragging = useRef(false);
  useEffect(() => { if (!dragging.current) setValue(room?.position ?? 0); }, [room?.position, room?.id]);
  const settle = (value: string) => { dragging.current = false; send(Number(value)); };
  return <label className="mt-5 block text-[12px] text-on-bg-2">Posición de la canción<input className="block min-h-11 w-full accent-on-accent" aria-label="Posición de la canción" type="range" min="0" max={room?.duration || 1} step="1" value={Math.min(value, room?.duration || 1)} disabled={pending || !room?.playable || !room.duration} onChange={e => { const next = Number(e.currentTarget.value); dragging.current = true; setValue(next); }} onPointerUp={e => settle(e.currentTarget.value)} onKeyUp={e => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) settle(e.currentTarget.value); }} onPointerCancel={() => { dragging.current = false; setValue(room?.position ?? 0); }} /></label>;
}
export function ItemList({ items, favorites, pending, open, heart, play }: { items: MusicItem[]; favorites: MusicItem[]; pending: boolean; open: (item: MusicItem) => void; heart: (item: MusicItem, saved: boolean) => void; play: (item: MusicItem, enqueue?: MusicPlay['enqueue']) => void }) {
  const [menu, setMenu] = useState<string | null>(null);
  return <div className={`mb-3 empty:hidden ${PANEL}`}>{items.map(item => {
    const saved = favorites.some(f => f.id === item.id);
    return <div className="relative flex min-h-[60px] items-center gap-0 py-1 pr-1 pl-2.5 not-first:border-t not-first:border-t-line-soft" key={item.id}>
      <button className={`${BOX} ${INHERIT} ${DIM} ${RING} flex min-w-0! flex-1 items-center gap-2.5 border-0 bg-transparent p-0 text-left text-ink [font-size:inherit]`} onClick={() => open(item)} disabled={pending}><Art src={item.art} title={item.title} /><span className="block min-w-0 flex-1"><b className="block truncate text-[15px] font-normal">{item.title}</b><small className="mt-[3px] block truncate text-[12px] text-ink-2">{labels[item.type]}{item.subtitle ? ` · ${item.subtitle}` : ''}</small></span></button>
      <button className={`${ICON} text-inherit aria-pressed:text-accent`} aria-label={saved ? `Quitar de favoritos ${item.title}` : `Guardar ${item.title}`} aria-pressed={saved} disabled={pending} onClick={() => heart(item, !saved)}>{saved ? '♥' : '♡'}</button>
      <button className={`${ICON} text-inherit`} aria-label={`Más para ${item.title}`} aria-expanded={menu === item.id} onClick={() => setMenu(menu === item.id ? null : item.id)}>•••</button>
      {menu === item.id ? <div className={`absolute top-[55px] right-1.5 z-7 min-w-[190px] ${PANEL}`}>{[['Reproducir ahora', 'replace'], ['Reproducir después', 'next'], ['Agregar a lo siguiente', 'add']].map(([label, enqueue]) => <button className={`${BOX} ${INHERIT} ${DIM} ${RING} block w-full border-0 border-b border-b-line-soft bg-surface px-4 py-2.5 text-left text-ink [font-size:inherit]`} disabled={pending} key={enqueue} onClick={() => { setMenu(null); play(item, enqueue as MusicPlay['enqueue']); }}>{label}</button>)}</div> : null}
    </div>;
  })}</div>;
}
type Run = (confirmation?: string) => Promise<MusicResult>;
const ROOM_SONG = 'mx-0 mt-[3px] mb-0 min-w-0 flex-1 truncate text-[10px] leading-[1.5] text-ink-2 max-[1100px]:text-[12px]';
export function MusicRoomNow({ room, compact = false }: { room: MusicRoom; compact?: boolean }) {
  return <p className={ROOM_SONG}>{compact ? <>{room.title || 'Nada sonando todavía'}{room.artist ? ` · ${room.artist}` : ''}</> : <><b className="block max-w-full truncate text-[13px] font-normal">{room.title || 'Nada sonando todavía'}</b>{room.artist ? <span className="block max-w-full truncate text-[12px] font-normal text-ink-2">{room.artist}</span> : null}</>}</p>;
}
const NEXT_COPY = 'text-[12px] leading-[1.5] text-ink-2';
export function MusicUpNext({ queue, state }: { queue: MusicQueue | null; state: 'loading' | 'ready' | 'unavailable' }) {
  const remaining = queue ? Math.max(0, queue.items - (queue.current_item ? queue.current_index + 1 : 0)) : 0;
  return <section className={`my-3 px-3 py-0 ${PANEL}`} data-music="up-next"><h2 className="mx-0 my-3 [font:400_11px_var(--display)] uppercase tracking-[.16em] text-ink-2">Lo siguiente</h2>{state === 'loading' ? <p className={NEXT_COPY} role="status">Revisando lo siguiente…</p> : state === 'unavailable' || !queue ? <p className={NEXT_COPY} role="status">Lo siguiente no está disponible. Revisa la conexión de la casa.</p> : queue.source === 'spotify' ? <p className={NEXT_COPY}>La cola vive en la app de Spotify. Abre Spotify para ver qué sigue.</p> : remaining ? <>{queue.next_item ? <div className="flex items-center gap-3 border-b border-b-line-soft px-0 py-2"><Art src={queue.next_item.item?.art} title={queue.next_item.name} /><div className="block min-w-0 flex-1"><b className="block min-w-0 truncate text-[15px] font-normal wrap-anywhere">{queue.next_item.media_item?.name || queue.next_item.name}</b><small className="mt-[3px] block truncate text-[12px] text-ink-2">{queue.next_item.item?.subtitle}</small></div></div> : <p className={NEXT_COPY}>{remaining} {remaining === 1 ? 'canción' : 'canciones'} en la cola.</p>}{queue.next_item && remaining > 1 ? <p className={NEXT_COPY}>{remaining - 1} más</p> : null}</> : <p className={NEXT_COPY}>No hay canciones a continuación.</p>}</section>;
}

export function MusicRoomsSheet({ name, rooms, room, pending, message, onClose, choose, group, volume }: { name: string; rooms: MusicRoom[]; room: MusicRoom | null; pending: boolean; message?: string; onClose: () => void; choose: (room: string) => void; group: (body: MusicGroup) => void; volume: (room: string, value: number) => Promise<unknown> }) {
  const [selecting, setSelecting] = useState(false); const [selected, setSelected] = useState<string[]>(room?.members.filter(id => rooms.some(r => r.id === id && r.playable)) ?? []);
  const groups = new Map<string, MusicRoom[]>();
  for (const r of rooms) { const key = [...r.members].sort().join('|'); groups.set(key, [...(groups.get(key) ?? []), r]); }
  const actionTone = (r: MusicRoom) => r.state === 'TV audio' ? 'border-dashed border-gold-ink text-gold-ink aria-pressed:bg-accent'
    : r.state === 'Offline' ? 'border-dotted border-ink-2 text-ink-2 aria-pressed:bg-accent'
    : `${ACTION_ACCENT} aria-pressed:bg-accent aria-pressed:text-surface`;
  const row = (r: MusicRoom, grouped: boolean) => <div className={`mt-1.5 grid min-h-16 items-center gap-1.5 rounded-sm border border-line-soft p-1.5 text-ink ${r.state === 'Offline' ? 'border-dashed bg-surface-2' : 'bg-surface'} ${grouped && !selecting && r.state !== 'Offline' ? 'grid-cols-[36px_minmax(0,1fr)]' : 'grid-cols-[36px_minmax(0,1fr)_auto]'}`} key={r.id} data-music="room">
    <Art className="size-9" src={r.art} title={r.title || r.name} /><div className="min-w-0"><div className="flex min-w-0 items-center gap-1.5" role="heading" aria-level={3}><b className="min-w-0 flex-1 truncate [font:14px_var(--display)]" title={r.name}>{r.name}</b><MusicBadge className="shrink-0 min-[1100px]:px-1 min-[1100px]:py-[3px] min-[1100px]:text-[8px] min-[1100px]:tracking-[.03em]" state={r.state} symbol={r.symbol} /></div><div className="flex min-w-0 items-center gap-1.5">{r.reason ? <p className={ROOM_SONG} title={r.reason}>{r.reason}</p> : <MusicRoomNow room={r} compact />}{r.state !== 'Offline' ? <Volume variant="compact" room={r} send={value => volume(r.id, value)} /> : null}</div></div>
    {selecting ? <label className="flex min-h-11 items-center gap-[3px] text-[10px] max-[1100px]:text-[12px]"><input className="h-11 w-6 accent-accent-2" aria-label={`Agrupar ${r.name}`} type="checkbox" disabled={pending || !r.playable} checked={selected.includes(r.id)} onChange={e => { const checked = e.currentTarget.checked; setSelected(current => checked ? [...current.filter(id => id !== r.id), r.id] : current.filter(id => id !== r.id)); }} /><span>Agrupar</span></label> : !grouped ? <button className={`${ACTION} ${ACTION_FONT} ${actionTone(r)} max-w-[82px] px-2 py-[5px] max-[1100px]:max-w-24`} disabled={pending || !r.playable} aria-pressed={r.id === room?.id} onClick={() => choose(r.id)}>{!r.playable ? 'No se alcanza' : r.id === room?.id ? '✓ Aquí' : r.state === 'TV audio' ? 'Reemplazar sonido de TV' : 'Enviar'}</button> : null}
  </div>;
  return <Sheet label="Reproducir en…" onClose={onClose}><div className="flex items-center justify-between"><div><h2 className={SHEET_TITLE}>Reproducir en…</h2><p className="mx-0 mt-0 mb-3 text-[11px] leading-[1.5] text-ink-2 max-[1100px]:text-[12px]">Adónde va la música de {name} · 8 altavoces</p></div><button className={`${ACTION} ${ACTION_ACCENT} max-w-none self-center px-3 py-0 [font:11px_var(--display)]`} onClick={onClose}>Listo</button></div>
    {message ? <p className={SHEET_COPY} role="status">{message}</p> : null}
    <div className="mb-2 flex items-center gap-2.5 rounded-sm border border-line-soft p-1.5"><span className="grid size-9 place-items-center rounded-[50%] border border-gold-ink text-gold-ink">♧</span><div className="min-w-0 flex-1"><b className="block [font:15px_var(--display)]">En todas partes</b><small className="mt-[3px] block text-[10px] text-ink-2 max-[1100px]:text-[12px]">Todas las habitaciones accesibles · pregunta antes de cambiar la música</small></div><button className={SMALL_ACTION} disabled={pending || rooms.filter(r => r.playable).length < 2} onClick={() => { const all = rooms.filter(r => r.playable).map(r => r.id); group({ room: room?.playable && all.includes(room.id) ? room.id : all[0]!, rooms: all }); }}>Agrupar</button></div>
    {[...groups.entries()].map(([key, members]) => members.length > 1 ? <section className="mt-2 rounded-(--radius) bg-surface-2 p-1.5 text-ink [border:3px_double_var(--gold-ink)]" key={key}><header className="flex items-center justify-between gap-2"><b className="[font:11px_var(--display)] tracking-[.07em] text-gold-ink max-[1100px]:text-[12px]">♧ Juntos · {members.length} habitaciones</b><button className={SMALL_ACTION} disabled={pending || members.some(r => !r.playable)} onClick={() => group({ room: members[0]!.id, ungroup: true })}>Desagrupar</button></header>{members.map(r => row(r, true))}<footer className="flex items-center justify-between gap-2 pt-1.5"><span className="min-w-0 truncate text-[12px] text-ink-2">{members[0]!.title || 'Nada sonando todavía'}</span>{!selecting ? <button className={`${SMALL_ACTION} max-[1100px]:max-w-24`} disabled={pending || members.some(r => !r.playable)} onClick={() => choose(members[0]!.id)}>Enviar</button> : null}</footer></section> : row(members[0]!, false))}
    <div className="mt-3 flex gap-2"><button className={`${ACTION} ${ACTION_FONT} ${ACTION_ACCENT} max-w-none px-2 py-[5px]`} aria-pressed={selecting} disabled={pending} onClick={() => setSelecting(!selecting)}>{selecting ? 'Cancelar agrupación' : 'Agrupar habitaciones'}</button>{selecting ? <button className={`${ACTION} ${ACTION_FONT} ${ACTION_ACCENT} max-w-none px-2 py-[5px]`} disabled={pending || selected.length < 2} onClick={() => group({ room: room && selected.includes(room.id) ? room.id : selected[0]!, rooms: selected })}>Agrupar habitaciones seleccionadas</button> : null}</div>
  </Sheet>;
}

const TOGGLE = `${BOX} ${DIM} ${RING} group/t flex-1 rounded-sm border-[1.5px] border-dashed border-on-bg-3 bg-transparent px-2.5 py-0 [font:11px_var(--display)] uppercase tracking-[.06em] text-on-bg-2 aria-pressed:border-solid aria-pressed:border-line aria-pressed:bg-surface aria-pressed:text-ink`;
const TOGGLE_STATE = 'ml-[5px] rounded-[2px] border border-on-bg-3 px-[5px] py-px text-[10px] max-[1100px]:text-[11px] group-aria-pressed/t:border-accent-2 group-aria-pressed/t:bg-accent-2 group-aria-pressed/t:text-surface';
export function MusicNowPlaying({ room, queue, queueState, favorites, pending, rooms, control, heart }: { room: MusicRoom | null; queue: MusicQueue | null; queueState: 'loading' | 'ready' | 'unavailable'; favorites: MusicItem[]; pending: boolean; rooms: () => void; control: (action: string, value?: unknown) => Promise<unknown>; heart: (item: MusicItem, saved: boolean) => void }) {
  const queued = queue?.current_item?.item;
  const current = queued && queued.title === room?.title ? queued : room?.item;
  const saved = !!current && favorites.some(item => item.id === current.id);
  return <>
    <div className="mx-auto mt-2 mb-5 w-[min(100%,224px)]"><Art className="w-full" src={room?.art} title={room?.title || 'Música'} large /></div>
    <div className="relative text-left"><h2 className="mx-0 mt-[18px] mb-1 [font:400_26px_var(--display)] tracking-normal text-on-bg wrap-anywhere">{room?.title || 'Nada sonando todavía'}</h2><p className={`mx-0 my-1 text-on-bg-2 ${COPY}`}>{room?.artist}</p><div className="flex items-center justify-between gap-2.5">{room ? <MusicBadge state={room.state} symbol={room.symbol} /> : null}<button className={`${BOX} ${DIM} ${RING} rounded-[99px] border border-line bg-surface px-3 py-0 text-ink [font:11px_var(--display)] max-[1100px]:text-[12px]`} aria-label={current ? `${saved ? 'Quitar de favoritos' : 'Guardar'} ${current.title}` : 'La canción actual no se puede guardar'} aria-pressed={saved} disabled={pending || !current} onClick={() => { if (current) heart(current, !saved); }}>{saved ? '♥ Guardada' : '♡ Guardar'}</button></div></div>
    <Seek room={room} pending={pending} send={value => { void control('seek', value); }} /><div className="flex justify-between text-[12px] text-on-bg-2"><span>{clock(room?.position || 0)}</span><span>{clock(room?.duration || 0)}</span></div>
    <div className="mx-0 my-3 flex items-center justify-center gap-[34px]"><button className={SKIP} aria-label="Canción anterior" disabled={pending || !room?.playable} onClick={() => control('back')}>{PREVIOUS}</button><button className={PLAY_LARGE} aria-label={room?.state === 'Playing' ? 'Pausar' : 'Reproducir'} disabled={pending || !room?.playable || room.state === 'TV audio'} onClick={() => control(room?.state === 'Playing' ? 'pause' : 'play')}><PlayIcon pending={pending} playing={room?.state === 'Playing'} /></button><button className={SKIP} aria-label="Siguiente canción" disabled={pending || !room?.playable} onClick={() => control('next')}>{NEXT}</button></div>
    <div className="mt-2.5 flex gap-2" data-music="toggles"><button className={TOGGLE} disabled={pending || !room?.playable} onClick={() => control('shuffle', !room?.shuffle)} aria-pressed={!!room?.shuffle}>⤨ Aleatorio <b className={TOGGLE_STATE}>{room?.shuffle ? 'SÍ' : 'NO'}</b></button><button className={TOGGLE} disabled={pending || !room?.playable} aria-pressed={!!room && room.repeat !== 'off'} onClick={() => control('repeat', room?.repeat === 'off' ? 'all' : room?.repeat === 'all' ? 'one' : 'off')}>↻ Repetir <b className={TOGGLE_STATE}>{room?.repeat === 'one' ? 'UNA' : room?.repeat === 'all' ? 'SÍ' : 'NO'}</b></button></div>
    <div className="mt-2.5 mb-[18px] flex items-center gap-3" data-music="now-volume">{room ? <Volume variant="now" room={room} send={value => control('volume', value)} /> : null}<RoomChip room={room} onClick={rooms} /></div>
    <MusicUpNext queue={queue} state={queueState} />
  </>;
}
export function Music({ me, go }: { me: Person; go: (path: string) => void }) {
  const [rooms, setRooms] = useState<MusicRooms>({ rooms: [], target: null });
  const [browse, setBrowse] = useState<MusicBrowse>({ favorites: [], recents: [], playlists: [] });
  const [query, setQuery] = useState(''); const [sections, setSections] = useState<MusicSections | null>(null);
  const [filter, setFilter] = useState<keyof MusicSections | 'all'>('all');
  // An album or artist reopened by a Back from another door: its level holds the item's id (fix7), found again in the
  // browse lists the store holds; one they do not hold is not reopened.
  const [reopenedCollection] = useState(() => {
    const id = initialOpened<MusicCollectionLevel>('music:collection');
    const lists = id === null ? undefined : kept(() => api.musicBrowse());
    return { id, item: lists ? [...lists.favorites, ...lists.recents, ...lists.playlists].find(item => item.id === id) ?? null : null };
  });
  const [pane, setPane] = useState<'browse' | 'now' | 'collection'>(() =>
    reopenedCollection.item !== null ? 'collection' : initialOpened<'now'>('music:now') !== null ? 'now' : 'browse');
  const [sheet, setSheet] = useState(false);
  const [collection, setCollection] = useState<MusicItem | null>(reopenedCollection.item); const [tracks, setTracks] = useState<MusicItem[]>([]); const [collectionNote, setCollectionNote] = useState(() => reopenedCollection.item ? 'Cargando canciones…' : '');
  // Opened things (CONTRACT §8.1 O17, O18): Back closes Now Playing or an album or artist to browse, as ‹ does. The
  // album or artist's level is its id; Forward finds it again in what the screen shows, or does not reopen it.
  useOpened<'now'>('music:now', pane === 'now' ? 'now' : null, (next) => setPane(next === null ? 'browse' : 'now'));
  useOpened<MusicCollectionLevel>('music:collection', pane === 'collection' ? collection?.id ?? null : null, (next) => {
    if (next === null) { setPane('browse'); return; }
    if (collection?.id === next) { setPane('collection'); return true; }   // its songs are still the ones showing
    const item = [...browse.favorites, ...browse.recents, ...browse.playlists, ...(sections ? Object.values(sections).flat() : []), ...tracks]
      .find(candidate => candidate.id === next && (candidate.type === 'album' || candidate.type === 'artist'));
    if (!item) return false;
    open(item);
    return true;
  });
  useEffect(() => { if (reopenedCollection.id !== null && reopenedCollection.item === null) forgetOpened('music:collection'); }, []);
  const [queue, setQueue] = useState<MusicQueue | null>(null); const [pending, setPending] = useState(false); const sending = useRef(false);
  const [queueState, setQueueState] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const volumeSender = useRef<ReturnType<typeof createVolumeSender> | null>(null);
  const commandTime = useRef(0);
  const [message, setMessage] = useState(''); const [searching, setSearching] = useState(false);
  const [takeover, setTakeover] = useState<{ question: MusicQuestion; run: Run; confirmation: string } | null>(null);
  const mounted = useRef(true);
  const room = rooms.rooms.find(r => r.id === rooms.target) ?? null;
  useEffect(() => {
    mounted.current = true; const controller = new AbortController(); let reading = false;
    const poll = async () => { if (reading) return; reading = true; try { const view = await api.musicRooms(controller.signal); if (!controller.signal.aborted) setRooms(view); } catch (e) { if (!controller.signal.aborted) { setMessage(musicFailure('rooms', e)); setRooms(current => ({ ...current, rooms: current.rooms.map(r => ({ ...r, state: 'Offline', symbol: '⊘', playable: false, reason: 'Conexión con la casa desconocida.' })) })); } } finally { reading = false; } };
    void poll(); api.musicBrowse(controller.signal).then(result => { if (!controller.signal.aborted) setBrowse(result); }).catch(e => { if (!controller.signal.aborted) setMessage(musicFailure('browse', e)); });
    const timer = setInterval(poll, 2000);
    return () => { mounted.current = false; controller.abort(); clearInterval(timer); };
  }, [me.id]);
  useEffect(() => {
    if (!room?.playable || pane !== 'now') { setQueue(null); setQueueState('unavailable'); return; }
    setQueue(null); setQueueState('loading');
    const controller = new AbortController(); let reading = false;
    const poll = async () => { if (reading) return; reading = true; try { const result = await api.musicQueue(room.id, controller.signal); if (!controller.signal.aborted) { setQueue(result.queue); setQueueState(result.queue ? 'ready' : 'unavailable'); } } catch (e) { if (!controller.signal.aborted) { setQueue(null); setQueueState('unavailable'); setMessage(musicFailure('queue', e)); } } finally { reading = false; } };
    void poll(); const timer = setInterval(poll, 2000); return () => { controller.abort(); clearInterval(timer); };
  }, [room?.id, room?.playable, pane]);
  useEffect(() => {
    if (!query.trim()) { setSections(null); setSearching(false); return; }
    setSearching(true); setSections(null);
    return scheduleMusicSearch(query, (value, signal) => {
      api.musicSearch(value, signal).then(result => { if (!signal.aborted) { setSections(result.sections); if (result.message) setMessage(result.message); } })
        .catch(error => { if (!signal.aborted) setMessage(musicFailure('search', error)); })
        .finally(() => { if (!signal.aborted) setSearching(false); });
    });
  }, [query]);
  const execute = async (run: Run, confirmation?: string) => {
    if (sending.current) return;
    sending.current = true; commandTime.current = Date.now(); setPending(true); setMessage('Comprobando altavoz…');
    try {
      const result = await run(confirmation); if (!mounted.current) return;
      if ('ok' in result) { setMessage(result.message); return; }
      if (result.outcome === 'takeover') { setTakeover({ question: result.question, confirmation: result.confirmation, run }); setMessage(''); return; }
      setTakeover(null); setMessage(result.outcome === 'confirmed' ? 'Confirmado por el altavoz.' : result.message || 'Resultado del altavoz desconocido.');
      const [view, next] = await Promise.all([api.musicRooms(), api.musicBrowse()]); if (mounted.current) { setRooms(view); setBrowse(next); }
    } catch (error) { if (mounted.current) setMessage(musicFailure('command', error)); }
    finally { sending.current = false; if (mounted.current) setPending(false); }
  };
  if (!volumeSender.current) volumeSender.current = createVolumeSender(
    () => ({ active: mounted.current, pending: sending.current, commandAt: commandTime.current }),
    (target, value) => execute(() => api.musicControl({ room: target, action: 'volume', value })),
  );
  const play = (item: MusicItem, enqueue: MusicPlay['enqueue'] = 'replace', shuffle = false) => {
    if (!room?.playable) { setMessage(room?.reason || 'Elige una habitación primero.'); setSheet(true); return; }
    void execute(confirmation => api.musicPlay({ room: room.id, item, enqueue, shuffle, confirmation }));
  };
  const control = async (action: string, value?: unknown, target = room?.id) => {
    if (!target) return;
    if (action === 'volume') return volumeSender.current!(target, Number(value));
    await execute(() => api.musicControl({ room: target, action, value }));
  };
  const heart = async (item: MusicItem, saved: boolean) => {
    if (sending.current) return; sending.current = true; setPending(true);
    try { const result = await api.musicHeart(item, saved); if (mounted.current) setBrowse(current => ({ ...current, favorites: result.favorites })); }
    catch (error) { if (mounted.current) setMessage(musicFailure('heart', error)); }
    finally { sending.current = false; if (mounted.current) setPending(false); }
  };
  const open = (item: MusicItem) => {
    if (item.type !== 'album' && item.type !== 'artist') { play(item); return; }
    setCollection(item); setTracks([]); setPane('collection'); setCollectionNote('Cargando canciones…');
  };
  useEffect(() => {
    if (!collection) return; const controller = new AbortController();
    api.musicCollection(collection, controller.signal).then(result => { if (!controller.signal.aborted) { setTracks(result.tracks); setCollectionNote(result.message); } }).catch(e => { if (!controller.signal.aborted) setCollectionNote(musicFailure('collection', e)); });
    return () => controller.abort();
  }, [collection]);
  const items = (list: MusicItem[]) => <ItemList items={list} favorites={browse.favorites} pending={pending} open={open} heart={heart} play={play} />;
  const tiles = (list: MusicItem[]) => <div className="flex max-w-full gap-3 overflow-auto px-0 pt-0 pb-2.5 [scroll-snap-type:x_proximity]">{list.map(item => <button className={`${BOX} ${INHERIT} ${DIM} ${RING} mu-tile w-[124px] flex-[0_0_124px] snap-start border-0 bg-transparent p-0 text-left text-on-bg [font-size:inherit]`} key={item.id} disabled={pending} onClick={() => open(item)}><Art className="size-[124px] border border-line shadow-card" src={item.art} title={item.title} /><b className="mt-[7px] block truncate text-[14px] font-normal">{item.title}</b><small className="mt-[3px] block truncate text-[12px] font-normal text-on-bg-2">{labels[item.type]}{item.subtitle ? ` · ${item.subtitle}` : ''}</small></button>)}</div>;
  const group = (body: MusicGroup) => void execute(confirmation => api.musicGroup({ ...body, confirmation }));
  const heading = pane === 'now' ? 'Reproduciendo ahora' : pane === 'collection' ? labels[collection?.type ?? 'album'] : query ? 'Buscar' : 'Música';
  // The desk masthead sits beside the page root, not inside it: Music's own
  // paragraph type would otherwise restyle the shared masthead's lines.
  return <><DeskMasthead heading={heading} title="Música" sub={heading === 'Música' ? 'Tu música, por toda la casa' : heading} /><main className="mx-auto min-h-[100dvh] max-w-[760px] overflow-x-clip px-3 pt-0 pb-[180px] font-body text-on-bg max-[1100px]:pb-[calc(214px+env(safe-area-inset-bottom))] min-[1100px]:min-h-0 min-[1100px]:px-4 min-[1100px]:pb-[104px]">
    <header className="flex items-center gap-2.5 p-0"><button className={`${BOX} ${DIM} ${RING} w-11 flex-[0_0_44px] p-0 max-[1100px]:inline-grid max-[1100px]:place-items-center max-[1100px]:rounded-sm max-[1100px]:border max-[1100px]:border-solid max-[1100px]:border-on-bg-3 max-[1100px]:bg-transparent max-[1100px]:text-on-bg-2 max-[1100px]:[font:22px/1_var(--display)] min-[1100px]:border-0 min-[1100px]:bg-transparent min-[1100px]:text-inherit min-[1100px]:[font:inherit]`} aria-label={pane === 'browse' ? 'Volver al inicio' : 'Volver a explorar'} onClick={() => pane === 'browse' ? back('/', go) : setPane('browse')}>‹</button></header>
    <p className={`mx-0 my-2 min-h-6 text-on-bg-2 ${COPY}`} role="status" aria-live="polite">{message || browse.message || ''}</p>
    {pane === 'browse' ? <>
      <label className={`flex min-h-[46px] items-center gap-2 py-0 pr-2 pl-3 ${PANEL}`}>⌕ <input className="h-11 min-w-0 flex-1 border-0 bg-surface text-[16px] text-ink [font-family:inherit] [font-weight:inherit] [line-height:inherit] placeholder:text-ink-2" aria-label="Buscar canciones, artistas, álbumes, listas" placeholder="Canciones, artistas, álbumes, listas" maxLength={120} value={query} onChange={e => { const value = e.currentTarget.value; setQuery(value); }} /><button className={`${BOX} ${INHERIT} ${DIM} ${RING} border-0 bg-surface text-[12px] text-ink-2`} onClick={() => setQuery('')}>Limpiar</button></label>
      {query ? <><div className="mx-0 my-3 flex flex-wrap gap-1.5">{(['all', 'songs', 'artists', 'albums', 'playlists'] as const).map(key => <button className={`${BOX} ${INHERIT} ${DIM} ${RING} rounded-[99px] border border-on-bg-2 bg-bg p-2 text-[13px] text-on-bg aria-pressed:border-2 aria-pressed:border-line aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:underline aria-pressed:underline-offset-4`} key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{key === 'all' ? 'Todo' : sectionLabels[key]}</button>)}</div>{searching ? <p className={COPY} role="status">Buscando en Spotify…</p> : sections ? Object.entries(sections).filter(([key]) => filter === 'all' || key === filter).map(([key, list]) => <section key={key}><h2 className={HEADING}>{sectionLabels[key as keyof typeof sectionLabels] ?? key}</h2>{list.length ? items(list) : <p className={COPY}>No hay {sectionLabels[key as keyof typeof sectionLabels]?.toLowerCase() ?? key}.</p>}</section>) : null}</>
        : <><section><h2 className={HEADING}>Mis favoritos ♡</h2>{browse.favorites.length ? tiles(browse.favorites) : <p className={COPY}>Marca un corazón en algo para guardarlo aquí.</p>}</section><section><h2 className={HEADING}>Reproducido recientemente</h2>{browse.recents.length ? tiles(browse.recents) : <p className={COPY}>Tus últimas reproducciones aparecerán aquí.</p>}</section><section><h2 className={HEADING}>Listas de la familia</h2>{browse.playlists.length ? items(browse.playlists) : <p className={COPY}>Aún no hay listas de Spotify guardadas para mostrar.</p>}</section></>}
    </> : pane === 'collection' && collection ? <>
      <div className="mx-0 my-4 flex items-end gap-4"><Art className="w-[45%] basis-[45%]" src={collection.art} title={collection.title} large /><div className="min-w-0"><small>{labels[collection.type]}</small><h2 className="mx-0 my-2 [font:400_28px_var(--display)] tracking-normal text-on-bg wrap-anywhere">{collection.title}</h2><p className={`text-on-bg-2 ${COPY}`}>{collection.subtitle}</p></div></div>
      <div className="mx-0 my-3.5 flex flex-wrap gap-2"><button className={`${ALBUM_ACTION} border-accent bg-accent text-surface`} disabled={pending} onClick={() => play(collection)}>{PLAY} Reproducir</button><button className={`${ALBUM_ACTION} border-line bg-surface text-ink`} disabled={pending} onClick={() => play(collection, 'replace', true)}>⤨ Aleatorio</button><button className={`${ALBUM_ACTION} border-line bg-surface text-ink`} aria-pressed={browse.favorites.some(f => f.id === collection.id)} disabled={pending} onClick={() => heart(collection, !browse.favorites.some(f => f.id === collection.id))}>♡ {browse.favorites.some(f => f.id === collection.id) ? 'Guardada' : 'Guardar'}</button></div>
      <p className={COPY}>{collectionNote}</p>{items(tracks)}
    </> : <>
      <MusicNowPlaying room={room} queue={queue} queueState={queueState} favorites={browse.favorites} pending={pending} rooms={() => setSheet(true)} control={control} heart={heart} />
    </>}
    <MusicMiniPlayer room={room} pending={pending} onOpen={() => setPane('now')} onRooms={() => setSheet(true)} onControl={() => control(room?.state === 'Playing' ? 'pause' : 'play')} />
    {sheet && !takeover ? <MusicRoomsSheet name={me.name} rooms={rooms.rooms} room={room} pending={pending} message={message} onClose={() => setSheet(false)} choose={async id => { if (sending.current) return; sending.current = true; setPending(true); try { await api.musicTarget(id); const next = await api.musicRooms(); if (mounted.current) { setRooms(next); setSheet(false); } } catch (error) { if (mounted.current) setMessage(musicFailure('target', error)); } finally { sending.current = false; if (mounted.current) setPending(false); } }} group={group} volume={(target, value) => control('volume', value, target)} /> : null}
    {takeover ? <TakeoverSheet question={takeover.question} pending={pending} message={message} onConfirm={() => execute(takeover.run, takeover.confirmation)} onCancel={() => { if (!pending) { setTakeover(null); setMessage('Cancelado. Tus habitaciones quedaron como estaban.'); } }} /> : null}
  </main></>;
}

/** `measure`: Today records the card's height (smooth pass CONTRACT.md §3.3) for the empty card it shows while the
 *  speakers' state is withheld from a kept /api/home. */
export function MusicHomeCard({ initial, go, measure }: { initial: { room: MusicRoom | null }; go: (path: string) => void; measure?: (el: HTMLElement | null) => void }) {
  const [room, setRoom] = useState(initial.room); const [pending, setPending] = useState(false); const sending = useRef(false); const [message, setMessage] = useState('');
  useEffect(() => { const controller = new AbortController(); let reading = false; const poll = async () => { if (reading) return; reading = true; try { const view = await api.musicRooms(controller.signal); if (!controller.signal.aborted) { setRoom(view.rooms.find(r => r.id === view.target) ?? null); setMessage(''); } } catch (error) { if (!controller.signal.aborted) { setMessage(musicFailure('rooms', error)); setRoom(current => current ? { ...current, state: 'Offline', symbol: '⊘', playable: false, reason: 'Conexión con la casa desconocida.' } : null); } } finally { reading = false; } }; void poll(); const timer = setInterval(poll, 2000); return () => { clearInterval(timer); controller.abort(); }; }, []);
  const control = async () => { if (sending.current || !room?.playable) return; sending.current = true; setPending(true); try { const result = await api.musicControl({ room: room.id, action: room.state === 'Playing' ? 'pause' : 'play' }); setMessage('outcome' in result && result.outcome === 'confirmed' ? 'Confirmado por el altavoz.' : 'Resultado del altavoz desconocido.'); } catch (error) { setMessage(musicFailure('command', error)); } finally { sending.current = false; setPending(false); } };
  return <section className={MUSIC_HOME_CARD} ref={measure}><header className="flex items-center justify-between gap-2"><h2 className="mx-0 mt-0 mb-3 [font:400_11px_var(--display)] uppercase tracking-(--track) text-ink-2">♫ Música</h2>{room ? <MusicBadge state={room.state} symbol={room.symbol} /> : null}</header><div className="flex items-center gap-3"><Art className="size-16" src={room?.art} title={room?.title || 'Música'} /><div className="block min-w-0 flex-1"><h3 className="m-0 [font:400_22px_var(--display)] text-ink max-[1100px]:text-balance">{room?.title || 'Tu música está lista'}</h3><p className={MUSIC_HOME_COPY}>{room?.artist}</p><p className={`truncate ${MUSIC_HOME_COPY}`} title={room?.group_names.join(', ')}>♧ {room ? `${room.name}${room.members.length > 1 ? ` + ${room.members.length - 1}` : ''}` : 'Elegir habitación'}</p></div><button className={PLAY_SMALL} aria-label={room?.state === 'Playing' ? 'Pausar' : 'Reproducir'} disabled={pending || !room?.playable || room.state === 'TV audio'} onClick={control}><PlayIcon pending={pending} playing={room?.state === 'Playing'} /></button></div><footer className="mt-2.5 flex items-center justify-between gap-2 text-[12px] text-ink-2"><span>{message || (room ? `${stateWord(room.state)} en ${clock(room.position)}` : '')}</span><button className={`${BOX} ${INHERIT} ${DIM} ${RING} border-0 bg-transparent p-0 text-accent [font-size:inherit]`} onClick={() => go('/music')}>Abrir Música ›</button></footer></section>;
}

export function MusicKeeperArea() {
  const [data, setData] = useState<Awaited<ReturnType<typeof api.musicKeeper>> | null>(() => kept(() => api.musicKeeper()) ?? null); const [message, setMessage] = useState(''); const [pending, setPending] = useState(false);
  // An answer to a read sent before the last saved speaker never lands: it is read again (draft.ts).
  const saves = useRef(0);
  useEffect(() => { let current = true; readSince(saves, () => api.musicKeeper()).then(value => { if (current) setData(value); }).catch(error => { if (!current) return; if (isRefusal(error)) setData(null); setMessage(musicFailure('keeper', error)); }); return () => { current = false; }; }, []);
  return <section className={`grid gap-3 p-(--card-padding) *:m-0 bg-[linear-gradient(180deg,var(--surface),var(--surface-2))] rounded-(--radius) border-(length:--border) border-line bg-surface text-ink shadow-card`}><h2 className="[font:400_19px_var(--display)] text-ink">Música · altavoces de la casa</h2><p>La primera visita usa su altavoz de casa. Las siguientes usan la última habitación que eligieron.</p><p role="status">{message}</p>{data?.people.map(person => <label className="grid flex-wrap items-center gap-3 max-[1100px]:grid-cols-[4.5rem_minmax(0,1fr)] min-[1100px]:grid-cols-[10rem_minmax(0,22rem)]" key={person.id}>{person.name}<select className="min-h-11 w-full max-w-full min-w-11 cursor-pointer rounded-sm border border-line bg-surface-2 p-2 text-ink [font:inherit] focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-on-accent max-[1100px]:border-line-soft max-[1100px]:text-[16px]" aria-label={`Altavoz de casa de ${person.name}`} value={person.room ?? ''} disabled={pending} onChange={async e => { const room = e.currentTarget.value; if (!room) return; setPending(true); try { await api.musicHomeSpeaker(person.id, room); saveLanded(saves); setData(await api.musicKeeper()); setMessage('Altavoz de casa guardado.'); } catch (error) { setMessage(musicFailure('keeper', error)); } finally { setPending(false); } }}><option value="">Elegir un altavoz de casa</option>{Object.entries(data.rooms).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>)}</section>;
}
