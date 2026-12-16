import { Router } from 'express';
import {
    getWorkflows,
    getWorkflow,
    createWorkflow,
    updateWorkflow,
    deleteWorkflow,
    startWorkflow,
} from '../controllers/workflow.controller';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { createWorkflowSchema, updateWorkflowSchema, paginationSchema } from '../validators';
import { validateQuery } from '../middlewares/validate';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', validateQuery(paginationSchema), getWorkflows);
router.get('/:id', getWorkflow);
router.post('/', validate(createWorkflowSchema), createWorkflow);
router.put('/:id', validate(updateWorkflowSchema), updateWorkflow);
router.delete('/:id', deleteWorkflow);
router.post('/:id/start', startWorkflow);

export default router;