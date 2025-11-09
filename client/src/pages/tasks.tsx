import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Plus, Trash2, CheckCircle2, Circle, CalendarIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/date-utils";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface Task {
  id: string;
  teacherId: string;
  teacherName: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in_progress' | 'completed';
  deadline: string;
  createdAt: string;
}

interface Teacher {
  id: string;
  name: string;
}

export default function Tasks() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed'>('all');
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [deletionReason, setDeletionReason] = useState("");
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);
  const [completionReason, setCompletionReason] = useState("");
  const [taskToComplete, setTaskToComplete] = useState<Task | null>(null);
  
  const [formData, setFormData] = useState({
    teacherId: "",
    title: "",
    description: "",
    priority: "medium" as 'low' | 'medium' | 'high',
    deadline: undefined as Date | undefined,
  });

  const { data: user } = useQuery<{ role: string; username: string }>({
    queryKey: ['/api/auth/me'],
  });

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ['/api/tasks'],
  });

  const { data: teachers = [] } = useQuery<Teacher[]>({
    queryKey: ['/api/teachers'],
  });

  const createTaskMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/tasks", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tasks'] });
      toast({
        title: "Успех",
        description: "Задачата е създадена успешно",
      });
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Грешка при създаване на задача",
        variant: "destructive",
      });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await apiRequest("PATCH", `/api/tasks/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tasks'] });
      toast({
        title: "Успех",
        description: "Задачата е обновена успешно",
      });
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Грешка при обновяване на задача",
        variant: "destructive",
      });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/tasks/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tasks'] });
      toast({
        title: "Успех",
        description: "Задачата е изтрита успешно",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Грешка при изтриване на задача",
        variant: "destructive",
      });
    },
  });

  const requestDeletionMutation = useMutation({
    mutationFn: async (data: { entityType: string; entityId: string; reason: string }) => {
      return await apiRequest("POST", "/api/deletion-requests", data);
    },
    onSuccess: () => {
      toast({
        title: "Успех",
        description: "Заявката за изтриване е изпратена успешно",
      });
      setTaskToDelete(null);
      setDeletionReason("");
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Грешка при създаване на заявка",
        variant: "destructive",
      });
    },
  });

  const requestCompletionMutation = useMutation({
    mutationFn: async (data: { taskId: string; reason: string }) => {
      return await apiRequest("POST", "/api/task-completion-requests", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tasks'] });
      toast({
        title: "Успех",
        description: "Заявката за завършване е изпратена успешно",
      });
      setTaskToComplete(null);
      setCompletionReason("");
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Грешка при създаване на заявка",
        variant: "destructive",
      });
    },
  });

  const filteredTasks = tasks.filter(task => {
    if (filter === 'all') return true;
    return task.status === filter;
  });

  const resetForm = () => {
    setFormData({
      teacherId: "",
      title: "",
      description: "",
      priority: "medium",
      deadline: undefined,
    });
    setSelectedDate(undefined);
    setEditingTask(null);
  };

  const handleOpenDialog = (task?: Task) => {
    if (task) {
      setEditingTask(task);
      setFormData({
        teacherId: task.teacherId,
        title: task.title,
        description: task.description,
        priority: task.priority,
        deadline: new Date(task.deadline),
      });
      setSelectedDate(new Date(task.deadline));
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleSaveTask = () => {
    if (!formData.title.trim()) {
      toast({
        title: "Грешка",
        description: "Заглавието е задължително",
        variant: "destructive",
      });
      return;
    }

    if (!formData.teacherId) {
      toast({
        title: "Грешка",
        description: "Изберете преподавател",
        variant: "destructive",
      });
      return;
    }

    if (!formData.deadline) {
      toast({
        title: "Грешка",
        description: "Изберете краен срок",
        variant: "destructive",
      });
      return;
    }

    const payload = {
      teacherId: formData.teacherId,
      title: formData.title,
      description: formData.description,
      priority: formData.priority,
      deadline: formData.deadline.toISOString(),
    };

    if (editingTask) {
      updateTaskMutation.mutate({ id: editingTask.id, data: payload });
    } else {
      createTaskMutation.mutate(payload);
    }
  };

  const handleToggleStatus = (task: Task) => {
    let newStatus: 'pending' | 'in_progress' | 'completed';
    
    if (task.status === 'pending') {
      newStatus = 'in_progress';
    } else if (task.status === 'in_progress') {
      // Teachers must request completion approval
      if (user?.role === 'teacher') {
        setTaskToComplete(task);
        return;
      }
      newStatus = 'completed';
    } else {
      newStatus = 'pending';
    }
    
    updateTaskMutation.mutate({ 
      id: task.id, 
      data: { status: newStatus } 
    });
  };

  const handleDeleteTask = (taskId: string) => {
    if (user?.role === "admin") {
      if (window.confirm("Сигурни ли сте, че искате да изтриете тази задача?")) {
        deleteTaskMutation.mutate(taskId);
      }
    } else {
      setTaskToDelete(taskId);
    }
  };

  const handleRequestDeletion = () => {
    if (!deletionReason.trim()) {
      toast({
        title: "Грешка",
        description: "Моля, посочете причина за изтриване",
        variant: "destructive",
      });
      return;
    }

    if (taskToDelete) {
      requestDeletionMutation.mutate({
        entityType: "task",
        entityId: taskToDelete,
        reason: deletionReason,
      });
    }
  };

  const handleRequestCompletion = () => {
    if (!completionReason.trim()) {
      toast({
        title: "Грешка",
        description: "Моля, посочете причина за завършване",
        variant: "destructive",
      });
      return;
    }

    if (taskToComplete) {
      requestCompletionMutation.mutate({
        taskId: taskToComplete.id,
        reason: completionReason,
      });
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'secondary';
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'high': return 'Висок';
      case 'medium': return 'Среден';
      case 'low': return 'Нисък';
      default: return priority;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'secondary';
      case 'in_progress': return 'default';
      case 'completed': return 'outline';
      default: return 'secondary';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'Чакаща';
      case 'in_progress': return 'В процес';
      case 'completed': return 'Завършена';
      default: return status;
    }
  };

  const pendingCount = tasks.filter(t => t.status === 'pending').length;
  const inProgressCount = tasks.filter(t => t.status === 'in_progress').length;
  const completedCount = tasks.filter(t => t.status === 'completed').length;

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6">
        <p className="text-sm text-muted-foreground" data-testid="text-loading">Зареждане...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold" data-testid="text-tasks-title">Задачи</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            {user?.role === 'admin' ? 'Управление на задачи за преподаватели' : 'Вашите задачи'}
          </p>
        </div>
        {user?.role === 'admin' && (
          <Button onClick={() => handleOpenDialog()} data-testid="button-add-task">
            <Plus className="h-4 w-4 mr-2" />
            Нова задача
          </Button>
        )}
      </div>

      <div className="flex gap-1.5 sm:gap-2 flex-wrap">
        <Button
          variant={filter === 'all' ? 'default' : 'outline'}
          onClick={() => setFilter('all')}
          size="sm"
          data-testid="filter-all"
        >
          Всички ({tasks.length})
        </Button>
        <Button
          variant={filter === 'pending' ? 'default' : 'outline'}
          onClick={() => setFilter('pending')}
          size="sm"
          data-testid="filter-pending"
        >
          Чакащи ({pendingCount})
        </Button>
        <Button
          variant={filter === 'in_progress' ? 'default' : 'outline'}
          onClick={() => setFilter('in_progress')}
          size="sm"
          data-testid="filter-in-progress"
        >
          В процес ({inProgressCount})
        </Button>
        <Button
          variant={filter === 'completed' ? 'default' : 'outline'}
          onClick={() => setFilter('completed')}
          size="sm"
          data-testid="filter-completed"
        >
          Завършени ({completedCount})
        </Button>
      </div>

      <div className="space-y-2 sm:space-y-3">
        {filteredTasks.length === 0 ? (
          <Card>
            <CardContent className="py-8 sm:py-12">
              <p className="text-center text-sm text-muted-foreground" data-testid="text-no-tasks">
                Няма налични задачи
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredTasks.map((task) => (
            <Card 
              key={task.id} 
              className={`hover-elevate ${task.status === 'completed' ? 'opacity-60' : ''}`}
              data-testid={`task-card-${task.id}`}
            >
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-start gap-2 sm:gap-4">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="mt-0.5 h-8 w-8 sm:h-9 sm:w-9 shrink-0"
                    onClick={() => handleToggleStatus(task)}
                    data-testid={`button-toggle-${task.id}`}
                  >
                    {task.status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
                    ) : task.status === 'in_progress' ? (
                      <Circle className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500 fill-blue-500" />
                    ) : (
                      <Circle className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                    )}
                  </Button>
                  
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-4">
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <h3 
                            className={`font-semibold text-sm sm:text-base ${task.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}
                            data-testid={`task-title-${task.id}`}
                          >
                            {task.title}
                          </h3>
                          <Badge variant="outline" className="text-xs" data-testid={`badge-teacher-${task.id}`}>
                            {task.teacherName}
                          </Badge>
                        </div>
                        {task.description && (
                          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2" data-testid={`task-description-${task.id}`}>
                            {task.description}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-1.5 sm:gap-2 shrink-0 flex-wrap">
                        {user?.role === 'teacher' && task.status === 'in_progress' && (
                          <Button
                            variant="default"
                            size="sm"
                            className="text-xs h-8"
                            onClick={() => setTaskToComplete(task)}
                            data-testid={`button-complete-request-${task.id}`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                            <span className="hidden sm:inline">Заяви завършване</span>
                            <span className="sm:hidden">Завърши</span>
                          </Button>
                        )}
                        {user?.role === 'admin' && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-xs h-8"
                            onClick={() => handleOpenDialog(task)}
                            data-testid={`button-edit-${task.id}`}
                          >
                            <span className="hidden sm:inline">Редактирай</span>
                            <span className="sm:hidden">Ред.</span>
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleDeleteTask(task.id)}
                          data-testid={`button-delete-${task.id}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <Badge variant={getStatusColor(task.status)} className="text-xs" data-testid={`badge-status-${task.id}`}>
                        {getStatusLabel(task.status)}
                      </Badge>
                      <Badge variant={getPriorityColor(task.priority)} className="text-xs" data-testid={`badge-priority-${task.id}`}>
                        {getPriorityLabel(task.priority)}
                      </Badge>
                      <Badge variant="outline" className="text-xs" data-testid={`badge-deadline-${task.id}`}>
                        <span className="hidden sm:inline">Срок: </span>{formatDate(task.deadline)}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle data-testid="dialog-title">
              {editingTask ? "Редактирай задача" : "Нова задача"}
            </DialogTitle>
            <DialogDescription data-testid="dialog-description">
              {editingTask ? "Промени детайлите на задачата" : "Създай нова задача за преподавател"}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="teacher">Преподавател*</Label>
              <Select
                value={formData.teacherId}
                onValueChange={(value) => setFormData({ ...formData, teacherId: value })}
                disabled={!!editingTask}
              >
                <SelectTrigger data-testid="select-teacher">
                  <SelectValue placeholder="Избери преподавател" />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="title">Заглавие*</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Въведи заглавие"
                data-testid="input-task-title"
              />
            </div>
            
            <div>
              <Label htmlFor="description">Описание*</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Въведи описание"
                rows={3}
                data-testid="input-task-description"
              />
            </div>
            
            <div>
              <Label htmlFor="priority">Приоритет*</Label>
              <Select
                value={formData.priority}
                onValueChange={(value: 'low' | 'medium' | 'high') => 
                  setFormData({ ...formData, priority: value })
                }
              >
                <SelectTrigger data-testid="select-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Нисък</SelectItem>
                  <SelectItem value="medium">Среден</SelectItem>
                  <SelectItem value="high">Висок</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="deadline">Краен срок*</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground"
                    )}
                    data-testid="button-deadline-picker"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "dd.MM.yyyy") : "Избери дата"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      setSelectedDate(date);
                      setFormData({ ...formData, deadline: date });
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsDialogOpen(false);
                resetForm();
              }}
              data-testid="button-cancel-task"
            >
              Отказ
            </Button>
            <Button 
              onClick={handleSaveTask} 
              data-testid="button-save-task"
              disabled={createTaskMutation.isPending || updateTaskMutation.isPending}
            >
              {createTaskMutation.isPending || updateTaskMutation.isPending ? "Запазване..." : (editingTask ? "Запази" : "Създай")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={taskToDelete !== null} onOpenChange={(open) => !open && setTaskToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle data-testid="dialog-deletion-request-title">Заяви изтриване на задача</DialogTitle>
            <DialogDescription data-testid="dialog-deletion-request-description">
              Моля, посочете причина за изтриване. Заявката ще бъде изпратена за одобрение.
            </DialogDescription>
          </DialogHeader>
          
          <div>
            <Label htmlFor="deletion-reason">Причина за изтриване*</Label>
            <Textarea
              id="deletion-reason"
              value={deletionReason}
              onChange={(e) => setDeletionReason(e.target.value)}
              placeholder="Опишете причината за изтриване"
              rows={4}
              data-testid="input-deletion-reason"
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setTaskToDelete(null);
                setDeletionReason("");
              }}
              data-testid="button-cancel-deletion"
            >
              Отказ
            </Button>
            <Button 
              onClick={handleRequestDeletion} 
              data-testid="button-submit-deletion-request"
              disabled={requestDeletionMutation.isPending}
              variant="destructive"
            >
              {requestDeletionMutation.isPending ? "Изпращане..." : "Изпрати заявка"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={taskToComplete !== null} onOpenChange={(open) => !open && setTaskToComplete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle data-testid="dialog-completion-request-title">Заяви завършване на задача</DialogTitle>
            <DialogDescription data-testid="dialog-completion-request-description">
              Моля, посочете причина за завършване. Заявката ще бъде изпратена за одобрение от администратор.
            </DialogDescription>
          </DialogHeader>
          
          <div>
            <Label htmlFor="completion-reason">Причина за завършване*</Label>
            <Textarea
              id="completion-reason"
              value={completionReason}
              onChange={(e) => setCompletionReason(e.target.value)}
              placeholder="Опишете как сте изпълнили задачата"
              rows={4}
              data-testid="input-completion-reason"
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setTaskToComplete(null);
                setCompletionReason("");
              }}
              data-testid="button-cancel-completion"
            >
              Отказ
            </Button>
            <Button 
              onClick={handleRequestCompletion} 
              data-testid="button-submit-completion-request"
              disabled={requestCompletionMutation.isPending}
            >
              {requestCompletionMutation.isPending ? "Изпращане..." : "Изпрати заявка"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
