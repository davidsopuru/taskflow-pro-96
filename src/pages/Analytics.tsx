import React from 'react';
import { BarChart3, TrendingUp, Clock, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useTasks } from '@/hooks/useTasks';
import { useWorkspaces } from '@/hooks/useWorkspaces';

export const Analytics = () => {
  const { tasks } = useTasks();
  const { workspaces } = useWorkspaces();

  // Calculate analytics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(task => task.status === 'completed').length;
  const inProgressTasks = tasks.filter(task => task.status === 'in-progress').length;
  const pendingTasks = tasks.filter(task => task.status === 'pending').length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const highPriorityTasks = tasks.filter(task => task.priority === 'high').length;
  const mediumPriorityTasks = tasks.filter(task => task.priority === 'medium').length;
  const lowPriorityTasks = tasks.filter(task => task.priority === 'low').length;

  const overdueTasks = tasks.filter(task => {
    if (!task.due_date || task.status === 'completed') return false;
    return new Date(task.due_date) < new Date();
  }).length;

  const totalEstimatedHours = tasks.reduce((sum, task) => sum + (task.estimated_hours || 0), 0);
  const totalActualHours = tasks.reduce((sum, task) => sum + (task.actual_hours || 0), 0);

  // Task distribution by workspace
  const workspaceTaskCounts = workspaces.map(workspace => ({
    name: workspace.name,
    count: tasks.filter(task => task.workspace_id === workspace.id).length
  }));

  // Recent activity (last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentTasks = tasks.filter(task => new Date(task.created_at) >= sevenDaysAgo);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Analytics</h1>
          <p className="text-muted-foreground">Track your productivity and task performance</p>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTasks}</div>
            <p className="text-xs text-muted-foreground">
              {recentTasks.length} created this week
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completionRate}%</div>
            <div className="mt-2">
              <Progress value={completionRate} className="h-2" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{overdueTasks}</div>
            <p className="text-xs text-muted-foreground">
              Need immediate attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Time Efficiency</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalEstimatedHours > 0 ? Math.round((totalEstimatedHours / totalActualHours) * 100) : 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              Estimated vs actual time
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Task Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Task Status Distribution</CardTitle>
            <CardDescription>Current status of all tasks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                <span className="text-sm">Completed</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{completedTasks}</span>
                <Badge variant="secondary">{totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0}%</Badge>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                <span className="text-sm">In Progress</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{inProgressTasks}</span>
                <Badge variant="secondary">{totalTasks > 0 ? Math.round((inProgressTasks / totalTasks) * 100) : 0}%</Badge>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gray-500"></div>
                <span className="text-sm">Pending</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{pendingTasks}</span>
                <Badge variant="secondary">{totalTasks > 0 ? Math.round((pendingTasks / totalTasks) * 100) : 0}%</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Priority Distribution</CardTitle>
            <CardDescription>Tasks by priority level</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                <span className="text-sm">High Priority</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{highPriorityTasks}</span>
                <Badge variant="destructive">{totalTasks > 0 ? Math.round((highPriorityTasks / totalTasks) * 100) : 0}%</Badge>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                <span className="text-sm">Medium Priority</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{mediumPriorityTasks}</span>
                <Badge variant="secondary">{totalTasks > 0 ? Math.round((mediumPriorityTasks / totalTasks) * 100) : 0}%</Badge>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                <span className="text-sm">Low Priority</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{lowPriorityTasks}</span>
                <Badge variant="secondary">{totalTasks > 0 ? Math.round((lowPriorityTasks / totalTasks) * 100) : 0}%</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Workspace Performance */}
      {workspaces.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Workspace Performance</CardTitle>
            <CardDescription>Task distribution across workspaces</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {workspaceTaskCounts.map(workspace => (
                <div key={workspace.name} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{workspace.name}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-muted rounded-full h-2">
                      <div 
                        className="bg-primary h-2 rounded-full" 
                        style={{ 
                          width: `${totalTasks > 0 ? (workspace.count / totalTasks) * 100 : 0}%` 
                        }}
                      ></div>
                    </div>
                    <span className="text-sm text-muted-foreground w-8">{workspace.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Time Tracking */}
      <Card>
        <CardHeader>
          <CardTitle>Time Tracking Summary</CardTitle>
          <CardDescription>Estimated vs actual hours spent</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Estimated Hours</span>
                <span className="text-2xl font-bold">{totalEstimatedHours}h</span>
              </div>
              <Progress value={100} className="h-2" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Actual Hours</span>
                <span className="text-2xl font-bold">{totalActualHours}h</span>
              </div>
              <Progress 
                value={totalEstimatedHours > 0 ? (totalActualHours / totalEstimatedHours) * 100 : 0} 
                className="h-2" 
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};