import { createClient } from '@/utils/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format } from 'date-fns';
import { addBudget } from './actions';

export const revalidate = 0;

export default async function BudgetsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return <div>Vui lòng đăng nhập để xem ngân sách</div>;
  }

  const currentMonth = format(new Date(), 'yyyy-MM');

  // Lấy danh sách ngân sách tháng này
  const { data: budgets } = await supabase
    .from('budgets')
    .select('*, category:categories(name, icon)')
    .eq('month', currentMonth)
    .order('created_at', { ascending: false });

  // Tính tổng chi tiêu cho các danh mục có ngân sách trong tháng này
  const startDate = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
  const endDate = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString();

  const { data: transactions } = await supabase
    .from('transactions')
    .select('category_id, amount')
    .eq('type', 'expense')
    .gte('created_at', startDate)
    .lte('created_at', endDate);

  // Nhóm chi tiêu theo category
  const spendingByCategory = (transactions || []).reduce((acc: Record<string, number>, t) => {
    // Lưu ý: amount của expense thường lưu là số âm, ta lấy abs
    acc[t.category_id] = (acc[t.category_id] || 0) + Math.abs(t.amount);
    return acc;
  }, {});

  const mergedBudgets = (budgets || []).map((b) => {
    const spent = spendingByCategory[b.category_id] || 0;
    const progress = Math.min((spent / b.amount) * 100, 100);
    return { ...b, spent, progress };
  });

  const { data: categories } = await supabase.from('categories').select('*').eq('type', 'expense');

  return (
    <div className="flex flex-col gap-6 relative">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ngân Sách</h1>
          <p className="text-sm text-muted-foreground">Tháng {currentMonth}</p>
        </div>
        <Dialog>
          <DialogTrigger render={<Button>Thêm Ngân Sách</Button>} />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Tạo Ngân Sách Mới</DialogTitle>
            </DialogHeader>
            <form action={addBudget} className="space-y-4">
              <input type="hidden" name="month" value={currentMonth} />
              
              <div className="space-y-2">
                <Label htmlFor="category_id">Danh mục</Label>
                <select 
                  id="category_id" 
                  name="category_id" 
                  required
                  aria-label="Chọn danh mục"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="" disabled selected>Chọn danh mục</option>
                  {(categories || []).map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Hạn mức (VNĐ)</Label>
                <Input id="amount" name="amount" type="number" required placeholder="VD: 5000000" />
              </div>

              <DialogFooter>
                <Button type="submit" className="w-full">Lưu Ngân Sách</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {mergedBudgets.length === 0 ? (
          <Card className="col-span-full glass-panel">
            <CardContent className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-muted-foreground">Bạn chưa thiết lập ngân sách nào cho tháng này.</p>
            </CardContent>
          </Card>
        ) : (
          mergedBudgets.map((b) => (
            <Card key={b.id} className="glass-panel">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <span className="text-lg">{b.category?.icon}</span>
                  {b.category?.name}
                </CardTitle>
                <span className="text-xs text-muted-foreground">
                  {b.progress >= 100 ? 'Quá hạn mức' : `${Math.round(100 - b.progress)}% còn lại`}
                </span>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold mb-2">
                  {b.spent.toLocaleString()}đ <span className="text-sm font-normal text-muted-foreground">/ {b.amount.toLocaleString()}đ</span>
                </div>
                <Progress 
                  value={b.progress} 
                  className="h-2" 
                  indicatorClassName={b.progress >= 90 ? 'bg-destructive' : b.progress >= 75 ? 'bg-orange-500' : 'bg-primary'} 
                />
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
