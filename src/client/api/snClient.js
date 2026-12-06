// Every call to ServiceNow goes through request(): it sends the session token,
// reads JSON, and turns any error into an ApiError carrying the server's own message
// (a business rule's message, an ACL refusal, or an IRMP route's { error }).

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function errorMessage(json, res) {
  const error = json?.error ?? json?.result?.error;
  if (typeof error === 'string') return error;
  if (error) return error.detail || error.message || res.statusText;
  if (res.status === 401) return 'Your session has ended. Reload the page to sign in again.';
  if (res.status === 403) return 'You are not allowed to do this.';
  return `${res.status} ${res.statusText}`;
}

export async function request(method, url, body, contentType = 'application/json') {
  const headers = { Accept: 'application/json', 'X-UserToken': window.g_ck };
  if (body !== undefined) headers['Content-Type'] = contentType;

  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers,
    body: body === undefined || contentType !== 'application/json' ? body : JSON.stringify(body),
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) throw new ApiError(errorMessage(json, res), res.status);
  return json && 'result' in json ? json.result : json;
}

function queryString(params) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') qs.set(key, val);
  });
  return qs.toString();
}

// Table API. Records come back with display_value=all: each field is { value, display_value }.
export const table = {
  list(name, { query, fields, limit = 100, orderBy } = {}) {
    const sysparmQuery = [query, orderBy].filter(Boolean).join('^');
    return request('GET', `/api/now/table/${name}?${queryString({
      sysparm_query: sysparmQuery,
      sysparm_fields: fields,
      sysparm_limit: limit,
      sysparm_display_value: 'all',
      sysparm_exclude_reference_link: true,
    })}`);
  },
  get(name, sysId, { fields } = {}) {
    return request('GET', `/api/now/table/${name}/${sysId}?${queryString({
      sysparm_fields: fields,
      sysparm_display_value: 'all',
      sysparm_exclude_reference_link: true,
    })}`);
  },
  create(name, data) {
    return request('POST', `/api/now/table/${name}?sysparm_display_value=all&sysparm_exclude_reference_link=true`, data);
  },
  update(name, sysId, data) {
    return request('PATCH', `/api/now/table/${name}/${sysId}?sysparm_display_value=all&sysparm_exclude_reference_link=true`, data);
  },
};

// Aggregate API: counts, optionally grouped by one field
export function stats(name, { query, groupBy } = {}) {
  return request('GET', `/api/now/stats/${name}?${queryString({
    sysparm_query: query,
    sysparm_group_by: groupBy,
    sysparm_count: true,
    sysparm_display_value: true,
  })}`);
}

// Attachment API: attach one file to a record
export function upload(tableName, sysId, file) {
  return request('POST', `/api/now/attachment/file?${queryString({
    table_name: tableName,
    table_sys_id: sysId,
    file_name: file.name,
  })}`, file, file.type || 'application/octet-stream');
}

// Field helpers for display_value=all records
export const value = (record, field) => record?.[field]?.value ?? '';
export const display = (record, field) => record?.[field]?.display_value ?? '';
