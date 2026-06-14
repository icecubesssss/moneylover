'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

export async function addSubscription(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Not authenticated');
  }

  const name = formData.get('name') as string;
  const amount = Number(formData.get('amount'));
  const category_id = formData.get('category_id') as string;
  const billing_cycle = formData.get('billing_cycle') as string;
  const next_billing_date = formData.get('next_billing_date') as string;

  if (!name || !amount) {
    throw new Error('Missing fields');
  }

  const { error } = await supabase.from('subscriptions').insert([
    {
      name,
      amount,
      category_id: category_id || null,
      billing_cycle,
      next_billing_date: next_billing_date || null,
      user_id: user.id,
    },
  ]);

  if (error) {
    console.error('Error adding subscription:', error);
    throw new Error('Failed to add subscription');
  }

  revalidatePath('/subscriptions');
}
