'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

export async function addBudget(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Not authenticated');
  }

  const category_id = formData.get('category_id') as string;
  const amount = Number(formData.get('amount'));
  const month = formData.get('month') as string;

  if (!category_id || !amount || !month) {
    throw new Error('Missing fields');
  }

  const { error } = await supabase.from('budgets').insert([
    {
      category_id,
      amount,
      month,
      user_id: user.id,
    },
  ]);

  if (error) {
    console.error('Error adding budget:', error);
    throw new Error('Failed to add budget');
  }

  revalidatePath('/budgets');
}
