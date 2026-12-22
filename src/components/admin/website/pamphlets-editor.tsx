"use client";

import { useId } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { coursesApi } from "@/lib/admin-catalog-api";
import { isDay, todayInIndia, toPamphletId, type Pamphlet, type PamphletsSection } from "@/lib/pamphlets";
import { useAdminData } from "../use-admin-data";
import { DateField, IconField, ImageField, ListEditor, TextAreaField, TextField, untilLabel } from "./fields";
import type { EditorProps } from "./section-editors";

const grid2 = "grid gap-4 sm:grid-cols-2";
const NO_COURSE = "none";

const newPamphlet = (): Pamphlet => ({
  id: "", name: "", title: "", summary: "", ticker: "", badge: "Admissions open", icon: "Megaphone",
  image: "", imageAlt: "", showUntil: "", applyCourse: "", applyNote: "",
});

/** Problems that stop saving. */
export function checkPamphlets(v: PamphletsSection): string[] {
  const problems: string[] = [];
  if (v.items.some(p => !p.title.trim())) problems.push("Every pamphlet needs a title.");
  if (v.items.some(p => !p.image)) problems.push("Every pamphlet needs its image uploaded.");
  const ids = v.items.map(p => p.id || toPamphletId(p.title)).filter(Boolean);
  if (new Set(ids).size !== ids.length) problems.push("Two pamphlets have the same title. Give each a different title.");
  if (v.items.some(p => p.showUntil && !isDay(p.showUntil))) problems.push("A “show until” date is not a valid date.");
  return problems;
}

/** The catalogue course "Apply online" selects. */
function CourseField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  const { data } = useAdminData(token => coursesApi.list(token), "website-pamphlet-courses");
  const courses = data ?? [];
  const known = !value || courses.some(c => c.slug === value);
  return <div className="grid gap-1.5">
    <Label htmlFor={id}>Course for “Apply online” <span className="font-normal text-muted-foreground">(optional)</span></Label>
    <Select value={value || NO_COURSE} onValueChange={v => onChange(v === NO_COURSE ? "" : v)}>
      <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
      <SelectContent className="max-h-72">
        <SelectItem value={NO_COURSE}>None: offer the pamphlet itself as the course</SelectItem>
        {!known && <SelectItem value={value}>{value} (not in the course list)</SelectItem>}
        {courses.map(c => <SelectItem key={c.id} value={c.slug}>{c.title}{c.status !== "PUBLISHED" ? ` (${c.status.toLowerCase()})` : ""}</SelectItem>)}
      </SelectContent>
    </Select>
    <p className="text-xs text-muted-foreground">The admissions form opens with this course chosen. With none, the pamphlet&apos;s title is the choice, and the application still reaches Enquiries.</p>
  </div>;
}

/** Admin → Website → Pamphlets: the /pamphlet slides, their banner lines, update cards and "Apply online". */
export function PamphletsEditor({ value, onChange }: EditorProps<PamphletsSection>) {
  const today = todayInIndia();
  return <div className="grid gap-4">
    <p className="text-sm text-muted-foreground">
      Each pamphlet gets a slide on /pamphlet (first one opens the page), a line in the top banner, a card in Latest updates and an
      “Apply online” button. After its “show until” date it disappears from all of them by itself; it stays in this list so you can
      give it a new date or remove it.
    </p>
    <ListEditor
      items={value.items}
      onChange={items => onChange({ ...value, items })}
      create={newPamphlet}
      max={30}
      addLabel="Add a pamphlet"
      itemLabel={p => `${p.title || "New pamphlet"}${untilLabel(p.showUntil, today)}`}
      render={(p, update) => <>
        <div className={grid2}>
          <TextField label="Title" required value={p.title} max={120} placeholder="e.g. RIMC June Batch" onChange={title => update({
            ...p,
            title,
            // A new pamphlet's address follows its title until saved under it; existing addresses stay put so shared links keep working.
            id: !p.id || p.id === toPamphletId(p.title) ? toPamphletId(title) : p.id,
          })} />
          <TextField label="Short name for the tab" value={p.name} max={40} placeholder="e.g. RIMC" hint="Leave empty to use the title." onChange={name => update({ ...p, name })} />
        </div>
        <ImageField label="Pamphlet image" optional={false} value={p.image} onChange={image => update({ ...p, image })} hint="The pamphlet as an image (JPEG or PNG, up to 5 MB). Portrait pamphlets look best." />
        <TextField label="Describe the image (for screen readers and Google)" value={p.imageAlt} max={200} placeholder="EduPulse pamphlet for …" onChange={imageAlt => update({ ...p, imageAlt })} />
        <div className={grid2}>
          <TextField label="Label" value={p.badge} max={40} placeholder="e.g. Admissions open, New batch" onChange={badge => update({ ...p, badge })} />
          <DateField label="Show until" value={p.showUntil} onChange={showUntil => update({ ...p, showUntil })} hint="Its last day on the website, e.g. the last date to apply. Leave empty to keep it up." />
        </div>
        <TextAreaField label="Details" value={p.summary} max={600} rows={3} hint="Shown next to the pamphlet and on its Latest updates card." onChange={summary => update({ ...p, summary })} />
        <TextField label="Banner line" value={p.ticker} max={140} placeholder="RIMC JUNE BATCH – starts by 1st January" hint="One line in the scrolling banner at the top of every page: “NAME – details” shows the name highlighted. Leave empty for none." onChange={ticker => update({ ...p, ticker })} />
        <IconField label="Icon on its Latest updates card" value={p.icon} onChange={icon => update({ ...p, icon })} />
        <div className={grid2}>
          <CourseField value={p.applyCourse} onChange={applyCourse => update({ ...p, applyCourse })} />
          <TextAreaField label="Application note" value={p.applyNote} max={300} rows={3} hint="The form's notes box starts with this, e.g. what to tell you (date of birth, which class)." onChange={applyNote => update({ ...p, applyNote })} />
        </div>
        {p.id && <p className="text-xs text-muted-foreground">Link to this pamphlet: /pamphlet#{p.id}</p>}
      </>}
    />
  </div>;
}
