import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import * as projectController from '../controllers/project.controller.js';
import * as reviewController from '../controllers/review.controller.js';
import * as dashboardController from '../controllers/dashboard.controller.js';
import { auth } from '../middleware/auth.js';
import { validate, registerSchema, loginSchema, projectCreateSchema, projectUpdateSchema, idParamSchema, reviewCreateSchema, reviewListQuerySchema } from '../middleware/validate.js';
import { authLimiter, reviewLimiter } from '../middleware/rateLimit.js';

const router = Router();

// ---- Auth ----
const authRouter = Router();
authRouter.post('/register', authLimiter, validate(registerSchema), authController.register);
authRouter.post('/login', authLimiter, validate(loginSchema), authController.login);
authRouter.get('/me', auth, authController.me);

// ---- Projects ----
const projectRouter = Router();
projectRouter.use(auth);
projectRouter.route('/')
  .get(projectController.list)
  .post(validate(projectCreateSchema), projectController.create);
projectRouter.route('/:id')
  .get(validate(idParamSchema), projectController.getById)
  .put(validate(projectUpdateSchema), projectController.update)
  .delete(validate(idParamSchema), projectController.remove);

// ---- Reviews ----
const reviewRouter = Router();
reviewRouter.use(auth);
reviewRouter.route('/')
  .get(validate(reviewListQuerySchema), reviewController.list)
  .post(reviewLimiter, validate(reviewCreateSchema), reviewController.create);
reviewRouter.route('/:id')
  .get(validate(idParamSchema), reviewController.getById)
  .delete(validate(idParamSchema), reviewController.remove);

// ---- Dashboard ----
const dashboardRouter = Router();
dashboardRouter.get('/stats', auth, dashboardController.stats);

router.use('/auth', authRouter);
router.use('/projects', projectRouter);
router.use('/reviews', reviewRouter);
router.use('/dashboard', dashboardRouter);

export default router;
