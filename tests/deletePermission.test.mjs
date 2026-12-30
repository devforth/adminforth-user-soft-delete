import test from 'node:test';
import assert from 'node:assert/strict';
import UserSoftDelete from '../dist/index.js';

// deactivates user 2 as user 1 with the given `delete` permission of the users resource and no `canDeactivate`
async function deactivate(deleteAllowed) {
  const updates = [];
  const users = {
    get: async () => ({ id: 2, is_active: true }),
    asUser: () => users,
    asSystem: () => ({
      update: async (id, values) => {
        updates.push({ id, values });
        return {};
      },
    }),
  };
  const adminforth = {
    config: { auth: { beforeLoginConfirmation: [], adminUserAuthorize: [] } },
    codeInjector: { srcFoldersToSync: {}, allComponentNames: {} },
    resource: () => users,
  };
  const plugin = new UserSoftDelete({ activeFieldName: 'is_active' });
  await plugin.modifyResourceConfig(adminforth, {
    resourceId: 'users',
    columns: [{ name: 'id', primaryKey: true }, { name: 'is_active' }],
    options: { allowedActions: { delete: deleteAllowed } },
  });
  return { result: await plugin.deactivateUser(2, { dbUser: { id: 1 } }), updates };
}

test('delete: false forbids to deactivate users', async () => {
  assert.deepEqual(await deactivate(false), {
    result: { ok: false, error: 'Not allowed to deactivate user' },
    updates: [],
  });
});

test('delete: true allows to deactivate users', async () => {
  assert.deepEqual(await deactivate(true), {
    result: { ok: true },
    updates: [{ id: 2, values: { is_active: false } }],
  });
});
