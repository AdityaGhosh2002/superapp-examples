import { useEffect, useState } from '@lynx-js/react';
import type { MiniAppProps } from '@superapp/framework';
import { useSqlQuery } from '@superapp/framework/miniapp';

import './App.css';

interface Task {
  id: number;
  title: string;
  /** 0 or 1: SQLite has no boolean type. */
  done: number;
  /** A task is rewarded once, even if it is unticked and ticked again. */
  rewarded: number;
}

// The table lives in the database the shell shares between mini-apps, so the
// Progress widget can read it without knowing anything about this mini-app.
const CREATE_TASKS = `
  CREATE TABLE IF NOT EXISTS tasks (
    id       INTEGER PRIMARY KEY,
    title    TEXT    NOT NULL,
    done     INTEGER NOT NULL DEFAULT 0,
    rewarded INTEGER NOT NULL DEFAULT 0
  )`;

/** Tasks is route-only: it always renders as a full page. */
export function App(props: MiniAppProps) {
  const { host } = props;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let current = true;
    // One transaction: create the table, and give a new one its first task.
    host.sql
      .batch([
        { sql: CREATE_TASKS },
        {
          sql: `INSERT INTO tasks (title)
                SELECT 'Task 1' WHERE NOT EXISTS (SELECT 1 FROM tasks)`,
        },
      ])
      .then(() => current && setReady(true));
    return () => {
      current = false;
    };
  }, [host]);

  return ready ? <TaskList {...props} /> : null;
}

function TaskList({ host }: MiniAppProps) {
  // The list is a live query: it re-runs after every write below.
  const { rows: tasks } = useSqlQuery<Task>(
    host,
    'SELECT id, title, done, rewarded FROM tasks ORDER BY id',
  );

  const addTask = () =>
    host.sql.run('INSERT INTO tasks (title) VALUES (?)', [
      `Task ${tasks.length + 1}`,
    ]);

  const toggle = async (task: Task) => {
    const firstCompletion = !task.done && !task.rewarded;
    await host.sql.run(
      'UPDATE tasks SET done = ?, rewarded = ? WHERE id = ?',
      [task.done ? 0 : 1, task.rewarded || !task.done ? 1 : 0, task.id],
    );
    if (firstCompletion) {
      // Event bus: Tasks knows nothing about Wallet, it only announces this.
      host.events.emit('tasks:completed', { title: task.title });
      // Host service: the shell decides how the message looks.
      host.toast(`${task.title} done: $1 added to your wallet`);
    }
  };

  const remaining = tasks.filter((task) => !task.done).length;

  return (
    <scroll-view className="Tasks" scroll-orientation="vertical">
      <text className="Tasks__summary">
        {remaining} of {tasks.length} remaining. Each completed task earns $1.
      </text>

      {tasks.map((task) => (
        <view key={task.id} className="Task" bindtap={() => void toggle(task)}>
          <view className={task.done ? 'Task__box Task__box--done' : 'Task__box'} />
          <text className={task.done ? 'Task__title Task__title--done' : 'Task__title'}>
            {task.title}
          </text>
        </view>
      ))}

      <view className="Tasks__add" bindtap={() => void addTask()}>
        <text className="Tasks__addText">Add task</text>
      </view>
    </scroll-view>
  );
}
