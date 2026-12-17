import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { EntityLogsResult } from '../../src/model/logs';
import { getTestEditRequestContext } from '../testUtils';

vi.mock('../../src/model/logs', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/model/logs')>()),
  getEntityLogs: vi.fn(),
}));

const { getEntityLogs } = await import('../../src/model/logs');
const { default: LogsField } = await import('../../src/view/components/EntityList/Logs/LogsField');

const rc = () => {
  const { rc } = getTestEditRequestContext('https://yac.example.com', 'test', null, 'host', 'edit');
  const type = rc.accessedEntityType;
  if (type) {
    type.logs = [
      { name: 'install', title: 'Install', description: '', renderer: 'messages', options: {} },
    ];
  }
  return rc;
};

const success: EntityLogsResult = {
  kind: 'success',
  logs: [
    {
      name: 'install',
      message: 'done',
      time: '2026-12-17T10:00:00Z',
      progress: null,
      problem: null,
      has_content: false,
    },
  ],
};

const spinner = () => screen.queryByRole('status', { name: 'Loading' });

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.mocked(getEntityLogs).mockReset();
});

it('keeps the spinner and retries the initial load while the backend is busy', async () => {
  vi.mocked(getEntityLogs)
    .mockResolvedValueOnce({ kind: 'busy' })
    .mockResolvedValueOnce({ kind: 'busy' })
    .mockResolvedValue(success);

  render(<LogsField requestContext={rc()} entityName="web01" />);
  await act(() => vi.advanceTimersByTimeAsync(0));
  expect(getEntityLogs).toHaveBeenCalledTimes(1);
  expect(spinner()).not.toBeNull();

  await act(() => vi.advanceTimersByTimeAsync(3000));
  expect(getEntityLogs).toHaveBeenCalledTimes(2);
  expect(spinner()).not.toBeNull();

  await act(() => vi.advanceTimersByTimeAsync(3000));
  expect(getEntityLogs).toHaveBeenCalledTimes(3);
  expect(spinner()).toBeNull();
  // Every attempt is an explicit load: not quiet, queued with priority.
  for (const call of vi.mocked(getEntityLogs).mock.calls) {
    expect(call.slice(2, 4)).toEqual([false, true]);
  }
});

it('waits for the next tick when a background poll finds the backend busy', async () => {
  vi.mocked(getEntityLogs).mockResolvedValueOnce(success).mockResolvedValueOnce({ kind: 'busy' });

  render(<LogsField requestContext={rc()} entityName="web01" />);
  await act(() => vi.advanceTimersByTimeAsync(0));
  expect(spinner()).toBeNull();

  await act(() => vi.advanceTimersByTimeAsync(12_000));
  expect(getEntityLogs).toHaveBeenCalledTimes(2);
  expect(vi.mocked(getEntityLogs).mock.calls[1].slice(2, 4)).toEqual([true, false]);

  // No quick retry: the next attempt is the regular poll.
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(getEntityLogs).toHaveBeenCalledTimes(2);
  expect(spinner()).toBeNull();
});
