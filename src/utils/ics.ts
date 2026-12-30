import { CalendarEvent } from '../types';
import { uid } from './helpers';

function toICSDate(date: string, time?: string): string {
  const cleanDate = date.replace(/-/g, '');
  if (!time) return cleanDate;
  const cleanTime = time.replace(':', '').slice(0, 4).padEnd(4, '0');
  return `${cleanDate}T${cleanTime}00`;
}

function escapeICS(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function exportEventsToICS(events: CalendarEvent[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Diario Pierino Spina//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  for (const ev of events) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.uid || ev.id}@diario.local`);
    lines.push(`DTSTAMP:${stamp}`);
    if (ev.startTime) {
      lines.push(`DTSTART:${toICSDate(ev.date, ev.startTime)}`);
      lines.push(`DTEND:${toICSDate(ev.date, ev.endTime || ev.startTime)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${toICSDate(ev.date)}`);
    }
    lines.push(`SUMMARY:${escapeICS(ev.title)}`);
    if (ev.notes) lines.push(`DESCRIPTION:${escapeICS(ev.notes)}`);
    if (ev.location) lines.push(`LOCATION:${escapeICS(ev.location)}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function parseICSToEvents(icsContent: string): CalendarEvent[] {
  const unfolded = icsContent.replace(/\r?\n[ \t]/g, '');
  const blocks = unfolded.split('BEGIN:VEVENT').slice(1);
  const parsed: CalendarEvent[] = [];

  for (const block of blocks) {
    const body = block.split('END:VEVENT')[0];
    const getField = (name: string): string => {
      const regex = new RegExp(`^${name}(?:;[^:]*)?:(.*)$`, 'm');
      const match = body.match(regex);
      return match ? match[1].trim() : '';
    };

    const summary = getField('SUMMARY').replace(/\\n/g, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';');
    const dtStart = getField('DTSTART');
    const dtEnd = getField('DTEND');
    const description = getField('DESCRIPTION').replace(/\\n/g, '\n').replace(/\\,/g, ',');
    const location = getField('LOCATION').replace(/\\,/g, ',');
    const eventUid = getField('UID');

    if (!summary || !dtStart) continue;

    const m = dtStart.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/);
    if (!m) continue;
    const date = `${m[1]}-${m[2]}-${m[3]}`;
    const startTime = m[4] && m[5] ? `${m[4]}:${m[5]}` : undefined;

    let endTime: string | undefined;
    const me = dtEnd.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/);
    if (me) endTime = `${me[4]}:${me[5]}`;

    parsed.push({
      id: uid('ev'),
      uid: eventUid || undefined,
      title: summary,
      date,
      startTime,
      endTime,
      notes: description || undefined,
      location: location || undefined,
      category: 'otro',
      color: '#5e735a',
      source: 'ics',
    });
  }

  return parsed;
}
