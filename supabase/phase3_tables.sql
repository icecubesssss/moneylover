-- 1. TẠO BẢNG QUẢN LÝ NGÂN SÁCH (BUDGETS)
CREATE TABLE public.budgets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL, -- Hạn mức ngân sách
  month VARCHAR(7) NOT NULL, -- Định dạng YYYY-MM (VD: 2024-06)
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(category_id, month, user_id) -- Mỗi danh mục chỉ có 1 ngân sách mỗi tháng
);

-- Bật RLS cho budgets
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own budgets" ON public.budgets
  FOR ALL USING (auth.uid() = user_id);

-- 2. TẠO BẢNG QUẢN LÝ GÓI CƯỚC (SUBSCRIPTIONS)
CREATE TABLE public.subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL, -- VD: Netflix, Spotify
  amount NUMERIC NOT NULL,
  billing_cycle VARCHAR(50) DEFAULT 'monthly', -- monthly, yearly
  next_billing_date DATE, -- Ngày thanh toán tiếp theo
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Bật RLS cho subscriptions
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own subscriptions" ON public.subscriptions
  FOR ALL USING (auth.uid() = user_id);
