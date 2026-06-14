import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { createClient } from '@/utils/supabase/server';
import { format } from 'date-fns';

export const revalidate = 0; // Disable cache for real-time fetch

export default async function TransactionsPage() {
  const supabase = await createClient();
  // Fetch transactions and join with categories
  const { data: transactions, error } = await supabase
    .from('transactions')
    .select(`
      id,
      amount,
      note,
      date,
      type,
      categories (
        name,
        icon,
        color
      )
    `)
    .order('date', { ascending: false });

  if (error) {
    console.error('Error fetching transactions:', error);
  }

  type Transaction = {
    id: string;
    amount: number;
    note: string;
    date: string;
    type: 'income' | 'expense';
    categories: { name: string; icon: string; color?: string } | { name: string; icon: string; color?: string }[] | null;
  };

  const txs = (transactions as unknown as Transaction[]) || [];

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
        <p className="text-sm text-muted-foreground">View and manage your recent transactions.</p>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search transactions..."
            className="pl-8 bg-background"
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {txs.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Chưa có giao dịch nào.</p>
            ) : (
              txs.map((tx: Transaction) => (
                <div key={tx.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border/50 hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-lg">
                      {(Array.isArray(tx.categories) ? tx.categories[0]?.icon : tx.categories?.icon) || '💰'}
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">{tx.note || (Array.isArray(tx.categories) ? tx.categories[0]?.name : tx.categories?.name) || 'Other'}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(tx.date), 'dd MMM, HH:mm')}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end sm:flex-col sm:items-end gap-1">
                    <Badge variant="outline" className="bg-background">
                      {(Array.isArray(tx.categories) ? tx.categories[0]?.name : tx.categories?.name) || 'Other'}
                    </Badge>
                    <div className={`font-semibold ${tx.type === 'expense' ? 'text-rose-500' : 'text-emerald-500'}`}>
                      {tx.type === 'income' ? '+' : ''}{tx.amount.toLocaleString()} ₫
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
