'use client';

import * as React from 'react';
import { Calendar, startOfDay } from './calendar';
import { CalendarIcon, XIcon } from './icons';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { TimePicker } from './time-picker';
import { cn } from '@/lib/utils';

const fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Date and time in one field. Pick the day on the calendar, set the time below it. Value is a Date (local time). */
export function DateTimePicker({
  value,
  onChange,
  placeholder = 'Pick date and time',
  minuteStep = 5,
  disabledDays,
  className,
  id,
  defaultDay,
  defaultTime = '09:00',
  clearLabel,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value?: Date;
  onChange: (value: Date | undefined) => void;
  placeholder?: string;
  minuteStep?: number;
  disabledDays?: (d: Date) => boolean;
  className?: string;
  id?: string;
  /** The day used when the time is set first, and the month shown while empty. Today when not given. */
  defaultDay?: Date;
  defaultTime?: string;
  /** Names a button that empties the field, shown while it has a value. */
  clearLabel?: string;
  /** Set by `Field` when there is an error. */
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}) {
  const valueId = React.useId();
  const time = value ? hhmm(value) : defaultTime;
  const set = (day: Date, t: string) => {
    const [h, m] = t.split(':').map(Number);
    onChange(new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m));
  };
  return (
    <div className="relative min-w-0">
    <Popover>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-invalid={invalid}
          // The label names the button, so the chosen date and time are read out as its description.
          aria-describedby={describedBy ? `${valueId} ${describedBy}` : valueId}
          className={cn(value && clearLabel && 'pr-9 pointer-coarse:pr-12', 'pointer-coarse:h-11 aria-invalid:border-destructive', 'flex h-9 w-full items-center gap-2 rounded-md border border-input bg-background px-3 text-left text-sm outline-none transition-[border,box-shadow] hover:border-muted-foreground/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/15 data-[state=open]:border-ring data-[state=open]:ring-3 data-[state=open]:ring-ring/15', className)}
        >
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
          <span id={valueId} className={cn('flex-1 truncate', !value && 'text-muted-foreground')}>{value ? fmt.format(value) : placeholder}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={8} className="grid max-h-(--radix-popover-content-available-height) w-auto justify-items-center gap-3 overflow-y-auto p-3">
        <Calendar defaultMonth={value ?? defaultDay} selected={value} disabled={disabledDays} onSelect={(d) => d && set(d, time)} />
        <div className="flex w-full items-center justify-between gap-3 border-t pt-3">
          <span className="text-xs font-medium text-muted-foreground">Time</span>
          <TimePicker value={time} minuteStep={minuteStep} onValueChange={(t) => set(startOfDay(value ?? defaultDay ?? new Date()), t)} />
        </div>
      </PopoverContent>
    </Popover>
    {value && clearLabel && (
      <button type="button" aria-label={clearLabel} onClick={() => onChange(undefined)} className="absolute top-1/2 right-1 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 pointer-coarse:size-10">
        <XIcon className="size-3.5" />
      </button>
    )}
    </div>
  );
}
