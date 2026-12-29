export class WorkspaceAuthError extends Error {
  constructor(message = 'Your Google session expired. Please sign in again.') {
    super(message);
    this.name = 'WorkspaceAuthError';
  }
}

export interface GCalendarEvent {
  id: string;
  summary: string;
  date: string;
  start?: string;
  end?: string;
  description?: string;
  htmlLink?: string;
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  date: string;
  snippet: string;
}

export interface GTaskItem {
  id: string;
  title: string;
  status: 'needsAction' | 'completed';
  due?: string;
  notes?: string;
}

async function wsFetch<T>(
  url: string,
  token: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (res.status === 401) {
    throw new WorkspaceAuthError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      `Google Workspace request failed (${res.status})${errText ? ': ' + errText.slice(0, 120) : ''}`
    );
  }
  return (await res.json()) as T;
}

// ---------- Google Calendar ----------

export async function fetchUpcomingCalendarEvents(
  token: string,
  maxResults = 15
): Promise<GCalendarEvent[]> {
  const nowIso = new Date().toISOString();
  const url =
    `https://www.googleapis.com/calendar/v3/calendars/primary/events` +
    `?singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(nowIso)}&maxResults=${maxResults}`;

  const data = await wsFetch<{
    items?: Array<{
      id?: string;
      summary?: string;
      description?: string;
      htmlLink?: string;
      start?: { date?: string; dateTime?: string };
      end?: { date?: string; dateTime?: string };
    }>;
  }>(url, token);

  return (data.items || [])
    .filter((item) => Boolean(item.id))
    .map((item) => {
      const startDateTime = item.start?.dateTime;
      const endDateTime = item.end?.dateTime;
      const dateStr = item.start?.date || (startDateTime ? startDateTime.slice(0, 10) : '');
      const fmtTime = (iso?: string) =>
        iso
          ? new Date(iso).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })
          : undefined;
      return {
        id: String(item.id),
        summary: item.summary || '(Untitled event)',
        date: dateStr,
        start: fmtTime(startDateTime),
        end: fmtTime(endDateTime),
        description: item.description,
        htmlLink: item.htmlLink,
      };
    });
}

export async function createCalendarEvent(
  token: string,
  payload: { summary: string; date: string; start?: string; end?: string; description?: string }
): Promise<GCalendarEvent> {
  const hasTimes = Boolean(payload.start);
  const body = hasTimes
    ? {
        summary: payload.summary,
        description: payload.description || 'Added from GSoC Planner',
        start: {
          dateTime: new Date(`${payload.date}T${payload.start}:00`).toISOString(),
        },
        end: {
          dateTime: new Date(
            `${payload.date}T${payload.end || payload.start}:00`
          ).toISOString(),
        },
      }
    : {
        summary: payload.summary,
        description: payload.description || 'Added from GSoC Planner',
        start: { date: payload.date },
        end: { date: payload.date },
      };

  const created = await wsFetch<{ id: string; summary?: string; htmlLink?: string }>(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    token,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );

  return {
    id: created.id,
    summary: created.summary || payload.summary,
    date: payload.date,
    start: payload.start,
    end: payload.end,
    htmlLink: created.htmlLink,
  };
}

// ---------- Gmail ----------

function headerValue(
  headers: Array<{ name?: string; value?: string }> | undefined,
  key: string
): string {
  const hit = headers?.find((h) => h.name?.toLowerCase() === key.toLowerCase());
  return hit?.value || '';
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function fetchRecentEmails(
  token: string,
  query = '',
  maxResults = 10
): Promise<GmailMessageSummary[]> {
  const params = new URLSearchParams({ maxResults: String(maxResults) });
  if (query.trim()) params.set('q', query.trim());

  const list = await wsFetch<{
    messages?: Array<{ id: string; threadId: string }>;
  }>(`https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`, token);

  const refs = list.messages || [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.slice(0, maxResults).map(async (ref) => {
      const msg = await wsFetch<{
        id: string;
        threadId: string;
        snippet?: string;
        payload?: { headers?: Array<{ name?: string; value?: string }> };
      }>(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(ref.id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
        token
      );
      return {
        id: msg.id,
        threadId: msg.threadId,
        from: headerValue(msg.payload?.headers, 'From') || 'Unknown sender',
        subject: headerValue(msg.payload?.headers, 'Subject') || '(No subject)',
        date: headerValue(msg.payload?.headers, 'Date'),
        snippet: msg.snippet || '',
      };
    })
  );

  return details;
}

export async function createGmailDraft(
  token: string,
  payload: { to: string; subject: string; body: string }
): Promise<{ id: string }> {
  const safeTo = payload.to.replace(/[\r\n]/g, '').trim();
  const safeSubject = payload.subject.replace(/[\r\n]/g, '').trim();
  const rawMime = [
    `To: ${safeTo}`,
    `Subject: ${safeSubject}`,
    'Content-Type: text/plain; charset=utf-8',
    '',
    payload.body,
  ].join('\r\n');

  const draft = await wsFetch<{ id: string }>(
    'https://gmail.googleapis.com/gmail/v1/users/me/drafts',
    token,
    {
      method: 'POST',
      body: JSON.stringify({ message: { raw: toBase64Url(rawMime) } }),
    }
  );
  return draft;
}

// ---------- Google Tasks ----------

export async function fetchGoogleTasks(
  token: string,
  maxResults = 25
): Promise<GTaskItem[]> {
  const data = await wsFetch<{
    items?: Array<{
      id?: string;
      title?: string;
      status?: 'needsAction' | 'completed';
      due?: string;
      notes?: string;
    }>;
  }>(
    `https://tasks.googleapis.com/tasks/v1/lists/@default/tasks?showCompleted=true&maxResults=${maxResults}`,
    token
  );

  return (data.items || [])
    .filter((t) => Boolean(t.id && t.title))
    .map((t) => ({
      id: String(t.id),
      title: String(t.title),
      status: t.status === 'completed' ? 'completed' : 'needsAction',
      due: t.due ? t.due.slice(0, 10) : undefined,
      notes: t.notes,
    }));
}

export async function createGoogleTask(
  token: string,
  payload: { title: string; dueDate?: string; notes?: string }
): Promise<GTaskItem> {
  const body: Record<string, string> = { title: payload.title };
  if (payload.dueDate) body.due = new Date(`${payload.dueDate}T12:00:00Z`).toISOString();
  if (payload.notes) body.notes = payload.notes;

  const created = await wsFetch<{ id: string; title: string; status?: 'needsAction' | 'completed' }>(
    'https://tasks.googleapis.com/tasks/v1/lists/@default/tasks',
    token,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );

  return {
    id: created.id,
    title: created.title,
    status: created.status === 'completed' ? 'completed' : 'needsAction',
    due: payload.dueDate,
  };
}
