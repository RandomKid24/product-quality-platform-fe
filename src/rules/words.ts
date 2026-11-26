import type { Rule } from '@/api/rules'
import { labelOf, type Meta } from '@/api/tickets'

const plural = (n: number, word: string) => `${n.toLocaleString('en-IN')} ${word}${n === 1 ? '' : 's'}`

/** What the scheduled check does (backend `evaluate_rules`): errors first seen inside the window, counted over their life. */
export function ruleSentence(rule: Rule, meta?: Meta) {
  const action = labelOf(meta?.rule_actions, rule.action).toLowerCase()
  const kind = rule.severity ? `an error marked ${labelOf(meta?.error_severities, rule.severity).toLowerCase()}` : 'an error'
  if (rule.trigger_type !== 'error_threshold') return `${labelOf(meta?.rule_triggers, rule.trigger_type)}: ${action}.`
  return `When ${kind}, first seen in the last ${plural(rule.window_minutes, 'minute')}, has happened at least ${plural(rule.threshold_count, 'time')}: ${action}.`
}

export const NOT_RUN = 'The scheduled check does not run this kind of rule yet, so it will not fire.'
export const NOTIFY_ONLY = '"Notify only" makes no ticket and sends no message. It only shows under recent activity.'
export const times = (n: number) => plural(n, 'time')
