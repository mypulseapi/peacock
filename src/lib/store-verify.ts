import { authClient } from "@/lib/auth-client";
import { apiUrl } from "@/lib/site";

/**
 * Proving a store on the homepage: sign in with an emailed code, then verify the tested domain
 * through the gateway (sphinx, beaver, spider). Every call is credentialed, because the session
 * cookie belongs to the auth service and the gateway reads the merchant from it. The gateway
 * answers `{ success, data }` and, on failure, `{ code, error: { code, details } }`.
 */

/** Seconds before a new sign-in code may be asked for. */
export const RESEND_SECONDS = 30;

/** The record's host for the domain itself, as DNS consoles write it. */
const APEX_HOST = "@";

/** A refusal: `code` is the service's own code, `status` is 0 when the request never arrived. */
export class VerifyError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    readonly details?: Record<string, unknown>,
  ) {
    super(code);
  }
}

export interface DnsRecord {
  type: string;
  host: string;
  value: string;
}

export type RequestStatus = "open" | "verified" | "expired" | "reported";

/** A developer's request as the public check page reads it. */
export interface DomainRequest {
  domain: string;
  requester: { name: string; email: string };
  record: DnsRecord;
  status: RequestStatus;
  expiresAt: string;
}

/** What is left to do once the visitor is signed in. */
export type Proof =
  | { kind: "verified"; byEmail: boolean }
  | { kind: "choose"; orgId: string; reason: string | null };

interface Body<T> {
  data?: T;
  code?: string;
  error?: { code?: string; details?: Record<string, unknown> };
}

async function call<T>(
  path: string,
  method: "GET" | "POST" = "GET",
  json?: object,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
      method,
      credentials: "include",
      ...(json && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      }),
    });
  } catch {
    throw new VerifyError("UNAVAILABLE", 0);
  }
  const body = (await res.json().catch(() => ({}))) as Body<T>;
  if (!res.ok)
    throw new VerifyError(
      body.error?.code ?? body.code ?? "ERROR",
      res.status,
      body.error?.details,
    );
  return (body.data ?? body) as T;
}

const get = <T>(path: string) => call<T>(path);
const post = <T>(path: string, json?: object) => call<T>(path, "POST", json);

// ---------- sign-in (Better Auth, through its own client) ----------

interface AuthResult {
  data: unknown;
  // Better Auth spreads the refusal's body into `error`, so sphinx's `retryAfter` (seconds) is here.
  error: { code?: string; status: number; retryAfter?: unknown } | null;
}

/** Minutes to wait when a refusal gives no `retryAfter`: the window of the code limit. */
const RETRY_MINUTES = 10;

async function auth(run: () => Promise<AuthResult>): Promise<unknown> {
  let result: AuthResult;
  try {
    result = await run();
  } catch {
    throw new VerifyError("UNAVAILABLE", 0);
  }
  const { data, error } = result;
  if (!error) return data;
  if (error.status !== 429)
    throw new VerifyError(error.code ?? "ERROR", error.status);
  const seconds = Number(error.retryAfter);
  throw new VerifyError("TOO_MANY_REQUESTS", 429, {
    minutes: seconds > 0 ? Math.max(1, Math.ceil(seconds / 60)) : RETRY_MINUTES,
  });
}

/** The signed-in email, or null: signed out, or the auth service did not answer. */
export async function sessionEmail(): Promise<string | null> {
  try {
    const { data } = await authClient.getSession();
    return data?.user.email ?? null;
  } catch {
    return null;
  }
}

export const sendCode = async (email: string) => {
  await auth(() =>
    authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" }),
  );
};

/** "two-factor": the right code, but the account has a second step, which only the portal can ask for. */
export async function signInWithCode(
  email: string,
  otp: string,
): Promise<"signed-in" | "two-factor"> {
  const data = await auth(() => authClient.signIn.emailOtp({ email, otp }));
  const second = (data as { twoFactorRedirect?: boolean } | null)
    ?.twoFactorRedirect;
  return second === true ? "two-factor" : "signed-in";
}

export const signOut = async () => {
  await auth(() => authClient.signOut());
};

// ---------- the organization and the store's domain ----------

/** The visitor's organization, made now if they have none; safe to call again (the portal makes the same call). */
export const registerOrganization = () => post("/registration/organization");

async function organizationId(): Promise<string> {
  await registerOrganization();
  const me = await get<{
    organizations?: { id: string }[];
    organization?: { id: string };
  }>("/auth/me");
  const id = me.organizations?.[0]?.id ?? me.organization?.id;
  if (!id) throw new VerifyError("NO_ORGANIZATION", 0);
  return id;
}

const inOrg = (orgId: string) => `orgId=${encodeURIComponent(orgId)}`;

async function domainVerified(orgId: string, domain: string) {
  const { domains = [] } = await get<{
    domains?: { domain: string; verified: boolean }[];
  }>(`/merchant/domains?${inOrg(orgId)}`);
  return domains.some((d) => d.domain === domain && d.verified);
}

/** After sign-in: the organization, then the domain as verified, verified by the email, or open. */
export async function startProof(domain: string): Promise<Proof> {
  const orgId = await organizationId();
  if (await domainVerified(orgId, domain))
    return { kind: "verified", byEmail: false };
  try {
    await post("/merchant/domains/verify-email", { orgId, domain });
    return { kind: "verified", byEmail: true };
  } catch (e) {
    if (!(e instanceof VerifyError) || e.code !== "EMAIL_NOT_ON_DOMAIN")
      throw e;
    const reason = e.details?.reason;
    return {
      kind: "choose",
      orgId,
      reason: typeof reason === "string" ? reason : null,
    };
  }
}

/** Claims the domain (the same record again if it is already claimed) and returns its DNS record. */
export async function claimDomain(
  orgId: string,
  domain: string,
): Promise<DnsRecord> {
  const { dns } = await post<{ dns: { type: string; value: string } }>(
    "/merchant/domains",
    { orgId, url: `https://${domain}/` },
  );
  return { type: dns.type, host: APEX_HOST, value: dns.value };
}

export const checkDns = (orgId: string, domain: string) =>
  post<{ verified: boolean }>("/merchant/domains/verify", { orgId, domain });

export const sendToDeveloper = (
  orgId: string,
  domain: string,
  email: string,
  testId: string,
) => post("/merchant/domains/developer", { orgId, domain, email, testId });

// ---------- the developer's page (no sign-in) ----------

const requestPath = (id: string) =>
  `/public/domain-requests/${encodeURIComponent(id)}`;

export const domainRequest = (id: string) =>
  get<DomainRequest>(requestPath(id));

export const checkRequest = (id: string) =>
  post<{ status: RequestStatus }>(`${requestPath(id)}/check`);

export const reportRequest = (id: string) => post(`${requestPath(id)}/report`);
