/**
 * Админка → Пользователи: список, смена роли, удаление.
 * Нельзя понизить или удалить самого себя — чтобы не потерять доступ.
 */
import { Router } from 'express';
import { usersRepo } from '#src/modules/auth/users.repository.js';
import { toId } from '#src/lib/http.js';

const router = Router();

router.get('/', async (req, res) => {
  res.render('admin/users/index', { title: 'Пайдаланушылар', section: 'users', users: await usersRepo.list() });
});

/** Найти пользователя, которого можно менять (не текущего админа). */
async function editableUser(req) {
  const user = await usersRepo.findById(toId(req.params.id));
  return user && user.id !== req.user.id ? user : null;
}

router.post('/:id/role', async (req, res) => {
  const user = await editableUser(req);
  // В интерфейсе кнопки для себя нет — это защита на стороне сервера
  if (!user) return res.status(400).end();

  await usersRepo.setRole(user.id, user.role === 'admin' ? 'customer' : 'admin');
  const updated = (await usersRepo.list()).find((u) => u.id === user.id);
  res.render('admin/users/_row', { user: updated });
});

router.delete('/:id', async (req, res) => {
  const user = await editableUser(req);
  if (!user) return res.status(400).end();
  await usersRepo.remove(user.id);
  res.send('');
});

export default router;
