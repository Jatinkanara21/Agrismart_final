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
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#fdfbf7] px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Sprout className="h-5 w-5" />
          </div>
          <span className="text-2xl font-bold tracking-tight">AgriSmart</span>
        </div>
        {children}
        <p className="text-center text-xs text-muted-foreground">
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
          <CardTitle>Welcome to AgriSmart</CardTitle>
          <CardDescription>Sign in to access your farm dashboard</CardDescription>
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
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="you@example.com"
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
          <CardTitle>Join AgriSmart</CardTitle>
          <CardDescription>Create an account to manage your farms</CardDescription>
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
