import React, { useState } from 'react';
import { Plus, Grid, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTasks, useTaskFilters } from '@/hooks/useTasks';
import { TaskKanban } from '@/components/tasks/TaskKanban';
import { TaskForm } from '@/components/tasks/TaskForm';
import { TaskFilters } from '@/components/tasks/TaskFilters';
import { Task } from '@/types/database';

export const Dashboard = () => {
  const { tasks, createTask, updateTask, deleteTask, archiveTask } = useTasks();
  const { filterTasks } = useTaskFilters(tasks);
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('');

  const filteredTasks = filterTasks(searchTerm, statusFilter, priorityFilter, tagFilter);
  const availableTags = Array.from(new Set(tasks.flatMap(task => task.tags)));
  const activeFiltersCount = [statusFilter, priorityFilter, tagFilter].filter(f => f && f !== 'all').length + (searchTerm ? 1 : 0);

  const handleCreateTask = (taskData: any) => {
    createTask(taskData);
  };

  const handleUpdateTask = (taskData: any) => {
    updateTask(taskData);
    setEditingTask(null);
  };

  const handleTaskUpdate = (taskId: string, updates: Partial<Task>) => {
    updateTask({ id: taskId, ...updates });
  };

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setTagFilter('');
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">Manage your tasks and stay productive</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setView(view === 'kanban' ? 'list' : 'kanban')}
          >
            {view === 'kanban' ? <List className="h-4 w-4" /> : <Grid className="h-4 w-4" />}
          </Button>
          <Button onClick={() => setIsTaskFormOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      <TaskFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        priorityFilter={priorityFilter}
        onPriorityFilterChange={setPriorityFilter}
        tagFilter={tagFilter}
        onTagFilterChange={setTagFilter}
        availableTags={availableTags}
        activeFiltersCount={activeFiltersCount}
        onClearFilters={clearFilters}
      />

      {view === 'kanban' && (
        <TaskKanban
          tasks={filteredTasks}
          onTaskUpdate={handleTaskUpdate}
          onTaskEdit={setEditingTask}
          onTaskDelete={deleteTask}
          onTaskArchive={archiveTask}
          onCreateTask={() => setIsTaskFormOpen(true)}
        />
      )}

      <TaskForm
        isOpen={isTaskFormOpen || !!editingTask}
        onClose={() => {
          setIsTaskFormOpen(false);
          setEditingTask(null);
        }}
        onSubmit={editingTask ? handleUpdateTask : handleCreateTask}
        task={editingTask}
      />
    </div>
  );
};