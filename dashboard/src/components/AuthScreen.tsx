import { useState, type FormEvent } from 'react'
import { Layers, Loader2, AlertCircle } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return

    setError(null)
    setNotice(null)
    setLoading(true)

    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (signInError) throw signInError
      } else {
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        })
        if (signUpError) throw signUpError
        setNotice(
          'تم إنشاء الحساب. يرجى تأكيد بريدك الإلكتروني إن طُلب ذلك ثم تسجيل الدخول.',
        )
        setMode('login')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر إتمام عملية الدخول.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-900">
            <Layers className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-zinc-950 font-mono">
              qalib-engine
            </p>
            <p className="text-xs text-zinc-500">لوحة إدارة الواجهات الديناميكية</p>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-6">
          {!isSupabaseConfigured ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <h1 className="text-sm font-semibold">إعدادات Supabase غير مكتملة</h1>
              </div>
              <p className="text-xs leading-relaxed text-zinc-600">
                انسخ الملف <code className="font-mono text-zinc-900">.env.example</code> إلى{' '}
                <code className="font-mono text-zinc-900">.env</code> وأضف المتغيرات التالية
                (أو عرّفها في إعدادات البيئة على Netlify):
              </p>
              <pre
                dir="ltr"
                className="rounded-md border border-zinc-200 bg-zinc-50 p-3 text-[11px] leading-relaxed text-zinc-800 font-mono overflow-x-auto"
              >
                {`VITE_SUPABASE_URL=https://your-project.supabase.co\nVITE_SUPABASE_ANON_KEY=your-public-anon-key`}
              </pre>
            </div>
          ) : (
            <>
              <div className="mb-5">
                <h1 className="text-base font-semibold tracking-tight text-zinc-950">
                  {mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}
                </h1>
                <p className="mt-1 text-xs text-zinc-500">
                  {mode === 'login'
                    ? 'أدخل بيانات حسابك لإدارة التطبيقات والشاشات.'
                    : 'سجّل عبر Supabase Auth لبدء إدارة مشاريعك.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    البريد الإلكتروني
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    dir="ltr"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 focus-visible:border-teal-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    كلمة المرور
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    dir="ltr"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 focus-visible:border-teal-700"
                  />
                </div>

                {error && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {error}
                  </div>
                )}

                {notice && (
                  <div className="rounded-md border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-800">
                    {notice}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0F766E] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#115E59] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/30 transition-colors cursor-pointer"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
                  <span>{mode === 'login' ? 'دخول' : 'إنشاء الحساب'}</span>
                </button>
              </form>

              <div className="mt-4 pt-4 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
                <span>
                  {mode === 'login' ? 'ليس لديك حساب؟' : 'لديك حساب بالفعل؟'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'signup' : 'login')
                    setError(null)
                    setNotice(null)
                  }}
                  className="font-medium text-zinc-900 hover:text-teal-700 cursor-pointer"
                >
                  {mode === 'login' ? 'إنشاء حساب' : 'تسجيل الدخول'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
