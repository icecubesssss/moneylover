-- Chạy đoạn mã này trong Supabase SQL Editor SAU KHI bạn đã đăng nhập thành công bằng Google 
-- để lấy Auth UUID của bạn.

-- 1. Tìm UUID của bạn (Copy id của row đầu tiên trong bảng auth.users nếu bạn là người duy nhất)
-- SELECT id, email FROM auth.users;

-- Thay 'YOUR_UUID_HERE' bằng UUID thực tế của bạn từ bảng auth.users
-- DO $$
-- DECLARE
--   my_uuid UUID := 'YOUR_UUID_HERE';
-- BEGIN
--   UPDATE categories SET user_id = my_uuid WHERE user_id IS NULL;
--   UPDATE transactions SET user_id = my_uuid WHERE user_id IS NULL;
-- END $$;

-- Hoặc chạy tay đơn giản:
-- UPDATE categories SET user_id = (SELECT id FROM auth.users LIMIT 1) WHERE user_id IS NULL;
-- UPDATE transactions SET user_id = (SELECT id FROM auth.users LIMIT 1) WHERE user_id IS NULL;


-- 2. Thêm khoá ngoại (Foreign Key)
ALTER TABLE public.categories ADD CONSTRAINT categories_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.transactions ADD CONSTRAINT transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 3. Bật Row Level Security (RLS)
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- 4. Tạo Policy cho bảng categories
CREATE POLICY "Users can manage their own categories" ON public.categories
FOR ALL USING (auth.uid() = user_id);

-- 5. Tạo Policy cho bảng transactions
CREATE POLICY "Users can manage their own transactions" ON public.transactions
FOR ALL USING (auth.uid() = user_id);
