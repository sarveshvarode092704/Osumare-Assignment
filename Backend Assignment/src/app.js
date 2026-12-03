const express = require('express');
const { TaskStore } = require('./store/taskStore');
const { createTasksRouter } = require('./routes/tasks');
const { createAuthRouter } = require('./routes/auth');
const { isAuthEnabled } = require('./middleware/auth');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp({ seed = true } = {}) {
  const app = express();
  const store = new TaskStore({ seed });

  app.locals.store = store;

  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      authEnabled: isAuthEnabled(),
      taskCount: store.tasks.size
    });
  });

  app.use('/auth', createAuthRouter());
  app.use('/tasks', createTasksRouter(store));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp
};
