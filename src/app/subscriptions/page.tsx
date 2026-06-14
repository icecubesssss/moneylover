import { createClient } from '@/utils/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format } from 'date-fns';
import { addSubscription } from './actions';

export const revalidate = 0;

export default async function SubscriptionsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return <div>Vui lòng đăng nhập để xem gói cước</div>;
  }

  const { data: subscriptions } = await supabase
    .from('subscriptions')
    .select('*, category:categories(name, icon)')
    .order('next_billing_date', { ascending: true });

  const totalMonthly = (subscriptions || []).reduce((acc, sub) => {
    if (sub.is_active && sub.billing_cycle === 'monthly') {
      return acc + Number(sub.amount);
    }
    return acc;
  }, 0);

  const { data: categories } = await supabase.from('categories').select('*').eq('type', 'expense');

  return (
    <div className="flex flex-col gap-6 relative">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gói Cước Định Kỳ</h1>
          <p className="text-sm text-muted-foreground">Quản lý Netflix, Spotify, Tiền trọ...</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted-foreground">Tổng chi phí mỗi tháng</p>
          <p className="text-xl font-bold text-destructive">{totalMonthly.toLocaleString()}đ</p>
        </div>
      </div>

      <div className="flex justify-end">
        <Dialog>
          <DialogTrigger render={<Button>Thêm Gói Cước</Button>} />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Tạo Gói Cước Mới</DialogTitle>
            </DialogHeader>
            <form action={addSubscription} className="space-y-4">
              
              <div className="space-y-2">
                <Label htmlFor="name">Tên gói cước</Label>
                <Input id="name" name="name" required placeholder="VD: Netflix, Tiền trọ" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Số tiền</Label>
                <Input id="amount" name="amount" type="number" required placeholder="VD: 260000" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category_id">Danh mục (Không bắt buộc)</Label>
                <select 
                  id="category_id" 
                  name="category_id" 
                  aria-label="Chọn danh mục"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">Chọn danh mục</option>
                  {(categories || []).map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="billing_cycle">Chu kỳ</Label>
                  <select 
                    id="billing_cycle" 
                    name="billing_cycle" 
                    required
                    aria-label="Chọn chu kỳ thanh toán"
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="monthly">Hàng tháng</option>
                    <option value="yearly">Hàng năm</option>
                  </select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="next_billing_date">Ngày thanh toán tiếp</Label>
                  <Input id="next_billing_date" name="next_billing_date" type="date" />
                </div>
              </div>

              <DialogFooter>
                <Button type="submit" className="w-full">Lưu Gói Cước</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {!subscriptions || subscriptions.length === 0 ? (
          <Card className="col-span-full glass-panel">
            <CardContent className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-muted-foreground">Bạn chưa có gói cước nào.</p>
            </CardContent>
          </Card>
        ) : (
          subscriptions.map((sub) => (
            <Card key={sub.id} className={`glass-panel ${!sub.is_active ? 'opacity-50' : ''}`}>
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  {sub.category?.icon && <span>{sub.category.icon}</span>}
                  {sub.name}
                </CardTitle>
                <div className="text-sm font-bold">
                  {sub.amount.toLocaleString()}đ <span className="text-xs font-normal text-muted-foreground">/{sub.billing_cycle === 'monthly' ? 'tháng' : 'năm'}</span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-xs text-muted-foreground">
                  Lần thanh toán tiếp theo: <span className="font-medium text-foreground">{sub.next_billing_date ? format(new Date(sub.next_billing_date), 'dd/MM/yyyy') : 'Chưa rõ'}</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
