/**
 * Shared Firestore v1 REST Client (mobile-app)
 *
 * Centralizes typed Firestore REST serialization, filtered :runQuery lookups,
 * document get/set/patch operations, and timeouts so user data (orders, bulk orders,
 * service requests, notifications, and carts) persists cleanly across re-logins.
 */

import Constants from "expo-constants";

const DEFAULT_FIREBASE_PROJECT_ID = "waterpurifierapp-8af26";

export type FirestoreRestValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreRestValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreRestValue> } };

export interface FirestoreRestDocument {
  name?: string;
  fields?: Record<string, FirestoreRestValue>;
  createTime?: string;
  updateTime?: string;
}

export function getMobileFirebaseProjectId(): string {
  const extraFirebase =
    (
      Constants.expoConfig?.extra as
        | { firebase?: Record<string, string | undefined> }
        | undefined
    )?.firebase ?? {};
  return (
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    extraFirebase.projectId?.trim() ||
    DEFAULT_FIREBASE_PROJECT_ID
  );
}

function buildDocumentsBaseUrl(): string {
  const projectId = encodeURIComponent(getMobileFirebaseProjectId());
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
}

async function fetchRestWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 12000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function toFirestoreValue(value: unknown): FirestoreRestValue {
  if (value === null || value === undefined) {
    return { nullValue: null };
  }
  if (value instanceof Date) {
    return { timestampValue: value.toISOString() };
  }
  if (typeof value === "boolean") {
    return { booleanValue: value };
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return { integerValue: "0" };
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (typeof value === "string") {
    return { stringValue: value };
  }
  if (Array.isArray(value)) {
    return {
      arrayValue: {
        values: value.map((item) => toFirestoreValue(item)),
      },
    };
  }
  if (typeof value === "object") {
    const fields: Record<string, FirestoreRestValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

export function toFirestoreFields(
  obj: Record<string, unknown>
): Record<string, FirestoreRestValue> {
  const fields: Record<string, FirestoreRestValue> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      fields[key] = toFirestoreValue(val);
    }
  }
  return fields;
}

export function fromFirestoreValue(raw: FirestoreRestValue | undefined): unknown {
  if (!raw || typeof raw !== "object") return undefined;
  if ("stringValue" in raw) return raw.stringValue;
  if ("booleanValue" in raw) return raw.booleanValue;
  if ("doubleValue" in raw) return raw.doubleValue;
  if ("integerValue" in raw) {
    const n = Number(raw.integerValue);
    return Number.isNaN(n) ? 0 : n;
  }
  if ("timestampValue" in raw) return raw.timestampValue;
  if ("nullValue" in raw) return null;
  if ("arrayValue" in raw) {
    const arr = raw.arrayValue?.values;
    return Array.isArray(arr) ? arr.map((v) => fromFirestoreValue(v)) : [];
  }
  if ("mapValue" in raw) {
    return fromFirestoreFields(raw.mapValue?.fields);
  }
  return undefined;
}

export function fromFirestoreFields(
  fields: Record<string, FirestoreRestValue> | undefined
): Record<string, unknown> {
  const record: Record<string, unknown> = {};
  if (!fields) return record;
  for (const [key, rawVal] of Object.entries(fields)) {
    record[key] = fromFirestoreValue(rawVal);
  }
  return record;
}

export interface ParsedRestRecord {
  id: string;
  data: Record<string, unknown>;
  createTimeMs: number;
}

function parseDocumentRecord(doc: FirestoreRestDocument): ParsedRestRecord | null {
  const id = doc.name?.split("/").pop() ?? "";
  if (!id) return null;
  const data = fromFirestoreFields(doc.fields);
  const rawCreated =
    typeof data.createdAt === "string"
      ? data.createdAt
      : doc.createTime || doc.updateTime || "";
  const parsedMs = rawCreated ? Date.parse(rawCreated) : 0;
  return {
    id,
    data,
    createTimeMs: Number.isFinite(parsedMs) ? parsedMs : 0,
  };
}

export async function firestoreRunEqualsQueryRest(
  collectionId: string,
  fieldPath: string,
  fieldValue: string,
  idToken: string
): Promise<ParsedRestRecord[]> {
  const baseUrl = buildDocumentsBaseUrl();
  const response = await fetchRestWithTimeout(`${baseUrl}:runQuery`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: {
          fieldFilter: {
            field: { fieldPath },
            op: "EQUAL",
            value: { stringValue: fieldValue },
          },
        },
        limit: 100,
      },
    }),
  });

  if (!response.ok) {
    return [];
  }

  const rows = (await response.json()) as Array<{ document?: FirestoreRestDocument }>;
  if (!Array.isArray(rows)) return [];

  return rows
    .map((row) => (row.document ? parseDocumentRecord(row.document) : null))
    .filter((entry): entry is ParsedRestRecord => entry !== null)
    .sort((a, b) => b.createTimeMs - a.createTimeMs);
}

export async function firestoreGetDocRest(
  collectionId: string,
  docId: string,
  idToken: string
): Promise<ParsedRestRecord | null> {
  const baseUrl = buildDocumentsBaseUrl();
  const response = await fetchRestWithTimeout(
    `${baseUrl}/${encodeURIComponent(collectionId)}/${encodeURIComponent(docId)}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
    }
  );
  if (!response.ok) return null;
  const doc = (await response.json()) as FirestoreRestDocument;
  return parseDocumentRecord(doc);
}

export async function firestoreSetDocRest(
  collectionId: string,
  docId: string,
  data: Record<string, unknown>,
  idToken: string
): Promise<boolean> {
  const baseUrl = buildDocumentsBaseUrl();
  const response = await fetchRestWithTimeout(
    `${baseUrl}/${encodeURIComponent(collectionId)}/${encodeURIComponent(docId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        fields: toFirestoreFields(data),
      }),
    }
  );
  return response.ok;
}

export async function firestorePatchFieldsRest(
  collectionId: string,
  docId: string,
  data: Record<string, unknown>,
  idToken: string
): Promise<boolean> {
  const baseUrl = buildDocumentsBaseUrl();
  const fieldNames = Object.keys(data).filter((k) => data[k] !== undefined);
  if (fieldNames.length === 0) return true;
  const updateMask = fieldNames
    .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join("&");

  const response = await fetchRestWithTimeout(
    `${baseUrl}/${encodeURIComponent(collectionId)}/${encodeURIComponent(
      docId
    )}?${updateMask}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        fields: toFirestoreFields(data),
      }),
    }
  );
  return response.ok;
}
