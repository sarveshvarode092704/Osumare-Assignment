const PRIORITY_RANK = {
  low: 1,
  medium: 2,
  high: 3
};

const STATUS_RANK = {
  pending: 1,
  in_progress: 2,
  completed: 3
};

class TaskStore {
  constructor({ seed = true } = {}) {
    this.tasks = new Map();
    this.nextId = 1;

    if (seed) {
      this.seedDefaults();
    }
  }

  seedDefaults() {
    const defaults = [
      {
        title: 'Finalize API endpoint specifications',
        description: 'Review request payloads, validation rules, and status codes for v1.',
        status: 'completed',
        priority: 'high'
      },
      {
        title: 'Add pagination and filtering tests',
        description: 'Verify query combinations for status, priority, search, and page bounds.',
        status: 'in_progress',
        priority: 'medium'
      },
      {
        title: 'Prepare deployment checklist',
        description: 'Document environment variables and startup commands for staging.',
        status: 'pending',
        priority: 'low'
      }
    ];

    for (const item of defaults) {
      this.create(item);
    }
  }

  reset({ seed = false } = {}) {
    this.tasks.clear();
    this.nextId = 1;
    if (seed) {
      this.seedDefaults();
    }
  }

  list({
    status,
    priority,
    search,
    sortBy = 'id',
    order = 'asc',
    page = 1,
    limit = 10
  } = {}) {
    let items = Array.from(this.tasks.values());

    if (status) {
      items = items.filter((task) => task.status === status);
    }

    if (priority) {
      items = items.filter((task) => task.priority === priority);
    }

    if (search) {
      const needle = search.toLowerCase();
      items = items.filter(
        (task) =>
          task.title.toLowerCase().includes(needle) ||
          task.description.toLowerCase().includes(needle)
      );
    }

    const direction = order === 'desc' ? -1 : 1;

    items.sort((a, b) => {
      if (sortBy === 'priority') {
        return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * direction;
      }
      if (sortBy === 'status') {
        return (STATUS_RANK[a.status] - STATUS_RANK[b.status]) * direction;
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title) * direction;
      }
      if (sortBy === 'createdAt' || sortBy === 'updatedAt') {
        return (Date.parse(a[sortBy]) - Date.parse(b[sortBy])) * direction;
      }
      return (a.id - b.id) * direction;
    });

    const total = items.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const offset = (page - 1) * limit;
    const data = items.slice(offset, offset + limit);

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages
      }
    };
  }

  getById(id) {
    return this.tasks.get(id) || null;
  }

  create({ title, description, status = 'pending', priority = 'medium' }) {
    const now = new Date().toISOString();
    const task = {
      id: this.nextId++,
      title,
      description,
      status,
      priority,
      createdAt: now,
      updatedAt: now
    };
    this.tasks.set(task.id, task);
    return task;
  }

  update(id, { title, description, status, priority }) {
    const existing = this.tasks.get(id);
    if (!existing) {
      return null;
    }

    const updated = {
      ...existing,
      title,
      description,
      status: status !== undefined ? status : existing.status,
      priority: priority !== undefined ? priority : existing.priority,
      updatedAt: new Date().toISOString()
    };

    this.tasks.set(id, updated);
    return updated;
  }

  remove(id) {
    const existing = this.tasks.get(id);
    if (!existing) {
      return null;
    }
    this.tasks.delete(id);
    return existing;
  }
}

module.exports = {
  TaskStore
};
