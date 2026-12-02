// Browser-side API client. Talks only to this site's Netlify Functions (/api/*), never to Anthropic directly.

const PASSWORD_KEY = "experts21.password";

export class PasswordRequiredError extends Error {}

export function getPassword() {
  return localStorage.getItem(PASSWORD_KEY) ?? "";
}
export function setPassword(value) {
  if (value) localStorage.setItem(PASSWORD_KEY, value);
  else localStorage.removeItem(PASSWORD_KEY);
}

export async function fetchConfig() {
  try {
    const res = await fetch("/api/config");
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * POSTs to a streaming endpoint and calls onEvent for each Server-Sent Event
 * ({type: "text"|"progress"|"notice"|"done"|"error", ...}). Resolves with the "done" event.
 */
export async function streamPost(path, body, { onEvent = () => {}, signal } = {}) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", "x-app-password": getPassword() },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      message = (await res.json()).error ?? message;
    } catch {
      /* not JSON */
    }
    if (res.status === 401 && message === "password_required") throw new PasswordRequiredError("Password required");
    if (res.status === 404) message = "The API isn't available. Run the site with `netlify dev` locally, or deploy it to Netlify.";
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let done = null;
  for (;;) {
    const { value, done: finished } = await reader.read();
    if (finished) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const chunk = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const line = chunk.split("\n").find((l) => l.startsWith("data: "));
      if (!line) continue;
      const event = JSON.parse(line.slice(6));
      if (event.type === "error") throw new Error(event.message);
      if (event.type === "done") done = event;
      onEvent(event);
    }
  }
  if (!done) throw new Error("The response was cut off before it finished (the server may have hit its time limit). Try again, or ask a narrower question.");
  return done;
}
