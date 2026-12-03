const { AppError } = require('./errorHandler');

const VALID_STATUSES = ['pending', 'in_progress', 'completed'];
const VALID_PRIORITIES = ['low', 'medium', 'high'];
const VALID_SORT_FIELDS = ['id', 'title', 'status', 'priority', 'createdAt', 'updatedAt'];
const VALID_ORDERS = ['asc', 'desc'];

function parseTaskId(req, res, next) {
  const raw = req.params.id;
  if (!/^\d+$/.test(raw)) {
    return next(new AppError(400, 'Task ID must be a positive integer'));
  }

  const id = Number.parseInt(raw, 10);
  if (id <= 0) {
    return next(new AppError(400, 'Task ID must be a positive integer'));
  }

  req.taskId = id;
  return next();
}

function validateTaskBody(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return next(new AppError(400, 'Request body must be a JSON object'));
  }

  const errors = [];
  const { title, description, status, priority } = body;

  if (typeof title !== 'string' || title.trim().length === 0) {
    errors.push({ field: 'title', message: 'title is required and must be a non-empty string' });
  } else if (title.trim().length > 120) {
    errors.push({ field: 'title', message: 'title must be 120 characters or fewer' });
  }

  if (typeof description !== 'string' || description.trim().length === 0) {
    errors.push({
      field: 'description',
      message: 'description is required and must be a non-empty string'
    });
  } else if (description.trim().length > 1000) {
    errors.push({ field: 'description', message: 'description must be 1000 characters or fewer' });
  }

  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push({
      field: 'status',
      message: `status must be one of: ${VALID_STATUSES.join(', ')}`
    });
  }

  if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
    errors.push({
      field: 'priority',
      message: `priority must be one of: ${VALID_PRIORITIES.join(', ')}`
    });
  }

  if (errors.length > 0) {
    return next(new AppError(400, 'Validation failed', errors));
  }

  req.validatedTask = {
    title: title.trim(),
    description: description.trim(),
    status,
    priority
  };
  return next();
}

function validateListQuery(req, res, next) {
  const errors = [];
  const { status, priority, search, sortBy = 'id', order = 'asc', page = '1', limit = '10' } =
    req.query;

  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push({
      field: 'status',
      message: `status must be one of: ${VALID_STATUSES.join(', ')}`
    });
  }

  if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
    errors.push({
      field: 'priority',
      message: `priority must be one of: ${VALID_PRIORITIES.join(', ')}`
    });
  }

  if (!VALID_SORT_FIELDS.includes(sortBy)) {
    errors.push({
      field: 'sortBy',
      message: `sortBy must be one of: ${VALID_SORT_FIELDS.join(', ')}`
    });
  }

  if (!VALID_ORDERS.includes(order)) {
    errors.push({
      field: 'order',
      message: `order must be one of: ${VALID_ORDERS.join(', ')}`
    });
  }

  const parsedPage = Number.parseInt(page, 10);
  if (!/^\d+$/.test(String(page)) || parsedPage < 1) {
    errors.push({ field: 'page', message: 'page must be a positive integer' });
  }

  const parsedLimit = Number.parseInt(limit, 10);
  if (!/^\d+$/.test(String(limit)) || parsedLimit < 1 || parsedLimit > 100) {
    errors.push({ field: 'limit', message: 'limit must be an integer between 1 and 100' });
  }

  if (errors.length > 0) {
    return next(new AppError(400, 'Invalid query parameters', errors));
  }

  req.listOptions = {
    status,
    priority,
    search: typeof search === 'string' && search.trim() ? search.trim() : undefined,
    sortBy,
    order,
    page: parsedPage,
    limit: parsedLimit
  };

  return next();
}

module.exports = {
  VALID_STATUSES,
  VALID_PRIORITIES,
  parseTaskId,
  validateTaskBody,
  validateListQuery
};
