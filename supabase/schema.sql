-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: categories
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    icon TEXT,
    color TEXT,
    user_id UUID, -- Ràng buộc với Supabase Auth nếu cần
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: transactions
CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    amount NUMERIC NOT NULL,
    note TEXT,
    date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    user_id UUID, -- Ràng buộc với Supabase Auth nếu cần
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert một số categories mẫu
INSERT INTO public.categories (name, type, icon) VALUES 
('Food', 'expense', '🍜'),
('Transport', 'expense', '⛽'),
('Shopping', 'expense', '🛍️'),
('Utilities', 'expense', '💡'),
('Entertainment', 'expense', '🎬'),
('Salary', 'income', '💰'),
('Gift', 'income', '🎁')
ON CONFLICT DO NOTHING;
