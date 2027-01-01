"use client";

import { useState } from "react";
import { BarChart3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AssetImage } from "@/components/portal/asset-image";
import { MathText } from "@/components/portal/math-text";
import { EmptyState, ErrorAlert, LoadingRows } from "@/components/admin/ui";
import { useAdminData } from "@/components/admin/use-admin-data";
import { cn } from "@/lib/utils";
import { examsApi, type AnalysedQuestion } from "@/lib/staff-exams-api";
import { SegmentedTabs } from "./exam-shared";

/** Below this share of right answers a question is worth teaching again. */
const HARD = 40;

/** How the class answered each question: what to teach again, and which wrong option they fell for. */
export function QuestionAnalysis({ examId, batchId }: { examId: number; batchId?: number }) {
  const [order, setOrder] = useState<"hardest" | "paper">("hardest");
  const { data, error, loading, reload } = useAdminData(token => examsApi.questionAnalysis(token, examId, { batchId }), JSON.stringify({ analysis: examId, batchId }));
  const attempts = data?.attempts ?? 0;
  const rate = (q: AnalysedQuestion) => attempts ? Math.round((q.correct / attempts) * 100) : 0;
  const questions = [...(data?.questions ?? [])].sort((a, b) => order === "paper" ? a.number - b.number : rate(a) - rate(b) || a.number - b.number);
  const hard = questions.filter(q => rate(q) < HARD).length;
  const mixed = new Set(questions.map(q => q.subject.id)).size > 1;

  return <Card className="gap-0 py-0 print:hidden">
    <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium">Question analysis</p>
        <p className="text-xs text-muted-foreground">{attempts > 0
          ? `From ${attempts} finished ${attempts === 1 ? "attempt" : "attempts"}. ${hard ? `${hard} ${hard === 1 ? "question was" : "questions were"} answered correctly by fewer than ${HARD}%.` : `Every question was answered correctly by at least ${HARD}%.`}`
          : "Shows which questions most students got wrong."}</p>
      </div>
      <SegmentedTabs label="Order of questions" value={order} onChange={setOrder} tabs={[{ value: "hardest", label: "Hardest first" }, { value: "paper", label: "Paper order" }]} />
    </div>
    <CardContent className="p-0">
      {error && <div className="p-4"><ErrorAlert message={error} onRetry={reload} /></div>}
      {!data && loading && <LoadingRows rows={4} />}
      {data && attempts === 0 && <EmptyState icon={BarChart3} title="No finished attempts yet" description="The analysis appears once students have submitted the test." />}
      {attempts > 0 && <ol className={cn("divide-y", loading && "opacity-60")}>
        {questions.map(q => {
          const percent = rate(q);
          const trap = q.options.filter(o => !o.is_correct).reduce((a, b) => b.chosen > a.chosen ? b : a, { id: 0, chosen: 0 });
          return <li key={q.question_id} className="grid gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-sm font-medium">
                <span className="text-muted-foreground">Q{q.number}. </span><MathText text={q.question_text} />
                {mixed && <span className="block text-xs font-normal text-muted-foreground">{q.subject.name}</span>}
              </div>
              <Badge variant="outline" className={cn("shrink-0 border-transparent tabular-nums", percent < HARD ? "bg-red-500/15 text-red-700 dark:text-red-300" : percent < 70 ? "bg-amber-500/15 text-amber-800 dark:text-amber-300" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300")}>{percent}% right</Badge>
            </div>
            {q.image_asset_id && <AssetImage assetId={q.image_asset_id} alt={`Figure for question ${q.number}`} size="md" />}
            <ul className="grid gap-1.5">
              {q.options.map(o => <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_5rem_2.5rem] items-center gap-3 text-sm sm:grid-cols-[minmax(0,1fr)_12rem_2.5rem]">
                <span className={cn("flex min-w-0 gap-1.5", o.is_correct ? "font-medium text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}>
                  <span className="shrink-0">{o.option_label}.</span>
                  <span className="grid min-w-0 gap-1">
                    <span>{o.option_text && <MathText text={o.option_text} />}{o.is_correct && <span className="text-xs font-normal"> (correct)</span>}
                      {o.id === trap.id && o.chosen > q.correct && <span className="text-xs text-red-700 dark:text-red-300"> (chosen more than the correct answer)</span>}</span>
                    {o.image_asset_id && <AssetImage assetId={o.image_asset_id} alt={`Option ${o.option_label} of question ${q.number}`} size="sm" />}
                  </span>
                </span>
                <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span className={cn("block h-full rounded-full", o.is_correct ? "bg-emerald-600" : "bg-red-500/70")} style={{ width: `${(o.chosen / attempts) * 100}%` }} />
                </span>
                <span className="text-right tabular-nums" aria-label={`${o.chosen} students chose ${o.option_label}`}>{o.chosen}</span>
              </li>)}
            </ul>
            {q.unanswered > 0 && <p className="text-xs text-muted-foreground">{q.unanswered} left it blank</p>}
          </li>;
        })}
      </ol>}
    </CardContent>
  </Card>;
}
