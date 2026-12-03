// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeProject, normalizeTask } from '@/domain/work/sharing';
import { dayKey } from '@/domain/work/tasks';

const today = dayKey(new Date());
const at = (hour: number) => { const d = new Date(); d.setHours(hour, 0, 0, 0); return d.toISOString(); };

const projects = [normalizeProject({ id: 'late', name: 'Portfolio', status: 'active' }), normalizeProject({ id: 'early', name: 'Exit', status: 'active' })];
const tasks = [
  normalizeTask({ id: 'a', no: 1, title: 'Evening task', projectIds: ['late'], date: today, priority: 'high' }),
  normalizeTask({ id: 'b', no: 2, title: 'Morning task', projectIds: ['early'], date: today }),
];
const work = {
  role: 'owner' as 'owner' | 'guest', guestUid: null as string | null, me: 'owner', ready: true, projects, tasks, notes: [], privates: {},
  canEditTask: () => true, canDeleteTask: () => true, isProjectAdmin: () => false, toggleTaskDone: vi.fn(), setTaskStatus: vi.fn(), updateTask: vi.fn(), addTask: vi.fn(async () => 'new'), removeTask: vi.fn(),
  addProject: vi.fn(), updateProject: vi.fn(), setSharing: vi.fn(), setClient: vi.fn(), removeProject: vi.fn(),
};
const blocks = {
  calendar: {
    blocks: [
      { id: '1', title: 'Rakeeen', start: at(5), end: at(6) },
      { id: '2', title: 'Rakeeen', start: at(22), end: at(23) },
    ],
    fetchedAt: new Date().toISOString(),
  },
  links: { tasks: { a: { id: '2', day: today, title: 'Rakeeen' }, b: { id: '1', day: today, title: 'Rakeeen' } } },
  ready: true, setTaskBlock: vi.fn(),
};
// Choices are kept with the account (data/usePreference); here, in this browser's storage, as they were before.
vi.mock('@/data/usePreference', async () => ({ usePreference: (await import('@/lib/useStoredState')).useStoredState }));
vi.mock('@/data/useWork', () => ({ useWork: () => work, useWorkOptional: () => work, useComments: () => ({ comments: [], add: vi.fn(), remove: vi.fn() }) }));
vi.mock('@/data/useMembers', () => ({ useGuests: () => ({ guests: [], error: '', invite: vi.fn(), setActive: vi.fn(), remove: vi.fn() }) }));
vi.mock('@/data/useBlocks', () => ({ useBlocks: (enabled: boolean) => (enabled ? blocks : { ...blocks, calendar: { blocks: [], fetchedAt: null }, links: { tasks: {} } }) }));

import { WorkHub } from '@/features/work/WorkHub';

const titles = () => screen.getAllByText(/Morning task|Evening task/).map((e) => e.textContent);
const renderHub = () => render(<WorkHub navigate={vi.fn()} author="Hamed" />);

beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); work.role = 'owner'; work.guestUid = null; });

describe('tasks and calendar blocks', () => {
  it('lists a day in the order of its blocks, each task saying which', () => {
    localStorage.setItem('work_hub_day', '"today"');
    renderHub();
    expect(titles()).toEqual(['Morning task', 'Evening task']);
    // One small mark at the end of each row; the block's name and hours are its words, not text on the row.
    const marks = screen.getAllByRole('img', { name: /Rakeeen/ });
    expect(marks.map((m) => m.getAttribute('aria-label')).join(' | ')).toMatch(/5 AM – 6 AM.*10 PM – 11 PM/);
    expect(screen.queryByText('Rakeeen')).toBeNull();
  });

  it('leaves the usual order for a list that is not of one day', () => {
    renderHub();
    expect(titles()).toEqual(['Evening task', 'Morning task']);
    expect(screen.queryByRole('img', { name: /Rakeeen/ })).toBeNull();
  });

  it('offers the day\'s blocks with their hours, and keeps the choice apart from the task', async () => {
    renderHub();
    await userEvent.click(screen.getByText('Morning task'));
    await userEvent.click(screen.getByRole('button', { name: 'Block' }));
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['No block', '5 AM – 6 AM · Rakeeen', '10 PM – 11 PM · Rakeeen']);
    await userEvent.click(screen.getByRole('option', { name: '10 PM – 11 PM · Rakeeen' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(blocks.setTaskBlock).toHaveBeenCalledWith('b', blocks.calendar.blocks[1]));
    expect(JSON.stringify(work.updateTask.mock.calls)).not.toContain('Rakeeen');
  });

  it('takes a task out of its block', async () => {
    renderHub();
    await userEvent.click(screen.getByText('Morning task'));
    await userEvent.click(screen.getByRole('button', { name: 'Block' }));
    await userEvent.click(screen.getByRole('option', { name: 'No block' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(blocks.setTaskBlock).toHaveBeenCalledWith('b', null));
  });

  it('does not touch the saved block when the field was not used', async () => {
    renderHub();
    await userEvent.click(screen.getByText('Morning task'));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(work.updateTask).toHaveBeenCalled());
    expect(blocks.setTaskBlock).not.toHaveBeenCalled();
  });

  it('shows a guest nothing of the blocks', async () => {
    work.role = 'guest'; work.guestUid = 'g1';
    localStorage.setItem('work_hub_day', '"today"');
    localStorage.setItem('work_whose', '"all"');
    renderHub();
    expect(screen.queryByRole('img', { name: /Rakeeen/ })).toBeNull();
    await userEvent.click(screen.getByText('Morning task'));
    expect(screen.queryByRole('button', { name: 'Block' })).toBeNull();
  });
});
