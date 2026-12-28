import type { TaskItem, TasksToday } from '../api.ts';
import { TK } from './tasks-styles.ts';
import { TASK_PART_LABEL, taskPays, taskWeekday, taskKey, taskSections } from '../tasks-client.ts';
import { tapPoint, type TapPoint } from '../tick.ts';
import { KitPicture } from '../wall/kit/KitPicture.tsx';
import { TaskPictureMark } from './TaskMarks.tsx';
import '../wall/koin/koin-wall.css';

/** saving: whether that one control's save is out (the guard's `saving`); only it carries `data-saving`, and every
 *  other control stays as it is while it saves (ISC-59). onMark gets where the tap landed (ISC-63). */
export type TaskListActions = {
  saving?:(item:TaskItem,step?:string)=>boolean; onMark:(item:TaskItem,step?:string,at?:TapPoint)=>void;
  onHear:(item:TaskItem)=>void;
};
/** The in-flight cue's attribute for one control (tick.css dims it); absent when that control is not saving. */
function savingMark(actions:TaskListActions,item:TaskItem,step?:string):''|undefined {
  return actions.saving?.(item,step)?'':undefined;
}
/** `drawn`: on the kitchen wall, whose typeface has no flame, the streak is the word "streak" in a drawn chip, as the board says it. */
export function TaskStreak({item,drawn=false}:{item:TaskItem;drawn?:boolean}) {
  return item.habit&&item.streak!==null&&item.streak>0 ? <span className="tasks-streak" aria-label={`racha de ${item.streak} día${item.streak===1?'':'s'}`}>{drawn?<span className="tasks-flame" aria-hidden="true">racha</span>:'🔥'} <b>{item.streak}</b><span>{item.streak===1?'día':'días'}</span></span> : null;
}
export function TaskPicture({item,enabled,onHear}:{item:TaskItem;enabled:boolean;onHear:TaskListActions['onHear']}) {
  return enabled ? <button className="btn btn-quiet tasks-picture" aria-label={`Escuchar ${item.name} con la voz de Papá`} onClick={()=>onHear(item)}><TaskPictureMark picture={item.picture} name={item.name} size={64} fill/></button>
    : <span className="tasks-picture" aria-hidden="true"><TaskPictureMark picture={item.picture} name={item.name} size={64} fill/></span>;
}
function TaskSteps({item,actions}:{item:TaskItem;actions:TaskListActions}) {
  if(!item.steps.length)return null;
  return <details className="tasks-steps"><summary>Pasos</summary>{item.steps.map(step=><button key={step.id} className={`btn btn-quiet tasks-step${step.done?' is-done':''}`} aria-pressed={step.done} data-saving={savingMark(actions,item,step.id)} onClick={event=>actions.onMark(item,step.id,tapPoint(event))}>
    <span className="tasks-box" data-tick={step.done?'':undefined} aria-hidden="true"/><span>{step.name}</span><span className="tasks-sr">{step.done?'Listo':'Pendiente'}</span>
  </button>)}</details>;
}
export function TaskRow({item,readAloud,actions,links=true}:{item:TaskItem;readAloud:boolean;actions:TaskListActions;links?:boolean}) {
  return <div className={`tasks-entry${item.done?' is-done':''}`}>
    <div className="tasks-row">
      <button className="btn btn-quiet tasks-check" aria-label={`${item.done?'Desmarcar':'Marcar'} ${item.name} · ${TASK_PART_LABEL[item.part]}`} aria-pressed={item.done} data-saving={savingMark(actions,item)} onClick={event=>actions.onMark(item,undefined,tapPoint(event))}><span className="tasks-box" data-tick={item.done?'':undefined} aria-hidden="true"/></button>
      <TaskPicture item={item} enabled={readAloud} onHear={actions.onHear}/>
      <div className="tasks-text"><span className="tasks-name">{item.name}</span><span className="tasks-meta">{item.done?'Listo · ':''}{TASK_PART_LABEL[item.part]}{item.your_turn?' · tu turno':''}{links&&taskPays(item)!==null?` · ${item.done?'ganaste':'paga'} ${taskPays(item)} Koin`:''}</span></div>
      <TaskStreak item={item} drawn={!links}/>
      {/* At the wall (no links) what it pays stands beside the box, large, as the approved mockup draws it (beats-6). */}
      {!links&&taskPays(item)!==null?<span className="tasks-pays" aria-label={`${item.done?'ganaste':'paga'} ${taskPays(item)} Koin de la Madriguera`}><small>{item.done?'ganaste':'paga'}</small><span className="tasks-pays-mark" data-picture="koin" aria-hidden="true"><KitPicture place="root" name="koin" on="card" size={40}/></span><b>{taskPays(item)}</b></span>:null}
    </div>
    {item.state==='sent_back'?<p className="tasks-note">{links?'↩ ':''}Échale otro vistazo{item.note?`: ${item.note}`:'.'}</p>:null}
    <TaskSteps item={item} actions={actions}/>
  </div>;
}
export function TasksListView({today,actions,title='Tuyas hoy',phoneTitle,deskHead=false}:{today:TasksToday;actions:TaskListActions;title?:string;phoneTitle?:string;deskHead?:boolean}) {
  const {next,todo,done}=taskSections(today);
  // deskHead: the page's shared masthead carries this title at desk width, and the
  // phone title is the page's h1. Embedded (Today's right column) the list is a
  // section under the page's own h1, so its title is an h2: same .page-title look
  // at every width (the class sets margin, font, tracking and case), one h1 per page.
  const Title = deskHead ? 'h1' : 'h2';
  // phoneTitle: the phone shows a different word for this list than the desk (Today's block says "Tasks" under the
  // page's own "Yours today" section; the desk keeps "Yours today" over its right column, phone pass 2026-11-01).
  // Each width sees one word, through the shell's own desk-only/touch-only classes; the section is named by its heading.
  const twoWords = phoneTitle !== undefined && phoneTitle !== title;
  return <section className="tasks-list" aria-label={twoWords ? undefined : title} aria-labelledby={twoWords ? 'tasks-list-title' : undefined}>
    <header className="tasks-bar"><Title id={twoWords ? 'tasks-list-title' : undefined} className={deskHead?'page-title touch-only':'page-title'}>{twoWords ? <><span className="desk-only">{title}</span><span className="touch-only">{phoneTitle}</span></> : title}</Title><span className="tasks-sub">{taskWeekday(today.day)} · {today.items.filter(item=>!item.done).length} pendientes</span></header>
    {next?<section className={TK.next} aria-label="Siguiente">
      <p className="label">Siguiente · {TASK_PART_LABEL[next.part]}{next.part===today.current_part?' · ahora':''}</p>
      <TaskPicture item={next} enabled={today.read_aloud} onHear={actions.onHear}/>
      <h2 className={TK.nextTitle}>{next.name}</h2><TaskStreak item={next}/>
      {next.your_turn?<span className="chip">Tu turno</span>:null}
      {next.state==='sent_back'?<p className="tasks-note">↩ Échale otro vistazo{next.note?`: ${next.note}`:'.'}</p>:null}
      <TaskSteps item={next} actions={actions}/>
      <button className="btn tasks-main" data-saving={savingMark(actions,next)} onClick={event=>actions.onMark(next,undefined,tapPoint(event))}>Listo ✓</button>
    </section>:<section className={TK.allDone}><h2 className={TK.allDoneTitle}>Todo listo por hoy.</h2><span className={TK.allDoneTick} aria-hidden="true">✓</span></section>}
    <section className="card"><h2 className="label">Pendientes</h2>{todo.length?todo.map(item=><TaskRow key={taskKey(item)} item={item} readAloud={today.read_aloud} actions={actions}/>):<p className="tasks-meta">Nada más por ahora.</p>}</section>
    <details className="card tasks-done"><summary className="label">Listas hoy</summary>{done.length?done.map(item=><TaskRow key={taskKey(item)} item={item} readAloud={today.read_aloud} actions={actions}/>):<p className="tasks-meta">Aquí aparecerán las tareas terminadas.</p>}</details>
  </section>;
}
