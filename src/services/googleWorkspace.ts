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
  listId?: string;
  listTitle?: string;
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
  maxResults = 50,
  timeMinIso?: string,
  timeMaxIso?: string
): Promise<GCalendarEvent[]> {
  const minIso = timeMinIso || new Date().toISOString();
  let url =
    `https://www.googleapis.com/calendar/v3/calendars/primary/events` +
    `?singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(minIso)}&maxResults=${maxResults}`;
  if (timeMaxIso) {
    url += `&timeMax=${encodeURIComponent(timeMaxIso)}`;
  }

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
      const dateStr = item.start?.date || (startDateTime ? formatLocalIsoDate(new Date(startDateTime)) : '');
      const fmtTime = (iso?: string) => {
        if (!iso) return undefined;
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return undefined;
        return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      };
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

function formatLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function nextIsoDay(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return formatLocalIsoDate(d);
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
        end: { date: nextIsoDay(payload.date) },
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
  maxResults = 100
): Promise<GTaskItem[]> {
  type RawTask = {
    id?: string;
    title?: string;
    status?: 'needsAction' | 'completed';
    due?: string;
    notes?: string;
    deleted?: boolean;
  };

  let lists: Array<{ id: string; title: string }> = [{ id: '@default', title: 'My Tasks' }];
  try {
    const listData = await wsFetch<{ items?: Array<{ id?: string; title?: string }> }>(
      'https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=20',
      token
    );
    const parsed = (listData.items || [])
      .filter((l) => Boolean(l.id))
      .map((l) => ({ id: String(l.id), title: String(l.title || 'My Tasks') }));
    if (parsed.length > 0) lists = parsed;
  } catch (err) {
    if (err instanceof WorkspaceAuthError) throw err;
    // Fallback cleanly to @default list if listing fails
  }

  const all: GTaskItem[] = [];
  const results = await Promise.allSettled(
    lists.map(async (list) => {
      const data = await wsFetch<{ items?: RawTask[] }>(
        `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(list.id)}/tasks?showCompleted=true&showHidden=false&maxResults=${maxResults}`,
        token
      );
      return { list, items: data.items || [] };
    })
  );

  for (const res of results) {
    if (res.status === 'rejected') {
      if (res.reason instanceof WorkspaceAuthError) throw res.reason;
      continue;
    }
    const { list, items } = res.value;
    for (const t of items) {
      if (!t.id || !t.title || t.deleted) continue;
      all.push({
        id: String(t.id),
        listId: list.id,
        listTitle: list.title,
        title: String(t.title),
        status: t.status === 'completed' ? 'completed' : 'needsAction',
        due: t.due ? t.due.slice(0, 10) : undefined,
        notes: t.notes,
      });
    }
  }

  return all;
}

export async function createGoogleTask(
  token: string,
  payload: { title: string; dueDate?: string; notes?: string; listId?: string }
): Promise<GTaskItem> {
  const listId = payload.listId || '@default';
  const body: Record<string, string> = { title: payload.title };
  if (payload.dueDate) body.due = new Date(`${payload.dueDate}T12:00:00Z`).toISOString();
  if (payload.notes) body.notes = payload.notes;

  const created = await wsFetch<{ id: string; title: string; status?: 'needsAction' | 'completed' }>(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(listId)}/tasks`,
    token,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );

  return {
    id: created.id,
    listId,
    title: created.title,
    status: created.status === 'completed' ? 'completed' : 'needsAction',
    due: payload.dueDate,
  };
}

export async function toggleGoogleTaskStatus(
  token: string,
  taskId: string,
  completed: boolean,
  listId = '@default'
): Promise<void> {
  await wsFetch<unknown>(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(taskId)}`,
    token,
    {
      method: 'PATCH',
      body: JSON.stringify({
        status: completed ? 'completed' : 'needsAction',
        completed: completed ? new Date().toISOString() : null,
      }),
    }
  );
}

export async function updateGoogleTask(
  token: string,
  taskId: string,
  updates: { title?: string; dueDate?: string | null; completed?: boolean },
  listId = '@default'
): Promise<void> {
  const body: Record<string, unknown> = {};
  if (updates.title !== undefined) body.title = updates.title;
  if (updates.dueDate !== undefined) {
    body.due = updates.dueDate ? new Date(`${updates.dueDate}T12:00:00Z`).toISOString() : null;
  }
  if (updates.completed !== undefined) {
    body.status = updates.completed ? 'completed' : 'needsAction';
    body.completed = updates.completed ? new Date().toISOString() : null;
  }
  if (Object.keys(body).length === 0) return;

  await wsFetch<unknown>(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(taskId)}`,
    token,
    {
      method: 'PATCH',
      body: JSON.stringify(body),
    }
  );
}

export async function deleteGoogleTask(
  token: string,
  taskId: string,
  listId = '@default'
): Promise<void> {
  const res = await fetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  if (res.status === 401) throw new WorkspaceAuthError();
  if (!res.ok && res.status !== 404) {
    throw new Error(`Could not delete Google Task (${res.status})`);
  }
}
