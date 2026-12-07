import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Sprout, FlaskConical, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DEMO_ADMIN_EMAIL,
  DEMO_FARMER_EMAIL,
  createUser,
  findUserByEmail,
  setSessionUserId,
} from '@/demo/db';

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-gradient-to-br from-[#f5f7ed] via-[#fdfbf7] to-[#e8f1e5] px-4 py-10">
      <div className="relative z-10 w-full max-w-md space-y-5">
        <div className="flex items-center justify-center gap-3 pb-1">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Sprout className="h-5 w-5" />
          </div>
          <div><span className="block text-2xl font-bold tracking-tight text-[#1a3821]">AgriSmart</span><span className="block text-xs text-muted-foreground">Your farm. Your decisions.</span></div>
        </div>
        {children}
        <p className="rounded-lg border border-amber-200 bg-amber-50/90 px-4 py-3 text-center text-xs leading-relaxed text-amber-900">
          <FlaskConical className="mr-1 inline h-3.5 w-3.5" />
          Demo build: there are no real accounts or passwords. Everything you enter stays in this
          browser only.
        </p>
      </div>
    </div>
  );
}

function QuickAccess({ onDone }: { onDone: () => void }) {
  const open = (email: string) => {
    const user = findUserByEmail(email);
    if (user) {
      setSessionUserId(user.id);
      onDone();
    }
  };
  return (
    <div className="space-y-3">
      <Button className="h-11 w-full" onClick={() => open(DEMO_FARMER_EMAIL)}>
        <Sprout className="mr-2 h-4 w-4" />
        Explore with sample farm data
      </Button>
      <Button variant="outline" className="h-11 w-full" onClick={() => open(DEMO_ADMIN_EMAIL)}>
        <ShieldCheck className="mr-2 h-4 w-4" />
        Explore the admin panel
      </Button>
    </div>
  );
}

export function DemoSignInPage() {
  const [, navigate] = useLocation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const user = findUserByEmail(email);
    if (!user) {
      setError('No demo account with that email in this browser. Create one first.');
      return;
    }
    setSessionUserId(user.id);
    navigate('/dashboard');
  };

  return (
    <Shell>
      <Card>
        <CardHeader>
          <div className="mb-1 inline-flex w-fit items-center rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-800">Demo access</div>
          <CardTitle className="text-2xl">Welcome back</CardTitle>
          <CardDescription>Choose a sample workspace or continue with a demo account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <QuickAccess onDone={() => navigate('/dashboard')} />
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            or use an account you created here
            <div className="h-px flex-1 bg-border" />
          </div>
          <form onSubmit={submit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="name@example.com"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" variant="secondary" className="w-full">
              Sign in
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            New here?{' '}
            <Link href="/sign-up" className="font-medium text-primary hover:underline">
              Create a demo account
            </Link>
          </p>
        </CardContent>
      </Card>
    </Shell>
  );
}

export function DemoSignUpPage() {
  const [, navigate] = useLocation();
  const [form, setForm] = useState({ name: '', email: '', state: '' });
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (findUserByEmail(form.email)) {
      setError('An account with that email already exists in this browser. Try signing in.');
      return;
    }
    createUser(form);
    navigate('/dashboard');
  };

  return (
    <Shell>
      <Card>
        <CardHeader>
          <div className="mb-1 inline-flex w-fit items-center rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-800">Demo access</div>
          <CardTitle className="text-2xl">Create your workspace</CardTitle>
          <CardDescription>Set up a local demo profile to explore AgriSmart.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={submit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={(e) => {
                  setForm({ ...form, email: e.target.value });
                  setError('');
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="state">State (optional)</Label>
              <Input id="state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="Gujarat" />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full">
              Create account
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            Just want a look around?{' '}
            <Link href="/sign-in" className="font-medium text-primary hover:underline">
              Use the sample data
            </Link>
          </p>
        </CardContent>
      </Card>
    </Shell>
  );
}
