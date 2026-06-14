'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Wallet, MessageSquarePlus, PieChart, Repeat } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

const navItems = [
  { name: 'Home', href: '/', icon: Home },
  { name: 'Trans', href: '/transactions', icon: Wallet },
  { name: 'AI', href: '/chat', icon: MessageSquarePlus },
  { name: 'Budgets', href: '/budgets', icon: PieChart },
  { name: 'Subs', href: '/subscriptions', icon: Repeat },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex h-16 items-center justify-around border-t bg-background/80 backdrop-blur-lg md:hidden">
      {navItems.map((item) => {
        const isActive = pathname === item.href;
        const Icon = item.icon;

        return (
          <Link
            key={item.name}
            href={item.href}
            className="group relative flex h-full w-full flex-col items-center justify-center gap-1"
          >
            {isActive && (
              <motion.div
                layoutId="bottom-nav-active"
                className="absolute inset-0 bg-primary/10"
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              />
            )}
            <Icon
              className={cn(
                'z-10 h-6 w-6 transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
              )}
            />
            <span
              className={cn(
                'z-10 text-[10px] font-medium transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
              )}
            >
              {item.name}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
