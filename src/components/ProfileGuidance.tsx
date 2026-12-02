import { useState } from "react";
import { Upload, ShieldCheck } from "lucide-react";
import { useLocale } from "@/lib/locale";
import type { Worker } from "@/lib/types";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
export function ProfileGuidance({
  worker,
  sampleOnly = false,
}: {
  worker: Worker;
  sampleOnly?: boolean;
}) {
  const [sample, setSample] = useState(false),
    { language } = useLocale(),
    zh = language === "zh";
  const verified = ["Compliant", "Expiring_Soon"].includes(
    worker.compliance_status,
  );
  const steps = zh
    ? ["上傳居留證", "核對證件資料", "上傳工作許可並送審"]
    : ["Upload ARC", "Review document details", "Upload work permit & submit"];
  return (
    <Card
      className={
        sampleOnly ? "mb-5 p-3" : "mb-5 border-primary/25 bg-primary/5 p-5"
      }
    >
      {sampleOnly ? (
        <Button variant="outline" onClick={() => setSample(true)}>
          View sample ARC photo
        </Button>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 font-semibold">
              {verified ? (
                <>
                  <ShieldCheck size={18} />
                  {zh ? "身分已核實" : "Identity verified"}
                </>
              ) : zh ? (
                "上傳居留證"
              ) : (
                "Upload Your ARC / 上傳居留證"
              )}
            </h2>
            {!verified && (
              <>
                <p className="mt-2 text-sm">
                  {zh
                    ? "請上傳清晰的台灣居留證照片以完成個人資料登記。"
                    : "Please upload a clear photo of your Taiwan ARC card to complete your profile registration."}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {zh
                    ? "文字清晰、四角完整、避免反光與陰影。必要時提供正反面。"
                    : "Sharp text · All four corners visible · No glare or shadows · Front and back if needed"}
                </p>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {!verified && (
              <Button
                onClick={() => {
                  if (worker.arc_document)
                    document
                      .getElementById("document-arc")
                      ?.scrollIntoView({ behavior: "smooth", block: "center" });
                  else
                    (
                      document.getElementById("upload-arc") as HTMLInputElement
                    )?.click();
                }}
              >
                <Upload size={15} />
                {worker.arc_document
                  ? zh
                    ? "核對已上傳的居留證"
                    : "Review uploaded ARC"
                  : zh
                    ? "上傳居留證"
                    : "Upload ARC"}
              </Button>
            )}
            <Button variant="outline" onClick={() => setSample(true)}>
              {zh ? "查看範例照片" : "View sample ARC photo"}
            </Button>
          </div>
        </div>
      )}
      {!sampleOnly && !verified && (
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step} className="rounded-lg border bg-card p-3 text-xs">
              <strong className="mr-2 text-primary">{i + 1}.</strong>
              {step}
              <span className="mt-1 block text-[10px] text-muted-foreground">
                {i === 0
                  ? worker.arc_document
                    ? zh
                      ? "已上傳"
                      : "Uploaded"
                    : zh
                      ? "尚未開始"
                      : "Not started"
                  : i === 2
                    ? worker.work_permit_document
                      ? zh
                        ? "等待審核"
                        : "Pending review"
                      : zh
                        ? "尚未上傳"
                        : "Not uploaded"
                    : zh
                      ? "送交管理員審核前請先核對資料"
                      : "Check information before administrator review"}
              </span>
            </li>
          ))}
        </ol>
      )}
      <Dialog open={sample} onOpenChange={setSample}>
        <DialogContent className="max-w-3xl">
          <DialogTitle className="font-semibold">
            {zh ? "清晰證件照片範例" : "Clear document photo guide"}
          </DialogTitle>
          <DialogDescription className="my-3 text-xs text-muted-foreground">
            {zh
              ? "這是虛構範例，不是有效證件。"
              : "This fictional sample is not valid identification."}
          </DialogDescription>
          <img
            src="/images/sample-arc.svg"
            alt="Fictional ARC sample, watermarked SAMPLE — NOT VALID"
            className="w-full rounded-xl"
          />
          <ul className="mt-4 list-disc space-y-2 pl-5 text-xs">
            {(zh
              ? [
                  "使用原始證件，保持直立且四角完整。",
                  "使用明亮均勻的光線，避免反光、陰影與模糊。",
                  "請勿遮住文字；必要時提供正反面。",
                ]
              : [
                  "Photograph the original document upright with all four corners visible.",
                  "Use bright, even light. Avoid glare, reflections, blur and heavy shadows.",
                  "Keep fingers away from the text; include front and back when needed.",
                ]
            ).map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
