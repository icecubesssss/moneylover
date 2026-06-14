import { createClient } from '@/utils/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { format } from 'date-fns';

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

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Ngân Sách</h1>
        <p className="text-sm text-muted-foreground">Tháng {currentMonth}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {mergedBudgets.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-muted-foreground">Bạn chưa thiết lập ngân sách nào cho tháng này.</p>
              {/* Sẽ thêm nút tạo mới sau */}
            </CardContent>
          </Card>
        ) : (
          mergedBudgets.map((b) => (
            <Card key={b.id} className="bg-background/50 backdrop-blur-sm border-primary/10">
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
