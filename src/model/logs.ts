import { typeCheck } from 'type-check';
import { showError } from '../controller/global/notification';
import { AdaptiveLimiter } from '../utils/adaptiveLimiter';
import { sendRequest } from '../utils/authRequest';
import { entityToastTitle } from '../utils/toastUtils';
import {
  EntityLog,
  EntityLogContent,
  TYPE_CHECK_ENTITY_LOG,
  TYPE_CHECK_ENTITY_LOG_CONTENT,
} from '../utils/types/api';
import { RequestContext } from '../utils/types/internal/request';
import { Nullable } from '../utils/types/typeUtils';
import { entityPath, joinUrl } from '../utils/urlUtils';
import VAYS_CACHE from './caching';
import { LOGS_CACHE_KEY } from './caching/cachekeys';
import { invalidateEntityListCache } from './entityList';
import { decodeErrorBody, handleYacResponse, yacErrorDetail } from './utils/handleYacResponse';

function getLogID(url: string | null, entityTypeName: string | null, entityName: string) {
  if (url == null) return url + entityPath(entityTypeName, entityName, 'logs');
  return joinUrl(url, entityPath(entityTypeName, entityName, 'logs'));
}

export function invalidateLogCache(entityName: string, requestContext: RequestContext) {
  const url = requestContext.yacURL;
  VAYS_CACHE.invalidate(LOGS_CACHE_KEY, getLogID(url, requestContext.entityTypeName, entityName));
}

/**
 * A request to refetch logs, delivered to every mounted log field (see
 * {@link subscribeLogRefresh}).
 */
export interface LogRefreshRequest {
  /**
   * The log ID (see `getLogID`) of the one entity to refresh, or null for
   * every entity currently shown.
   */
  logID: string | null;
  /**
   * The moment (epoch ms) of the event that motivated the refresh. A log field
   * whose last fetch started after this moment has already picked up the
   * change and skips the refetch (so e.g. the refresh button's immediate
   * reload and the list-invalidation hook's delayed one don't fetch twice).
   */
  since: number;
}

/**
 * How long after a write or action VAYS waits before refetching the affected
 * logs: YAC answers as soon as the operation is done, but the hooks producing
 * the log entries may still be finishing.
 */
export const LOG_REFRESH_DELAY_MS = 1000;

type LogRefreshListener = (request: LogRefreshRequest) => void;
const logRefreshListeners = new Set<LogRefreshListener>();

/**
 * Subscribe to log refresh requests. Returns the unsubscribe function.
 */
export function subscribeLogRefresh(listener: LogRefreshListener): () => void {
  logRefreshListeners.add(listener);
  return () => {
    logRefreshListeners.delete(listener);
  };
}

function notifyLogRefresh(logID: string | null, since: number) {
  for (const listener of [...logRefreshListeners]) {
    listener({ logID, since });
  }
}

/**
 * Drop the cached logs of one entity and make its (mounted) log field refetch
 * them right away instead of at the next poll tick.
 *
 * @param delayMs Wait this long before refreshing: after an action or write,
 * the hooks that produce the log entries may still be running when YAC
 * answers, so give them a moment.
 * @param since See {@link LogRefreshRequest.since}. Defaults to the moment the
 * refresh fires, i.e. the refetch is never skipped.
 */
export function refreshEntityLogs(
  entityName: string,
  requestContext: RequestContext,
  delayMs: number = 0,
  since?: number,
) {
  const logID = getLogID(requestContext.yacURL, requestContext.entityTypeName, entityName);
  const fire = () => {
    invalidateLogCache(entityName, requestContext);
    notifyLogRefresh(logID, since ?? Date.now());
  };
  if (delayMs > 0) setTimeout(fire, delayMs);
  else fire();
}

/**
 * Like {@link refreshEntityLogs}, but for every entity whose log field is
 * currently mounted (i.e. the whole visible table). Each field invalidates
 * its own cache entry when it receives the request.
 */
export function refreshAllLogs(delayMs: number = 0, since?: number) {
  const fire = () => notifyLogRefresh(null, since ?? Date.now());
  if (delayMs > 0) setTimeout(fire, delayMs);
  else fire();
}

/**
 * Logs fetched less than this long ago are not refetched when the page comes
 * back into view (see {@link refreshLogsOnResume}), so quickly switching tabs
 * back and forth doesn't refetch the whole table every time.
 */
const RESUME_FRESH_MS = 10_000;

/**
 * Refresh the logs of every shown entity whenever the page becomes visible
 * again (tab switched back to, phone app resumed, page restored from the
 * back/forward cache). Background polling is paused while the page is hidden,
 * and mobile browsers freeze timers altogether, so the logs are outdated by
 * then and the next poll tick may still be a while away.
 *
 * Returns the function removing the listeners.
 */
export function refreshLogsOnResume(): () => void {
  const onResume = () => {
    if (!document.hidden) refreshAllLogs(0, Date.now() - RESUME_FRESH_MS);
  };
  document.addEventListener('visibilitychange', onResume);
  window.addEventListener('pageshow', onResume);
  return () => {
    document.removeEventListener('visibilitychange', onResume);
    window.removeEventListener('pageshow', onResume);
  };
}

/** The refresh-request ID of an entity's logs (see {@link LogRefreshRequest.logID}). */
export function getEntityLogID(entityName: string, requestContext: RequestContext): string {
  return getLogID(requestContext.yacURL, requestContext.entityTypeName, entityName);
}

/** Log IDs whose 404 already triggered a list reload. */
const reportedGone = new Set<string>();

/** Well below the ingress cap on concurrent requests per client (429), leaving room for the user's own. */
const LOG_CONCURRENCY = 6;
const logLimiters = new Map<string, AdaptiveLimiter>();

export function logLimiter(yacURL: string): AdaptiveLimiter {
  let limiter = logLimiters.get(yacURL);
  if (!limiter) {
    limiter = new AdaptiveLimiter({
      maxConcurrency: LOG_CONCURRENCY,
      recoverAfter: 5,
      minBackoffMs: 2_000,
      maxBackoffMs: 60_000,
    });
    logLimiters.set(yacURL, limiter);
  }
  return limiter;
}

/** `busy`: 429 or unreachable, nothing toasted, retry later; `failed`: handled (toasted unless quiet). */
export type EntityLogsResult =
  { kind: 'success'; logs: EntityLog[] } | { kind: 'busy' } | { kind: 'failed' };

/**
 * @param quiet Do not toast a failure (background polls).
 * @param priority Jump the queue of the backend's log fetches (explicit refreshes).
 * @param signal Drops the fetch while it is still queued.
 */
export async function getEntityLogs(
  entityName: string,
  requestContext: RequestContext,
  quiet: boolean = false,
  priority: boolean = false,
  signal?: AbortSignal,
): Promise<EntityLogsResult> {
  const url = requestContext.yacURL;

  if (url == null) return { kind: 'failed' };

  const resp: Nullable<Response> = await sendRequest(
    joinUrl(url, entityPath(requestContext.entityTypeName, entityName, 'logs')),
    'GET',
    null,
    LOGS_CACHE_KEY,
    { limiter: logLimiter(url), priority, signal, quiet: true },
  );

  if (resp == null || resp.status === 429) return { kind: 'busy' };

  const logID = getLogID(url, requestContext.entityTypeName, entityName);
  if (resp.status == 404) {
    // The entity is gone — refresh the list so it disappears. Once only: if
    // the reloaded list still has the entity, its next 404 must not reload
    // the list again (and so on).
    if (!reportedGone.has(logID)) {
      reportedGone.add(logID);
      invalidateEntityListCache(url, requestContext.entityTypeName);
    }
    return { kind: 'failed' };
  }
  reportedGone.delete(logID);

  const result = await handleYacResponse(resp, {
    title: entityToastTitle(requestContext, entityName),
    errorText: `Fetching logs for ${entityName} failed`,
    errorMessage: 'Please contact the admin to resolve this issue.',
    quiet,
  });

  if (result.kind === 'success') {
    const logs = typeCheckLog(await result.resp.json(), entityName);
    return logs ? { kind: 'success', logs } : { kind: 'failed' };
  } else if (quiet) {
    return { kind: 'failed' };
  } else if (result.kind === 'invalid-request') {
    // No validation error should happen here.
    showError('Internal Error', 'Error ID-VAL-GEL-01. Please file a bug report.');
  } else if (result.kind === 'client-error') {
    showError(
      entityToastTitle(requestContext, entityName),
      yacErrorDetail(
        `Fetching logs for ${entityName} failed`,
        result.status,
        result.body,
        'Please try again.',
      ),
    );
  }
  return { kind: 'failed' };
}

function typeCheckLog(logs: unknown, entityName: string): Nullable<EntityLog[]> {
  if (typeCheck(`[${TYPE_CHECK_ENTITY_LOG}]`, logs)) {
    return logs as EntityLog[];
  }
  showError(
    'Received bad data from Backend',
    `Received bad data when fetching logs from ${entityName}.`,
  );

  return null;
}

/** The result of {@link getEntityLogContent}. */
export type LogContentResult =
  { kind: 'success'; content: EntityLogContent } | { kind: 'error'; message: string };

/**
 * Fetch the content document of a log (see `EntityLog.has_content`). Not
 * cached and not polled: it is only fetched when the user opens it. Errors are
 * returned (and shown where the document would be) instead of toasted.
 */
export async function getEntityLogContent(
  entityName: string,
  logName: string,
  requestContext: RequestContext,
): Promise<LogContentResult> {
  const url = requestContext.yacURL;
  if (url == null) return { kind: 'error', message: 'No backend selected.' };

  const resp: Nullable<Response> = await sendRequest(
    joinUrl(url, entityPath(requestContext.entityTypeName, entityName, 'logs', logName, 'content')),
    'GET',
  );
  if (resp == null) {
    return { kind: 'error', message: 'The backend could not be reached. Please try again.' };
  }
  if (resp.status !== 200) {
    const body = await decodeErrorBody(resp);
    return {
      kind: 'error',
      message: yacErrorDetail('Loading failed', resp.status, body, 'Please try again.'),
    };
  }

  const content: unknown = await resp.json().catch(() => null);
  if (!typeCheck(TYPE_CHECK_ENTITY_LOG_CONTENT, content)) {
    return { kind: 'error', message: 'Received bad data from the backend.' };
  }
  return { kind: 'success', content: content as EntityLogContent };
}
