'use client';

// befui's filter-bar, with local edits: options are {value, label}, yes/no filters, chips that reopen to change,
// a search box for long lists, touch sizes, and focus kept when a chip goes.
import * as React from 'react';
import { CheckIcon, ChevronDownIcon, PlusIcon, XIcon } from './icons';
import { Button } from './button';
import { Input } from './input';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { cn } from '@/lib/utils';

export interface FilterField {
  key: string;
  label: string;
  /** Leave out for a yes/no filter: picking it turns it on, sent as "1". */
  options?: { value: string; label: string }[];
}

const ROW = 'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] outline-none [overflow-wrap:anywhere] hover:bg-secondary focus-visible:bg-secondary pointer-coarse:min-h-11';
const LONG = 8;

function Choices({ field, value, onPick }: { field: FilterField; value?: string; onPick: (value: string) => void }) {
  const [find, setFind] = React.useState('');
  const options = field.options ?? [];
  const shown = options.filter((o) => o.label.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <>
      <p className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground">{field.label}</p>
      {options.length > LONG && <Input aria-label={`Find in ${field.label}`} placeholder="Type to find" value={find} onChange={(e) => setFind(e.target.value)} className="mb-1" />}
      <div role="group" aria-label={field.label} className="max-h-64 overflow-y-auto">
        {shown.map((o) => (
          <button key={o.value} type="button" aria-pressed={o.value === value} className={ROW} onClick={() => onPick(o.value)}>
            <span className="min-w-0 flex-1">{o.label}</span>
            {o.value === value && <CheckIcon className="size-3.5 text-primary" />}
          </button>
        ))}
        {shown.length === 0 && <p className="px-2.5 py-2 text-[13px] text-muted-foreground">Nothing matches.</p>}
      </div>
    </>
  );
}

function Chip({ field, value, onChange, onRemove }: { field: FilterField; value: string; onChange: (value: string) => void; onRemove: () => void }) {
  const [open, setOpen] = React.useState(false);
  // An address can hold a value that is not in the list (an old link). Show it as it is.
  const shown = field.options?.find((o) => o.value === value)?.label ?? value;
  const words = field.options ? <><span className="text-muted-foreground">{field.label}:</span> <span className="font-medium">{shown}</span></> : <span className="font-medium">{field.label}</span>;
  return (
    <span className="inline-flex h-8 max-w-full items-center rounded-full border border-primary/30 bg-primary-soft pr-1 text-[13px] pointer-coarse:h-11">
      {field.options ? (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button type="button" className="flex h-full min-w-0 items-center gap-1 rounded-l-full pr-1.5 pl-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/60">
              <span className="truncate">{words}</span><ChevronDownIcon className="size-3 shrink-0 text-muted-foreground" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-56 p-1">
            <Choices field={field} value={value} onPick={(next) => { setOpen(false); onChange(next); }} />
          </PopoverContent>
        </Popover>
      ) : <span className="truncate pr-1.5 pl-3">{words}</span>}
      <button type="button" aria-label={`Remove ${field.label} filter`} onClick={onRemove}
        className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 pointer-coarse:size-9">
        <XIcon className="size-3" />
      </button>
    </span>
  );
}

/** The filters in use as chips, plus an "Add filter" menu (pick a field, then a value). You own the value. */
export function FilterBar({
  fields,
  value,
  onChange,
  className,
}: {
  fields: FilterField[];
  value: Record<string, string>;
  /** A blank value removes that filter. */
  onChange: (key: string, value: string) => void;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [field, setField] = React.useState<FilterField | null>(null);
  const add = React.useRef<HTMLButtonElement>(null);
  const used = fields.filter((f) => value[f.key]);
  const free = fields.filter((f) => !value[f.key]);
  const close = () => { setOpen(false); setField(null); };
  const pick = (key: string, next: string) => { onChange(key, next); close(); };
  return (
    <div className={cn('flex min-w-0 flex-wrap items-center gap-2', className)}>
      {used.map((f) => (
        <Chip key={f.key} field={f} value={value[f.key]!} onChange={(next) => onChange(f.key, next)}
          onRemove={() => { onChange(f.key, ''); add.current?.focus(); }} />
      ))}
      <Popover open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
        <PopoverTrigger asChild>
          <Button ref={add} variant="outline" size="sm" className="rounded-full border-dashed bg-card pointer-coarse:h-11"><PlusIcon /> Add filter</Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-56 p-1">
          {field ? <Choices field={field} onPick={(next) => pick(field.key, next)} />
            : free.length === 0 ? <p className="px-2.5 py-2 text-[13px] text-muted-foreground">Every filter is in use.</p>
            : free.map((f) => <button key={f.key} type="button" className={ROW} onClick={() => (f.options ? setField(f) : pick(f.key, '1'))}>{f.label}</button>)}
        </PopoverContent>
      </Popover>
    </div>
  );
}
