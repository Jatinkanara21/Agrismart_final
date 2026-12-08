import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Sprout, FlaskConical, ShieldCheck, AlertTriangle } from 'lucide-react';
import { INDIAN_STATES } from '@workspace/agri-core';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DEMO_ADMIN_EMAIL,
  DEMO_FARMER_EMAIL,
  createUser,
  findUserByEmail,
  setSessionUserId,
} from '@/demo/db';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#fdfbf7] px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Sprout className="h-5 w-5" />
          </div>
          <span className="text-2xl font-bold tracking-tight">AgriSmart</span>
          <Badge variant="outline" className="border-amber-400 bg-amber-50 text-amber-900">
            DEMO MODE
          </Badge>
        </div>
        {children}
        <div className="rounded-lg border border-amber-300/70 bg-amber-50/70 p-3 text-xs text-amber-950">
          <p className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            Browser Demo Authentication Notice
          </p>
          <p className="mt-1 leading-relaxed">
            This GitHub Pages demo stores sample accounts in browser <code>localStorage</code> with no passwords or server sessions. It is for UI testing only — NOT secure production authentication.
          </p>
        </div>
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
      <Button className="h-11 w-full justify-between" onClick={() => open(DEMO_FARMER_EMAIL)}>
        <span className="flex items-center">
          <Sprout className="mr-2 h-4 w-4" />
          Demo Farmer Login (Gujarat Sample)
        </span>
        <Badge variant="secondary" className="text-[10px]">DEMO</Badge>
      </Button>
      <Button variant="outline" className="h-11 w-full justify-between" onClick={() => open(DEMO_ADMIN_EMAIL)}>
        <span className="flex items-center">
          <ShieldCheck className="mr-2 h-4 w-4" />
          Demo Admin Login (Panel Preview)
        </span>
        <Badge variant="outline" className="text-[10px]">DEMO</Badge>
      </Button>
    </div>
  );
}

export function DemoSignInPage() {
  const [, navigate] = useLocation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!EMAIL_REGEX.test(cleaned)) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    const user = findUserByEmail(cleaned);
    if (!user) {
      setSubmitting(false);
      setError('No demo account with that email in this browser. Create a demo profile or use Quick Access above.');
      return;
    }
    setSessionUserId(user.id);
    navigate('/dashboard');
  };

  return (
    <Shell>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-amber-600" />
            Demo Sign In
          </CardTitle>
          <CardDescription>Choose a sample Farmer/Admin role or enter a local demo email.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <QuickAccess onDone={() => navigate('/dashboard')} />
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            or use a browser demo profile
            <div className="h-px flex-1 bg-border" />
          </div>
          <form onSubmit={submit} className="space-y-3" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="email">Demo Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="farmer@agrismart.demo"
              />
            </div>
            {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
            <Button type="submit" variant="secondary" className="w-full" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in to Demo'}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            New here?{' '}
            <Link href="/sign-up" className="font-medium text-primary hover:underline">
              Create a demo farmer profile
            </Link>
          </p>
        </CardContent>
      </Card>
    </Shell>
  );
}

export function DemoSignUpPage() {
  const [, navigate] = useLocation();
  const [form, setForm] = useState({ name: '', email: '', state: 'Gujarat' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!EMAIL_REGEX.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (findUserByEmail(form.email)) {
      setError('A demo profile with that email already exists in this browser. Try signing in.');
      return;
    }
    setSubmitting(true);
    createUser(form);
    navigate('/dashboard');
  };

  return (
    <Shell>
      <Card>
        <CardHeader>
          <CardTitle>Create Demo Farmer Profile</CardTitle>
          <CardDescription>Saved only in your browser for exploring AgriSmart.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={submit} className="space-y-3" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="name">Full name *</Label>
              <Input
                id="name"
                required
                value={form.name}
                onChange={(e) => {
                  setForm({ ...form, name: e.target.value });
                  setError('');
                }}
                placeholder="Ramesh Patel"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={(e) => {
                  setForm({ ...form, email: e.target.value });
                  setError('');
                }}
                placeholder="ramesh@example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="state">State</Label>
              <Select value={form.state} onValueChange={(state) => setForm({ ...form, state })}>
                <SelectTrigger id="state">
                  <SelectValue placeholder="Select state" />
                </SelectTrigger>
                <SelectContent>
                  {INDIAN_STATES.map((st) => (
                    <SelectItem key={st} value={st}>{st}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Creating demo profile…' : 'Create demo profile'}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            Already have a demo account or want sample farm data?{' '}
            <Link href="/sign-in" className="font-medium text-primary hover:underline">
              Sign in with sample data
            </Link>
          </p>
        </CardContent>
      </Card>
    </Shell>
  );
}
