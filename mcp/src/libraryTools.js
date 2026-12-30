// Questions about what is written and kept: notes, pages and the records as stored.

import { MAX_ROWS, cap, matches, number, object, safeId, text } from './schema.js';

/**
 * What the raw-records tool may open. The collections of sign-in (fingerprints, device and guest codes, approvals) and
 * the bot's own mail records are deliberately not here.
 */
const COLLECTIONS = ['dashboard', 'work_projects', 'work_projects_private', 'work_tasks', 'work_sprints', 'work_notes', 'claude_trash', 'note_edit_requests', 'activity_log', 'members', 'guest_profiles', 'system'];

// audit-disable-line fn-size — the tools declared one after another, each read on its own
export function libraryTools(source) {
  return [
    {
      name: 'haus_notes',
      description: "The notes and Hamed's pages (titles only; open one with haus_note). A page (kind 'page') can sit inside another (parentId).",
      inputSchema: object({ search: text('Part of a title or of the text'), project: text('Part of a project name') }),
      run: async ({ search, project } = {}) => {
        const [notes, projects] = await Promise.all([source.list('work_notes'), source.list('work_projects')]);
        const nameOf = (id) => projects.find((p) => p.id === id)?.name ?? null;
        return notes
          .filter((n) => (!search || matches(n.title, search) || matches(n.markdown, search)) && (!project || matches(nameOf(n.projectId), project)))
          .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
          .slice(0, MAX_ROWS)
          .map((n) => ({ id: n.id, kind: n.kind === 'page' ? 'page' : 'note', title: n.title, project: nameOf(n.projectId), ...(n.kind === 'page' ? { parentId: n.parentId ?? null } : {}), updatedAt: n.updatedAt }));
      },
    },
    {
      name: 'haus_note',
      description: "One note's or page's text, as Markdown.",
      inputSchema: object({ id: text('From haus_notes') }, ['id']),
      run: async ({ id } = {}) => {
        const note = (await source.list('work_notes')).find((n) => n.id === id);
        if (!note) throw new Error('There is no such note');
        return { id: note.id, title: note.title, markdown: note.markdown, updatedAt: note.updatedAt };
      },
    },
    {
      name: 'haus_records',
      description: `Anything else Haus keeps, as stored. Without "key" it lists the ids in a collection. Collections: ${COLLECTIONS.join(', ')}. In "dashboard" each id is one value (water, focus, journal, finance, blocks…). "activity_log" is what guests did. A guest's own water and focus are in "guest_data" with their uid as "key".`,
      inputSchema: object({ collection: { type: 'string', enum: [...COLLECTIONS, 'guest_data'] }, key: text('A document id'), limit: number('For activity_log: how many of the latest, 50 by default') }, ['collection']),
      run: async ({ collection, key, limit } = {}) => {
        if (collection === 'guest_data') return source.list(`users/${safeId(key)}/data`);
        if (!COLLECTIONS.includes(collection)) throw new Error('That collection cannot be read');
        if (collection === 'activity_log') return source.latest(collection, 'at', cap(limit, 50));
        const documents = await source.list(collection);
        if (!key) return documents.map((d) => d.id);
        const found = documents.find((d) => d.id === key);
        if (!found) throw new Error('There is no such record');
        return found;
      },
    },
  ];
}
