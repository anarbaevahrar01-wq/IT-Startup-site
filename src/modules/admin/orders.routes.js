/**
 * Админка → Заказы: список с фильтрами и автообновлением,
 * карточка заказа, смена статуса.
 */
import { Router } from 'express';
import { ordersRepo } from '#src/modules/orders/orders.repository.js';
import { cafesRepo } from '#src/modules/cafes/cafes.repository.js';
import { STATUS_KEYS } from '#src/modules/orders/order-status.js';
import { toId, redirect, flash } from '#src/lib/http.js';

const router = Router();

/** Фильтры из query-строки (?status=new&cafe=1&q=АБВ). */
function readFilters(query) {
  const status = query.status === 'all' || STATUS_KEYS.includes(query.status) ? query.status : 'active';
  return {
    status,
    cafeId: toId(query.cafe),
    search: String(query.q ?? '').trim().slice(0, 40),
  };
}

const listOrders = async (filters) =>
  await ordersRepo.list({ ...filters, status: filters.status === 'all' ? null : filters.status });

router.get('/', async (req, res) => {
  const filters = readFilters(req.query);
  res.render('admin/orders/index', {
    title: 'Тапсырыстар',
    section: 'orders',
    filters,
    orders: await listOrders(filters),
    cafes: await cafesRepo.listAll(),
    counts: (await ordersRepo.stats()).counts,
  });
});

/** Только строки таблицы — для автообновления через htmx. */
router.get('/rows', async (req, res) => {
  res.render('admin/orders/_rows', { orders: await listOrders(readFilters(req.query)) });
});

router.get('/:id', async (req, res, next) => {
  const order = await ordersRepo.findById(toId(req.params.id));
  if (!order) return next();
  res.render('admin/orders/show', {
    title: `Тапсырыс ${order.code}`,
    section: 'orders',
    order,
    items: await ordersRepo.items(order.id),
  });
});

/**
 * Смена статуса. Из таблицы (htmx) возвращаем обновлённую строку,
 * со страницы заказа — перенаправляем обратно.
 */
router.post('/:id/status', async (req, res, next) => {
  const order = await ordersRepo.findById(toId(req.params.id));
  if (!order) return next();
  if (!STATUS_KEYS.includes(req.body.status)) return res.status(400).end();

  await ordersRepo.updateStatus(order.id, req.body.status);

  if (req.body.from === 'row') {
    return res.render('admin/orders/_row', { order: await ordersRepo.findById(order.id) });
  }
  flash(req, 'success', 'Мәртебе жаңартылды');
  redirect(req, res, `/admin/orders/${order.id}`);
});

export default router;
