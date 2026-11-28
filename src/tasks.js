let tasks = [
  {
    id: 1,
    title: "Learn Docker",
    description: "Understand Docker containers",
    status: "In Progress",
  },
  {
    id: 2,
    title: "Create Jenkins Pipeline",
    description: "Automate the CI/CD process",
    status: "To Do",
  },
];

function getTasks() {
  return tasks;
}

function addTask(title, description) {
  const task = {
    id: Date.now(),
    title,
    description,
    status: "To Do",
  };

  tasks.push(task);
  return task;
}

function updateTask(id, data) {
  const task = tasks.find((t) => t.id === Number(id));

  if (!task) return null;

  task.title = data.title ?? task.title;
  task.description = data.description ?? task.description;
  task.status = data.status ?? task.status;

  return task;
}

function deleteTask(id) {
  const initialLength = tasks.length;

  tasks = tasks.filter((t) => t.id !== Number(id));

  return tasks.length < initialLength;
}

module.exports = {
  getTasks,
  addTask,
  updateTask,
  deleteTask,
};
