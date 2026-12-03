const express = require('express');
const { AppError } = require('../middleware/errorHandler');
const { authenticate, authorize } = require('../middleware/auth');
const {
  parseTaskId,
  validateTaskBody,
  validateListQuery
} = require('../middleware/validateTask');

function createTasksRouter(store) {
  const router = express.Router();

  router.get('/', authenticate, validateListQuery, (req, res) => {
    const result = store.list(req.listOptions);
    res.status(200).json(result);
  });

  router.get('/:id', authenticate, parseTaskId, (req, res, next) => {
    const task = store.getById(req.taskId);
    if (!task) {
      return next(new AppError(404, `Task with ID ${req.taskId} not found`));
    }
    return res.status(200).json({ data: task });
  });

  router.post(
    '/',
    authenticate,
    authorize('user', 'admin'),
    validateTaskBody,
    (req, res) => {
      const task = store.create(req.validatedTask);
      res.status(201).json({ data: task });
    }
  );

  router.put(
    '/:id',
    authenticate,
    authorize('user', 'admin'),
    parseTaskId,
    validateTaskBody,
    (req, res, next) => {
      const updated = store.update(req.taskId, req.validatedTask);
      if (!updated) {
        return next(new AppError(404, `Task with ID ${req.taskId} not found`));
      }
      return res.status(200).json({ data: updated });
    }
  );

  router.delete(
    '/:id',
    authenticate,
    authorize('admin'),
    parseTaskId,
    (req, res, next) => {
      const deleted = store.remove(req.taskId);
      if (!deleted) {
        return next(new AppError(404, `Task with ID ${req.taskId} not found`));
      }
      return res.status(200).json({
        message: 'Task deleted',
        data: deleted
      });
    }
  );

  return router;
}

module.exports = {
  createTasksRouter
};
