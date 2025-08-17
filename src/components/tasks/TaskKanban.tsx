import React, { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Task, TaskStatus } from '@/types/database';
import { TaskCard } from './TaskCard';
import { SortableTaskCard } from './SortableTaskCard';

interface TaskKanbanProps {
  tasks: Task[];
  onTaskUpdate: (taskId: string, updates: Partial<Task>) => void;
  onTaskEdit: (task: Task) => void;
  onTaskDelete: (taskId: string) => void;
  onTaskArchive: (taskId: string) => void;
  onCreateTask: () => void;
}

const columns: { id: TaskStatus; title: string; color: string }[] = [
  { id: 'pending', title: 'To Do', color: 'bg-slate-100 dark:bg-slate-800' },
  { id: 'in-progress', title: 'In Progress', color: 'bg-blue-100 dark:bg-blue-900/20' },
  { id: 'completed', title: 'Done', color: 'bg-green-100 dark:bg-green-900/20' },
];

export const TaskKanban: React.FC<TaskKanbanProps> = ({
  tasks,
  onTaskUpdate,
  onTaskEdit,
  onTaskDelete,
  onTaskArchive,
  onCreateTask
}) => {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 3,
      },
    })
  );

  const getTasksByStatus = (status: TaskStatus) => {
    return tasks.filter(task => task.status === status);
  };

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const task = tasks.find(t => t.id === active.id);
    setActiveTask(task || null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeTask = tasks.find(t => t.id === active.id);
    if (!activeTask) return;

    // Check if dropped on a column
    const targetColumn = columns.find(col => col.id === over.id);
    if (targetColumn && activeTask.status !== targetColumn.id) {
      onTaskUpdate(activeTask.id, { status: targetColumn.id });
      return;
    }

    // Handle reordering within the same column
    const overTask = tasks.find(t => t.id === over.id);
    if (overTask && activeTask.status === overTask.status) {
      // Handle reordering logic here if needed
      // For now, we just update the status if different
    }
  };

  const handleStatusChange = (taskId: string, status: TaskStatus) => {
    onTaskUpdate(taskId, { status });
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-6 h-full overflow-x-auto pb-6">
        {columns.map((column) => {
          const columnTasks = getTasksByStatus(column.id);
          
          return (
            <div key={column.id} className="flex-1 min-w-[300px]">
              <Card className={`h-full ${column.color}`}>
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base">{column.title}</CardTitle>
                      <Badge variant="secondary" className="text-xs">
                        {columnTasks.length}
                      </Badge>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={onCreateTask}
                      className="h-8 w-8 p-0"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                
                <CardContent className="pt-0 space-y-3 max-h-[calc(100vh-200px)] overflow-y-auto">
                  <SortableContext
                    items={columnTasks.map(task => task.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {columnTasks.map((task) => (
                      <SortableTaskCard
                        key={task.id}
                        task={task}
                        onEdit={onTaskEdit}
                        onDelete={onTaskDelete}
                        onArchive={onTaskArchive}
                        onStatusChange={handleStatusChange}
                      />
                    ))}
                  </SortableContext>
                  
                  {/* Drop zone for empty columns */}
                  {columnTasks.length === 0 && (
                    <div className="h-32 border-2 border-dashed border-muted-foreground/25 rounded-lg flex items-center justify-center text-muted-foreground text-sm">
                      Drop tasks here
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          );
        })}
      </div>

      <DragOverlay>
        {activeTask && (
          <div className="rotate-3 opacity-90">
            <TaskCard
              task={activeTask}
              onEdit={() => {}}
              onDelete={() => {}}
              onArchive={() => {}}
              onStatusChange={() => {}}
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
};