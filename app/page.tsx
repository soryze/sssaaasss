'use client';

import { createClient } from '@supabase/supabase-js';
import { useState, useEffect } from 'react';
import type { Session } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Task = {
  id: string;
  title?: string;
  job_name?: string;
  created_at: string;
  is_completed?: boolean;
};

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchTasks = async () => {
    if (!session?.user?.id) return;
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTasks(data ?? []);
    } catch (err) {
      console.error('Lỗi khi lấy danh sách công việc:', err);
    }
  };

  useEffect(() => {
    if (session?.user?.id) fetchTasks();
    else setTasks([]);
  }, [session?.user?.id]);

  const handleLogin = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
      });
      if (error) throw error;
    } catch (err) {
      console.error('Lỗi khi đăng nhập:', err);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setSession(null);
      setTasks([]);
    } catch (err) {
      console.error('Lỗi khi đăng xuất:', err);
    }
  };

  const addTask = async () => {
    if (!newTask.trim() || !session?.user?.id) return;

    const { data, error } = await supabase
      .from('tasks')
      .insert([{ job_name: newTask.trim(), user_id: session.user.id }])
      .select();

    if (error) {
      alert('Lỗi Supabase: ' + error.message);
      console.error('Chi tiết:', error);
      return;
    }
    setTasks((prev) => [data[0], ...prev]);
    setNewTask('');
  };

  const deleteTask = async (id: string) => {
    const prev = [...tasks];
    setTasks((prevTasks) => prevTasks.filter((t) => t.id !== id));
    try {
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) throw error;
    } catch (err) {
      console.error('Lỗi khi xóa công việc:', err);
      setTasks(prev);
    }
  };

  const toggleComplete = async (id: string, isCompleted: boolean) => {
    const newValue = !isCompleted;
    const prev = [...tasks];
    setTasks((prevTasks) =>
      prevTasks.map((t) => (t.id === id ? { ...t, is_completed: newValue } : t))
    );
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ is_completed: newValue })
        .eq('id', id);
      if (error) throw error;
    } catch (err) {
      console.error('Lỗi khi cập nhật trạng thái:', err);
      setTasks(prev);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') addTask();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-500 flex items-center justify-center">
        <div className="animate-pulse text-white text-lg">Đang tải...</div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-500 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-10 text-center">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            My Super Tasks
          </h1>
          <p className="text-gray-500 mb-8">
            Đăng nhập để quản lý công việc của bạn
          </p>
          <button
            type="button"
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-white border-2 border-gray-200 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm font-semibold text-gray-700"
          >
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Login with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-500 flex flex-col items-center p-4">
      <header className="w-full max-w-2xl flex items-center justify-between mb-4 px-4 py-3 bg-white/90 backdrop-blur rounded-xl shadow-lg">
        <span className="text-gray-700 font-medium truncate mr-3" title={session.user.email ?? ''}>
          {session.user.email}
        </span>
        <button
          type="button"
          onClick={handleLogout}
          className="px-4 py-2 bg-red-500 text-white text-sm font-semibold rounded-lg hover:bg-red-600 transition-colors shadow-sm flex-shrink-0"
        >
          Logout
        </button>
      </header>

      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-8 text-center">
          My Super Tasks
        </h1>

        <div className="flex gap-3 mb-8">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Nhập công việc mới..."
            className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-blue-500 transition-colors text-gray-700"
          />
          <button
            type="button"
            onClick={addTask}
            className="px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors shadow-md"
          >
            Thêm
          </button>
        </div>

        <div className="space-y-3">
          {[...tasks]
            .sort((a, b) => (a.is_completed ? 1 : 0) - (b.is_completed ? 1 : 0))
            .map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={!!task.is_completed}
                  onChange={() => toggleComplete(task.id, !!task.is_completed)}
                  className="w-5 h-5 rounded border-gray-300 text-blue-500 focus:ring-blue-500 cursor-pointer flex-shrink-0"
                />
                <span
                  className={`font-medium flex-1 ${
                    task.is_completed
                      ? 'line-through text-gray-500 opacity-70'
                      : 'text-gray-800'
                  }`}
                >
                  {task.job_name ?? task.title}
                </span>
                <button
                  type="button"
                  onClick={() => deleteTask(task.id)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  aria-label="Xóa"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    <line x1="10" y1="11" x2="10" y2="17" />
                    <line x1="14" y1="11" x2="14" y2="17" />
                  </svg>
                </button>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
