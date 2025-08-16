-- Create app roles enum
CREATE TYPE public.app_role AS ENUM ('admin', 'member', 'viewer');

-- Create priority enum
CREATE TYPE public.task_priority AS ENUM ('low', 'medium', 'high');

-- Create status enum  
CREATE TYPE public.task_status AS ENUM ('pending', 'in-progress', 'completed');

-- Create recurrence enum
CREATE TYPE public.recurrence_type AS ENUM ('daily', 'weekly', 'monthly');

-- Create user profiles table
CREATE TABLE public.profiles (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create workspaces table
CREATE TABLE public.workspaces (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create workspace members table
CREATE TABLE public.workspace_members (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role public.app_role NOT NULL DEFAULT 'member',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(workspace_id, user_id)
);

-- Create tasks table (enhanced from existing todos)
DROP TABLE IF EXISTS public.todos;
CREATE TABLE public.tasks (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    due_date TIMESTAMP WITH TIME ZONE,
    priority public.task_priority NOT NULL DEFAULT 'medium',
    status public.task_status NOT NULL DEFAULT 'pending',
    tags TEXT[] DEFAULT '{}',
    workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    estimated_hours INTEGER,
    actual_hours INTEGER DEFAULT 0,
    is_recurring BOOLEAN DEFAULT FALSE,
    recurrence_type public.recurrence_type,
    recurrence_interval INTEGER DEFAULT 1,
    parent_task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
    archived_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    completed_at TIMESTAMP WITH TIME ZONE
);

-- Create task attachments table
CREATE TABLE public.task_attachments (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER,
    file_type TEXT,
    uploaded_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create task comments table
CREATE TABLE public.task_comments (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create task time entries table
CREATE TABLE public.task_time_entries (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    duration_minutes INTEGER,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit) VALUES 
('task-attachments', 'task-attachments', false, 52428800),
('avatars', 'avatars', true, 2097152);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_time_entries ENABLE ROW LEVEL SECURITY;

-- Create helper function for role checking
CREATE OR REPLACE FUNCTION public.has_workspace_role(_user_id UUID, _workspace_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members
    WHERE user_id = _user_id
      AND workspace_id = _workspace_id
      AND role = _role
  )
$$;

-- Create helper function for workspace access
CREATE OR REPLACE FUNCTION public.has_workspace_access(_user_id UUID, _workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members
    WHERE user_id = _user_id
      AND workspace_id = _workspace_id
  )
$$;

-- RLS Policies for profiles
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- RLS Policies for workspaces
CREATE POLICY "Users can view workspaces they're members of" ON public.workspaces FOR SELECT 
USING (public.has_workspace_access(auth.uid(), id) OR created_by = auth.uid());

CREATE POLICY "Users can create workspaces" ON public.workspaces FOR INSERT 
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Workspace admins can update workspaces" ON public.workspaces FOR UPDATE 
USING (public.has_workspace_role(auth.uid(), id, 'admin') OR created_by = auth.uid());

CREATE POLICY "Workspace admins can delete workspaces" ON public.workspaces FOR DELETE 
USING (public.has_workspace_role(auth.uid(), id, 'admin') OR created_by = auth.uid());

-- RLS Policies for workspace_members
CREATE POLICY "Users can view workspace members" ON public.workspace_members FOR SELECT 
USING (public.has_workspace_access(auth.uid(), workspace_id));

CREATE POLICY "Workspace admins can manage members" ON public.workspace_members FOR ALL 
USING (public.has_workspace_role(auth.uid(), workspace_id, 'admin'));

CREATE POLICY "Users can join workspaces" ON public.workspace_members FOR INSERT 
WITH CHECK (auth.uid() = user_id OR public.has_workspace_role(auth.uid(), workspace_id, 'admin'));

-- RLS Policies for tasks
CREATE POLICY "Users can view workspace tasks" ON public.tasks FOR SELECT 
USING (
  workspace_id IS NULL AND created_by = auth.uid() OR
  workspace_id IS NOT NULL AND public.has_workspace_access(auth.uid(), workspace_id)
);

CREATE POLICY "Users can create tasks" ON public.tasks FOR INSERT 
WITH CHECK (
  auth.uid() = created_by AND (
    workspace_id IS NULL OR 
    public.has_workspace_access(auth.uid(), workspace_id)
  )
);

CREATE POLICY "Users can update their tasks or workspace tasks" ON public.tasks FOR UPDATE 
USING (
  created_by = auth.uid() OR 
  assigned_to = auth.uid() OR
  (workspace_id IS NOT NULL AND public.has_workspace_access(auth.uid(), workspace_id))
);

CREATE POLICY "Users can delete their tasks or workspace admins can delete" ON public.tasks FOR DELETE 
USING (
  created_by = auth.uid() OR
  (workspace_id IS NOT NULL AND public.has_workspace_role(auth.uid(), workspace_id, 'admin'))
);

-- RLS Policies for task_attachments
CREATE POLICY "Users can view task attachments" ON public.task_attachments FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.tasks 
    WHERE public.tasks.id = task_attachments.task_id
    AND (
      public.tasks.created_by = auth.uid() OR
      public.tasks.assigned_to = auth.uid() OR
      (public.tasks.workspace_id IS NOT NULL AND public.has_workspace_access(auth.uid(), public.tasks.workspace_id))
    )
  )
);

CREATE POLICY "Users can upload task attachments" ON public.task_attachments FOR INSERT 
WITH CHECK (auth.uid() = uploaded_by);

CREATE POLICY "Users can delete their attachments" ON public.task_attachments FOR DELETE 
USING (uploaded_by = auth.uid());

-- RLS Policies for task_comments
CREATE POLICY "Users can view task comments" ON public.task_comments FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.tasks 
    WHERE public.tasks.id = task_comments.task_id
    AND (
      public.tasks.created_by = auth.uid() OR
      public.tasks.assigned_to = auth.uid() OR
      (public.tasks.workspace_id IS NOT NULL AND public.has_workspace_access(auth.uid(), public.tasks.workspace_id))
    )
  )
);

CREATE POLICY "Users can create task comments" ON public.task_comments FOR INSERT 
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their comments" ON public.task_comments FOR UPDATE 
USING (created_by = auth.uid());

CREATE POLICY "Users can delete their comments" ON public.task_comments FOR DELETE 
USING (created_by = auth.uid());

-- RLS Policies for task_time_entries
CREATE POLICY "Users can view time entries" ON public.task_time_entries FOR SELECT 
USING (
  user_id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM public.tasks 
    WHERE public.tasks.id = task_time_entries.task_id
    AND (
      public.tasks.created_by = auth.uid() OR
      (public.tasks.workspace_id IS NOT NULL AND public.has_workspace_access(auth.uid(), public.tasks.workspace_id))
    )
  )
);

CREATE POLICY "Users can create their time entries" ON public.task_time_entries FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their time entries" ON public.task_time_entries FOR UPDATE 
USING (user_id = auth.uid());

CREATE POLICY "Users can delete their time entries" ON public.task_time_entries FOR DELETE 
USING (user_id = auth.uid());

-- Storage policies
CREATE POLICY "Users can upload task attachments" ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'task-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view task attachments" ON storage.objects FOR SELECT 
USING (bucket_id = 'task-attachments');

CREATE POLICY "Users can update their task attachments" ON storage.objects FOR UPDATE 
USING (bucket_id = 'task-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their task attachments" ON storage.objects FOR DELETE 
USING (bucket_id = 'task-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Avatar images are publicly accessible" ON storage.objects FOR SELECT 
USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar" ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own avatar" ON storage.objects FOR UPDATE 
USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_workspaces_updated_at BEFORE UPDATE ON public.workspaces FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_task_comments_updated_at BEFORE UPDATE ON public.task_comments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger to set completed_at when task status changes to completed
CREATE OR REPLACE FUNCTION public.update_task_completed_at()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    NEW.completed_at = now();
  ELSIF NEW.status != 'completed' AND OLD.status = 'completed' THEN
    NEW.completed_at = NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_task_completed_at_trigger BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.update_task_completed_at();

-- Create trigger to automatically create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();