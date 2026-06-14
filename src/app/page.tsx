import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowDownIcon, ArrowUpIcon, Wallet } from 'lucide-react';
import SpendingChart from '@/components/dashboard/SpendingChart';
import LogoutButton from '@/components/dashboard/LogoutButton';
import { createClient } from '@/utils/supabase/server';
import { format, subDays } from 'date-fns';

export const revalidate = 0; // Disable cache for real-time fetch

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Fetch latest transactions
  const { data: transactions, error } = await supabase
    .from('transactions')
    .select(`
      id, amount, note, date, type,
      categories (name, icon)
    `)
    .order('date', { ascending: false });

  if (error) {
    console.error('Error fetching dashboard data:', error);
  }

  // Tính toán tổng thu/chi
  let totalIncome = 0;
  let totalExpense = 0;
  const chartData: Record<string, number> = {};

  // Khởi tạo chart data 7 ngày gần nhất
  for (let i = 6; i >= 0; i--) {
    const d = subDays(new Date(), i);
    chartData[format(d, 'dd/MM')] = 0;
  }

  type Transaction = {
    id: string;
    amount: number;
    note: string;
    date: string;
    type: 'income' | 'expense';
    categories: {
      name: string;
      icon: string;
    } | { name: string; icon: string }[] | null;
  };

  const txs: Transaction[] = (transactions as unknown as Transaction[]) || [];
  
  txs.forEach((tx: Transaction) => {
    if (tx.type === 'income') {
      totalIncome += Number(tx.amount);
    } else if (tx.type === 'expense') {
      // Amount của expense được lưu số âm, nên lấy Math.abs
      totalExpense += Math.abs(Number(tx.amount));
      
      const dateStr = format(new Date(tx.date), 'dd/MM');
      if (chartData[dateStr] !== undefined) {
        chartData[dateStr] += Math.abs(Number(tx.amount));
      }
    }
  });

  const totalBalance = totalIncome - totalExpense;

  // Chuẩn bị data cho Recharts
  const formattedChartData = Object.keys(chartData).map(key => ({
    name: key,
    total: chartData[key]
  }));

  const recentTxs = txs.slice(0, 5); // Lấy 5 GD gần nhất

  return (
    <div className="flex flex-col gap-6 w-full max-w-full">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-sm font-medium">{user?.email?.split('@')[0]}</span>
            <span className="text-xs text-muted-foreground">{user?.email}</span>
          </div>
          <Avatar className="h-9 w-9">
            <AvatarImage src={user?.user_metadata?.avatar_url || ""} alt={user?.email || "User"} />
            <AvatarFallback className="bg-primary/20 text-primary uppercase">
              {user?.email?.charAt(0) || "U"}
            </AvatarFallback>
          </Avatar>
          <LogoutButton />
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="bg-gradient-to-br from-primary/10 via-background to-background border-primary/20 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
            <Wallet className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalBalance.toLocaleString()} ₫</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Income</CardTitle>
            <ArrowUpIcon className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-500">{totalIncome.toLocaleString()} ₫</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Expense</CardTitle>
            <ArrowDownIcon className="h-4 w-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-500">-{totalExpense.toLocaleString()} ₫</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-7">
        <Card className="col-span-1 lg:col-span-4">
          <CardHeader>
            <CardTitle>Spending Overview (Last 7 days)</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <SpendingChart data={formattedChartData} />
          </CardContent>
        </Card>

        <Card className="col-span-1 lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {recentTxs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center">Chưa có giao dịch nào.</p>
              ) : (
                recentTxs.map((tx: Transaction) => (
                  <div key={tx.id} className="flex items-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-xl">
                      {(Array.isArray(tx.categories) ? tx.categories[0]?.icon : tx.categories?.icon) || '💰'}
                    </div>
                    <div className="ml-4 space-y-1 flex-1">
                      <p className="text-sm font-medium leading-none">{tx.note || (Array.isArray(tx.categories) ? tx.categories[0]?.name : tx.categories?.name)}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(tx.date), 'dd MMM, HH:mm')}</p>
                    </div>
                    <div className={`font-medium ${tx.type === 'expense' ? 'text-rose-500' : 'text-emerald-500'}`}>
                      {tx.type === 'income' ? '+' : ''}{tx.amount.toLocaleString()} ₫
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
