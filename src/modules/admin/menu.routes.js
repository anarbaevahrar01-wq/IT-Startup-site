/**
 * Админка → Меню: категории и позиции выбранного кафе.
 */
import { Router } from 'express';
import { menuRepo } from '#src/modules/menu/menu.repository.js';
import { cafesRepo } from '#src/modules/cafes/cafes.repository.js';
import { uploadImage, uploadedUrl, removeUpload } from '#src/lib/upload.js';
import { validate, text, optionalText, int, checkbox, z } from '#src/lib/validation.js';
import { toId, redirect, flash } from '#src/lib/http.js';

const router = Router();

/** Текущее кафе из ?cafe=ID (по умолчанию — первое). */
async function currentCafe(req) {
  const cafes = await cafesRepo.listAll();
  const id = toId(req.query.cafe ?? req.body?.cafe_id);
  return { cafes, cafe: cafes.find((c) => c.id === id) ?? cafes[0] ?? null };
}

/* ---------- Список ---------- */

router.get('/', async (req, res) => {
  const { cafes, cafe } = await currentCafe(req);
  res.render('admin/menu/index', {
    title: 'Мәзір',
    section: 'menu',
    cafes,
    cafe,
    categories: cafe ? await menuRepo.categories.list(cafe.id) : [],
    items: cafe ? await menuRepo.items.listByCafe(cafe.id) : [],
  });
});

/* ---------- Категории (htmx: ответ — обновлённый блок категорий) ---------- */

async function renderCategories(res, cafe, error = null) {
  res.render('admin/menu/_categories', { cafe, categories: await menuRepo.categories.list(cafe.id), error });
}

router.post('/categories', async (req, res, next) => {
  const cafe = await cafesRepo.findById(toId(req.body.cafe_id));
  if (!cafe) return next();
  const name = String(req.body.name ?? '').trim().slice(0, 60);
  if (!name) return await renderCategories(res, cafe, 'Санат атауын енгізіңіз');
  await menuRepo.categories.create(cafe.id, name);
  await renderCategories(res, cafe);
});

router.delete('/categories/:id', async (req, res, next) => {
  const category = await menuRepo.categories.findById(toId(req.params.id));
  if (!category) return next();
  await menuRepo.categories.remove(category.id); // позиции останутся «без категории»
  await renderCategories(res, await cafesRepo.findById(category.cafe_id));
});

/* ---------- Позиции меню ---------- */

const itemSchema = z.object({
  cafe_id: int({ min: 1 }),
  category_id: z.coerce.number().int().positive().optional().or(z.literal('').transform(() => null)),
  name: text(80, { label: 'Атауы', min: 2 }),
  description: optionalText(300),
  price: int({ min: 0, max: 1_000_000, label: 'Бағасы' }),
  is_available: checkbox(),
  remove_image: checkbox(),
});

/** Категория должна принадлежать тому же кафе, иначе — «без категории». */
const ownCategory = async (categoryId, cafeId) =>
  categoryId && (await menuRepo.categories.findById(categoryId))?.cafe_id === cafeId ? categoryId : null;

async function renderForm(res, { item, cafe, values, errors, status = 200 }) {
  res.status(status).render('admin/menu/form', {
    title: item ? `${item.name} — өңдеу` : 'Жаңа тағам',
    section: 'menu',
    item,
    cafe,
    categories: await menuRepo.categories.list(cafe.id),
    values,
    errors,
  });
}

router.get('/new', async (req, res) => {
  const { cafe } = await currentCafe(req);
  if (!cafe) return redirect(req, res, '/admin/cafes/new');
  await renderForm(res, { item: null, cafe, values: { is_available: true }, errors: null });
});

router.post('/', uploadImage, async (req, res, next) => {
  const cafe = await cafesRepo.findById(toId(req.body.cafe_id));
  if (!cafe) return next();

  const { data, errors } = validate(itemSchema, req.body);
  if (errors || req.uploadError) {
    return await renderForm(res, {
      item: null, cafe, values: req.body, status: 422,
      errors: { ...errors, ...(req.uploadError && { image: req.uploadError }) },
    });
  }

  await menuRepo.items.create({
    ...data,
    category_id: await ownCategory(data.category_id, cafe.id),
    image_url: await uploadedUrl(req.file),
  });
  flash(req, 'success', `«${data.name}» мәзірге қосылды`);
  redirect(req, res, `/admin/menu?cafe=${cafe.id}`);
});

router.get('/:id/edit', async (req, res, next) => {
  const item = await menuRepo.items.findById(toId(req.params.id));
  if (!item) return next();
  await renderForm(res, { item, cafe: await cafesRepo.findById(item.cafe_id), values: item, errors: null });
});

router.post('/:id', uploadImage, async (req, res, next) => {
  const item = await menuRepo.items.findById(toId(req.params.id));
  if (!item) return next();
  const cafe = await cafesRepo.findById(item.cafe_id);

  const { data, errors } = validate(itemSchema, { ...req.body, cafe_id: item.cafe_id });
  if (errors || req.uploadError) {
    return await renderForm(res, {
      item, cafe, values: { ...req.body, image_url: item.image_url }, status: 422,
      errors: { ...errors, ...(req.uploadError && { image: req.uploadError }) },
    });
  }

  // Новое фото заменяет старое; галочка «удалить фото» — убирает его
  let imageUrl = item.image_url;
  if (req.file || data.remove_image) {
    await removeUpload(item.image_url);
    imageUrl = await uploadedUrl(req.file);
  }

  await menuRepo.items.update(item.id, {
    ...data,
    category_id: await ownCategory(data.category_id, item.cafe_id),
    image_url: imageUrl,
  });
  flash(req, 'success', 'Өзгерістер сақталды');
  redirect(req, res, `/admin/menu?cafe=${item.cafe_id}`);
});

/** Быстро скрыть/показать позицию (переключатель в таблице). */
router.post('/:id/toggle', async (req, res, next) => {
  const id = toId(req.params.id);
  if (!await menuRepo.items.findById(id)) return next();
  await menuRepo.items.toggle(id);
  res.render('admin/menu/_item-row', { item: await menuRepo.items.findById(id) });
});

router.delete('/:id', async (req, res, next) => {
  const item = await menuRepo.items.findById(toId(req.params.id));
  if (!item) return next();
  await menuRepo.items.remove(item.id);
  await removeUpload(item.image_url);
  res.send(''); // htmx удалит строку таблицы
});

export default router;
