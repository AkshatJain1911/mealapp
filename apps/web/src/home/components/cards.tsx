import { ht } from '@/i18n/home';
import type { PlateOf } from '../plate';
import { Go } from './go';
import { Plate } from './plate';

/** A task button: a link (opened on top of home, with a back arrow to it) or an action. */
export interface TaskButton {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface TaskModel {
  title: string;
  sub: string;
  yes: TaskButton;
  no?: TaskButton;
  /** Above the day's meals (something that needs an answer) or below them. */
  first: boolean;
}

export function Btn({ b, className }: { b: TaskButton; className: string }) {
  const cls = `press-pop flex shrink-0 items-center justify-center border-0 no-underline ${className}`;
  return b.href ? <Go href={b.href} className={cls} onClick={() => b.onClick?.()}>{b.label}</Go> : <button type="button" onClick={b.onClick} className={cls}>{b.label}</button>;
}

/** The one thing to do: cream, so it is never missed among the dark cards. */
export function TaskCard({ task }: { task: TaskModel }) {
  return (
    <section className="daylight mx-5 rounded-[26px] bg-[#F1E8D6] p-[18px] text-ink">
      <h2 className="m-0 text-[17px] leading-[1.25] font-semibold tracking-[-0.3px]">{task.title}</h2>
      <p className="mt-[3px] mb-0 text-[14px] leading-[1.4] text-muted">{task.sub}</p>
      <div className="mt-[13px] flex flex-wrap gap-2">
        <Btn b={task.yes} className="h-[46px] rounded-full bg-[#14140F] px-5 text-[15px] font-semibold text-white" />
        {task.no && <Btn b={task.no} className="h-[46px] rounded-full bg-black/8 px-[18px] text-[15px] font-semibold text-ink" />}
      </div>
    </section>
  );
}

export interface WeekRow {
  day: string;
  food: string;
  plate: PlateOf;
}

/** No plan yet: what the rest of the week would be. */
export function WeekCard({ rows, text, go, alt }: { rows: readonly WeekRow[]; text: string; go: TaskButton; alt: TaskButton }) {
  return (
    <section className="mx-5 mt-5 rounded-[30px] bg-[#1E1E1B] p-5">
      <h2 className="m-0 text-[27px] leading-[1.1] font-semibold tracking-[-1px]">{ht('week.noplan.title')}</h2>
      <p className="mt-2 mb-0 text-[15px] leading-[1.45] text-muted">{text}</p>
      {rows.length > 0 && (
        <div className="mt-4 flex flex-col gap-2">
          {rows.map((d) => (
            <div key={d.day} className="flex min-h-[46px] items-center gap-3">
              <Plate of={d.plate} size={42} />
              <span className="w-9 shrink-0 text-[14px] font-semibold">{d.day}</span>
              <span className="text-[14px] text-soft">{d.food}</span>
            </div>
          ))}
        </div>
      )}
      <Btn b={go} className="mt-5 h-[56px] w-full rounded-full bg-cta text-[16px] font-semibold text-cta-ink" />
      <Btn b={alt} className="mt-1 h-12 w-full bg-transparent text-[15px] font-semibold text-ink" />
    </section>
  );
}
