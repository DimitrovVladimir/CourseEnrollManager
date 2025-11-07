import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, CheckCircle2, Circle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'completed';
  dueDate?: string;
  createdAt: string;
}

export default function Tasks() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "medium" as 'low' | 'medium' | 'high',
    dueDate: "",
  });

  // Mock data for now - will be replaced with real API
  const mockTasks: Task[] = [
    {
      id: "1",
      title: "Свържи се с родител на Иван",
      description: "Обсъди напредъка в курса по математика",
      priority: "high",
      status: "pending",
      dueDate: "2025-11-10",
      createdAt: "2025-11-07",
    },
    {
      id: "2",
      title: "Подготви материали за нов курс",
      description: "Създай презентация за курса по програмиране",
      priority: "medium",
      status: "pending",
      createdAt: "2025-11-06",
    },
    {
      id: "3",
      title: "Изпрати месечни справки",
      description: "Изготви и изпрати отчети за октомври",
      priority: "low",
      status: "completed",
      dueDate: "2025-11-05",
      createdAt: "2025-11-01",
    },
  ];

  const [tasks, setTasks] = useState<Task[]>(mockTasks);

  const filteredTasks = tasks.filter(task => {
    if (filter === 'all') return true;
    return task.status === filter;
  });

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      priority: "medium",
      dueDate: "",
    });
    setEditingTask(null);
  };

  const handleOpenDialog = (task?: Task) => {
    if (task) {
      setEditingTask(task);
      setFormData({
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDate: task.dueDate || "",
      });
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

    if (editingTask) {
      setTasks(tasks.map(t => 
        t.id === editingTask.id 
          ? { ...t, ...formData }
          : t
      ));
      toast({
        title: "Успех",
        description: "Задачата е обновена успешно",
      });
    } else {
      const newTask: Task = {
        id: Math.random().toString(36).substr(2, 9),
        ...formData,
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      setTasks([newTask, ...tasks]);
      toast({
        title: "Успех",
        description: "Задачата е създадена успешно",
      });
    }

    setIsDialogOpen(false);
    resetForm();
  };

  const handleToggleStatus = (taskId: string) => {
    setTasks(tasks.map(t => 
      t.id === taskId 
        ? { ...t, status: t.status === 'pending' ? 'completed' as const : 'pending' as const }
        : t
    ));
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks(tasks.filter(t => t.id !== taskId));
    toast({
      title: "Успех",
      description: "Задачата е изтрита успешно",
    });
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

  const pendingCount = tasks.filter(t => t.status === 'pending').length;
  const completedCount = tasks.filter(t => t.status === 'completed').length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-tasks-title">Задачи</h1>
          <p className="text-muted-foreground mt-1">Управление на задачи и напомняния</p>
        </div>
        <Button onClick={() => handleOpenDialog()} data-testid="button-add-task">
          <Plus className="h-4 w-4 mr-2" />
          Нова задача
        </Button>
      </div>

      <div className="flex gap-2">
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
          Активни ({pendingCount})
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

      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <p className="text-center text-muted-foreground">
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
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="mt-0.5"
                    onClick={() => handleToggleStatus(task.id)}
                    data-testid={`button-toggle-${task.id}`}
                  >
                    {task.status === 'completed' ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    ) : (
                      <Circle className="h-5 w-5 text-muted-foreground" />
                    )}
                  </Button>
                  
                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <h3 
                          className={`font-semibold ${task.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}
                          data-testid={`task-title-${task.id}`}
                        >
                          {task.title}
                        </h3>
                        {task.description && (
                          <p className="text-sm text-muted-foreground">
                            {task.description}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenDialog(task)}
                          data-testid={`button-edit-${task.id}`}
                        >
                          Редактирай
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDeleteTask(task.id)}
                          data-testid={`button-delete-${task.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant={getPriorityColor(task.priority)}>
                        {getPriorityLabel(task.priority)}
                      </Badge>
                      {task.dueDate && (
                        <Badge variant="outline" className="text-xs">
                          Срок: {new Date(task.dueDate).toLocaleDateString('bg-BG')}
                        </Badge>
                      )}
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
            <DialogTitle>
              {editingTask ? "Редактирай задача" : "Нова задача"}
            </DialogTitle>
            <DialogDescription>
              {editingTask ? "Промени детайлите на задачата" : "Създай нова задача"}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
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
              <Label htmlFor="description">Описание</Label>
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
              <Label htmlFor="priority">Приоритет</Label>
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
              <Label htmlFor="dueDate">Краен срок</Label>
              <Input
                id="dueDate"
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                data-testid="input-task-due-date"
              />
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
            <Button onClick={handleSaveTask} data-testid="button-save-task">
              {editingTask ? "Запази" : "Създай"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
