"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { passwordLink, studentsApi, usersApi, type AdminUser } from "@/lib/admin-api";
import { enrollmentsApi } from "@/lib/admin-batches-api";
import { enquiriesApi, type Enquiry } from "@/lib/admin-ops-api";
import { SCHOLARSHIP_GRADES, scholarshipsApi, testWindow, type ScholarshipTest } from "@/lib/scholarships-api";
import { CopyField } from "../user-dialogs";
import { ErrorAlert, errorText, Field, Optional } from "../ui";
import { useAdminData } from "../use-admin-data";

/** Same rule as the API's public registration: open, and neither registration nor the test has closed. */
function takingRegistrations(t: ScholarshipTest) {
  const ahead = (iso: string | null) => !iso || new Date(iso).getTime() > Date.now();
  return t.status === "OPEN" && ahead(t.registration_closes_at) && ahead(t.exams.closes_at);
}

/** Mobiles are stored in one canonical form; the last 10 digits match however the number was typed. */
const lastTen = (mobile: string | null) => (mobile ?? "").replace(/\D/g, "").slice(-10);

/** The account (if any) that already uses this mobile or email. */
async function findAccount(token: string, mobile: string, email: string): Promise<AdminUser | null> {
  const digits = lastTen(mobile);
  const byMobile = digits.length === 10 ? (await usersApi.list(token, { search: digits, limit: 20 })).data.find(u => lastTen(u.mobile) === digits) : undefined;
  if (byMobile || !email) return byMobile ?? null;
  return (await usersApi.list(token, { search: email, limit: 20 })).data.find(u => u.email?.toLowerCase() === email.toLowerCase()) ?? null;
}

/**
 * Head office: register an enquiry's student for an open Scholarship Test in one step (account if
 * needed, then a place in the test's candidates batch). Safe to retry: an account made by an earlier
 * attempt is found and reused. The enquiry is not marked CONVERTED, as a candidate is not admitted yet.
 */
export function ScholarshipRegisterDialog({ enquiry, open, onOpenChange, onRegistered }: {
  enquiry: Enquiry;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRegistered: (enquiry: Enquiry) => void;
}) {
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
      {open && <TestLoader enquiry={enquiry} onRegistered={onRegistered} onClose={() => onOpenChange(false)} />}
    </DialogContent>
  </Dialog>;
}

type FormProps = { enquiry: Enquiry; onRegistered: (enquiry: Enquiry) => void; onClose: () => void };

function TestLoader(props: FormProps) {
  const { data, error, reload } = useAdminData(scholarshipsApi.list, "scholarship-tests:register");
  const tests = data?.filter(takingRegistrations);
  if (tests?.length) return <RegisterForm {...props} tests={tests} />;
  return <>
    <DialogHeader>
      <DialogTitle>Register for scholarship test</DialogTitle>
      <DialogDescription>{tests ? "No scholarship test is taking registrations right now. Create one and open its registration, then come back to this enquiry." : "Checking which tests are open."}</DialogDescription>
    </DialogHeader>
    {error && <ErrorAlert message={error} onRetry={reload} />}
    {!data && !error && <Skeleton className="h-40" />}
    <DialogFooter>
      <Button variant="outline" onClick={props.onClose}>Close</Button>
      {tests && <Button asChild><Link href="/admin/scholarships">Scholarship tests</Link></Button>}
    </DialogFooter>
  </>;
}

function RegisterForm({ enquiry, tests, onRegistered, onClose }: FormProps & { tests: ScholarshipTest[] }) {
  const { withToken } = useAuth();
  const [testId, setTestId] = useState(tests[0].id);
  const [fullName, setFullName] = useState(enquiry.student_name);
  const [mobile, setMobile] = useState(enquiry.mobile);
  const [email, setEmail] = useState(enquiry.email ?? "");
  const [password, setPassword] = useState("");
  // The website writes "Class: Class 5" (scholarship form) or "Class / Grade: 5" (admission form).
  const [grade, setGrade] = useState(() => {
    const written = (enquiry.message ?? "").match(/^\s*class(?:\s*\/\s*grade)?:\s*(.+)$/im)?.[1].trim().toLowerCase();
    return SCHOLARSHIP_GRADES.find(g => g.toLowerCase() === written || g.toLowerCase() === `class ${written}`) ?? "";
  });
  const [existing, setExisting] = useState<AdminUser | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ id: number; name: string; already: boolean; reused: boolean; link?: string; warning?: string } | null>(null);

  const test = tests.find(t => t.id === testId) ?? tests[0];
  const grades = test.eligible_grades.length ? test.eligible_grades : SCHOLARSHIP_GRADES;
  const validGrade = grades.includes(grade) ? grade : "";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validGrade) return setError("Choose the student's current class.");
    if (!takingRegistrations(test)) return setError("Registration for this test has closed.");
    setBusy(true);
    setError("");
    try {
      let account = existing;
      if (!account) {
        const found = await withToken(token => findAccount(token, mobile, email.trim()));
        // Brothers and sisters often share a parent's phone, so staff confirm it is the same student.
        if (found) return setExisting(found);
      }
      let link: string | undefined;
      if (!account) {
        const created = await withToken(token => usersApi.create(token, {
          fullName: fullName.trim(), mobile: mobile.trim(), email: email.trim() || undefined, password: password || undefined, roles: ["STUDENT"],
        }));
        account = created;
        link = created.setupToken && passwordLink(created.setupToken);
      }
      const student = account;

      let already = false;
      try {
        await withToken(token => enrollmentsApi.create(token, { studentUserId: student.id, batchId: test.batch_id }));
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 409 && /already enrolled/i.test(e.message))) throw e;
        already = true;
      }

      // Registered from here on; anything below that fails is reported without undoing it.
      const problems: string[] = [];
      try {
        const detail = await withToken(token => usersApi.get(token, student.id));
        if (!detail.student_profiles?.grade) await withToken(token => studentsApi.updateProfile(token, student.id, { grade: validGrade }));
      } catch (e) {
        problems.push(errorText(e, "The class could not be saved."));
      }
      if (!link && student.status === "PENDING") {
        try {
          link = passwordLink((await withToken(token => usersApi.passwordToken(token, student.id))).token);
        } catch (e) {
          problems.push(errorText(e, "The password link could not be created."));
        }
      }
      try {
        // The first note also moves a NEW enquiry to CONTACTED.
        if (!already) await withToken(token => enquiriesApi.addNote(token, enquiry.id, `Registered for ${test.title} (student account: ${student.full_name}).`));
        onRegistered(await withToken(token => enquiriesApi.get(token, enquiry.id)));
      } catch (e) {
        problems.push(errorText(e, "The enquiry could not be updated."));
      }
      toast.success(already ? `${student.full_name} was already registered` : `${student.full_name} registered for the test`);
      setDone({ id: student.id, name: student.full_name, already, reused: !!existing, link, warning: problems.join(" ") || undefined });
    } catch (e) {
      setError(errorText(e, "Could not register the student."));
    } finally {
      setBusy(false);
    }
  }

  if (done) return <>
    <DialogHeader>
      <DialogTitle>{done.already ? "Already registered" : "Registered for the test"}</DialogTitle>
      <DialogDescription>{done.name} can take {test.title} in the student portal, under Scholarship tests. {testWindow(test.exams.opens_at, test.exams.closes_at, test.exams.duration_minutes)}.</DialogDescription>
    </DialogHeader>
    {done.warning && <ErrorAlert title="Registered, but something was not saved" message={done.warning} />}
    {done.link ? <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">This account has no password yet. Send this one-time link so the student can choose one; it expires in 1 hour.</p>
      <CopyField value={done.link} label="Password setup link" />
    </div> : <p className="text-sm text-muted-foreground">{done.reused ? "They log in with their existing password." : "They log in with this mobile number and the password you set."}</p>}
    <DialogFooter>
      <Button variant="outline" onClick={onClose}>Done</Button>
      <Button asChild><Link href={`/admin/scholarships/${test.id}`} onClick={onClose}>View candidates</Link></Button>
    </DialogFooter>
  </>;

  const isStudent = existing?.roles.includes("STUDENT");
  return <form onSubmit={submit} className="grid gap-5">
    <DialogHeader>
      <DialogTitle>Register for scholarship test</DialogTitle>
      <DialogDescription>Creates the student&apos;s account if they don&apos;t have one, and registers them for the test.</DialogDescription>
    </DialogHeader>
    <Field id="sr-test" label="Test" hint={testWindow(test.exams.opens_at, test.exams.closes_at, test.exams.duration_minutes)}>
      <Select value={String(test.id)} onValueChange={v => setTestId(Number(v))}>
        <SelectTrigger id="sr-test" className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>{tests.map(t => <SelectItem key={t.id} value={String(t.id)}>{t.title}</SelectItem>)}</SelectContent>
      </Select>
    </Field>
    <Field id="sr-grade" label="Current class">
      <Select value={validGrade} onValueChange={setGrade}>
        <SelectTrigger id="sr-grade" className="w-full"><SelectValue placeholder="Choose the class" /></SelectTrigger>
        <SelectContent>{grades.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
      </Select>
    </Field>
    {existing
      ? <Alert>
        <AlertTitle>{existing.full_name} already has an account</AlertTitle>
        <AlertDescription>
          <p>{[existing.mobile, existing.email].filter(Boolean).join(" · ")}</p>
          <p>{isStudent
            ? "If this is the same student, register that account. For a brother or sister, go back and use a different mobile number and email."
            : "This is not a student account. Go back and use a different mobile number and email."}</p>
          <Button type="button" size="sm" variant="outline" className="mt-2" disabled={busy} onClick={() => { setExisting(null); setError(""); }}>Use different details</Button>
        </AlertDescription>
      </Alert>
      : <>
        <Field id="sr-name" label="Full name">
          <Input id="sr-name" required minLength={2} maxLength={160} value={fullName} onChange={e => setFullName(e.target.value)} autoComplete="off" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="sr-mobile" label="Mobile">
            <Input id="sr-mobile" type="tel" required pattern="\+?[0-9 ]{10,20}" title="10-15 digit phone number" value={mobile} onChange={e => setMobile(e.target.value)} autoComplete="off" />
          </Field>
          <Field id="sr-email" label={<>Email <Optional /></>}>
            <Input id="sr-email" type="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} autoComplete="off" />
          </Field>
        </div>
        <Field id="sr-password" label={<>Password <Optional /></>} hint="Leave empty to get a setup link the student opens to choose their own password.">
          <Input id="sr-password" type="password" autoComplete="new-password" pattern="(?=.*[A-Za-z])(?=.*\d).{8,72}" title="At least 8 characters, with a letter and a number" value={password} onChange={e => setPassword(e.target.value)} />
        </Field>
      </>}
    {error && <ErrorAlert title="Could not register the student" message={error} />}
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
      <Button type="submit" disabled={busy || (!!existing && !isStudent)}>{busy && <Loader2 className="animate-spin" />}{existing ? "Register this account" : "Register student"}</Button>
    </DialogFooter>
  </form>;
}
