import { Router } from 'express';
import { z } from 'zod';
import { User } from './user.model.js';
import { ROLES, requireAuth, requireRole } from '../../middlewares/auth.js';
import { IdParamsSchema, ObjectIdSchema, validate } from '../../helpers/validate.js';
import { badRequest, conflict, notFound } from '../../helpers/errors.js';

const PasswordSchema = z
  .string()
  .min(10, 'La contraseña debe tener al menos 10 caracteres')
  .regex(/[A-Za-z]/, 'La contraseña debe incluir letras')
  .regex(/\d/, 'La contraseña debe incluir números');

const CreateUserSchema = z
  .object({
    fullName: z.string().trim().min(3).max(120),
    email: z.email('Correo inválido').toLowerCase(),
    password: PasswordSchema,
    role: z.enum(ROLES),
    ambulatoryId: ObjectIdSchema.optional(),
  })
  .refine((u) => u.role !== 'coordinador_ambulatorio' || u.ambulatoryId, {
    message: 'Un coordinador debe tener un centro asignado',
    path: ['ambulatoryId'],
  });

const UpdateUserSchema = z
  .object({
    fullName: z.string().trim().min(3).max(120).optional(),
    role: z.enum(ROLES).optional(),
    ambulatoryId: ObjectIdSchema.nullable().optional(),
    status: z.boolean().optional(),
    password: PasswordSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'No se envió ningún cambio' });

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/', async (_req, res) => {
  const users = await User.find().sort({ status: -1, createdAt: -1 });
  res.json({ ok: true, data: users.map((u) => u.toPublic()) });
});

router.post('/', validate(CreateUserSchema), async (req, res) => {
  const { password, ...data } = req.valid.body;
  if (await User.exists({ email: data.email })) throw conflict('Ya existe un usuario con ese correo.');
  const user = new User(data);
  await user.setPassword(password);
  await user.save();
  res.status(201).json({ ok: true, data: user.toPublic() });
});

router.patch('/:id', validate(IdParamsSchema, 'params'), validate(UpdateUserSchema), async (req, res) => {
  const { password, ...changes } = req.valid.body;
  const user = await User.findById(req.valid.params.id);
  if (!user) throw notFound('El usuario');
  if (String(user._id) === req.user.id && changes.status === false) {
    throw badRequest('No puedes desactivar tu propia cuenta.');
  }
  Object.assign(user, changes);
  if (password) await user.setPassword(password);
  await user.save();
  res.json({ ok: true, data: user.toPublic() });
});

export default router;
