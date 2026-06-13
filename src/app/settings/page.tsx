export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6 w-full">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your account settings and preferences.</p>
      </div>

      <div className="rounded-xl border bg-card text-card-foreground shadow-sm">
        <div className="p-6 space-y-4">
          <h3 className="font-semibold leading-none tracking-tight">Cấu hình AI</h3>
          <p className="text-sm text-muted-foreground">
            Tính năng đang phát triển. Bạn sẽ có thể tự nhập Gemini API Key hoặc OpenAI API Key tại đây.
          </p>
        </div>
      </div>

      <div className="rounded-xl border bg-card text-card-foreground shadow-sm">
        <div className="p-6 space-y-4">
          <h3 className="font-semibold leading-none tracking-tight">Tài khoản</h3>
          <p className="text-sm text-muted-foreground">
            Supabase Auth integration pending...
          </p>
        </div>
      </div>
    </div>
  );
}
