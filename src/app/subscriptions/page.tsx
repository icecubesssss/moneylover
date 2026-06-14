import { createClient } from '@/utils/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';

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

  return (
    <div className="flex flex-col gap-6">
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

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {!subscriptions || subscriptions.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-muted-foreground">Bạn chưa có gói cước nào.</p>
            </CardContent>
          </Card>
        ) : (
          subscriptions.map((sub) => (
            <Card key={sub.id} className={`bg-background/50 backdrop-blur-sm border-primary/10 ${!sub.is_active ? 'opacity-50' : ''}`}>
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
