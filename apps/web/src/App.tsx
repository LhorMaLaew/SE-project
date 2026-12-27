import { healthSchema, type Health } from "@ngan-tun/shared";
import { useQuery } from "@tanstack/react-query";

async function fetchHealth(): Promise<Health> {
  // A 503 still has a valid Health body, so the body decides, not the status code.
  const response = await fetch("/api/health");
  return healthSchema.parse(await response.json());
}

export function App() {
  const { data, isPending } = useQuery({
    queryKey: ["health"],
    queryFn: fetchHealth,
    retry: false,
  });

  const message = isPending
    ? "กำลังตรวจสอบระบบ..."
    : data?.status === "ok"
      ? "ระบบพร้อมใช้งาน"
      : "ระบบยังไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง";

  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-3xl font-bold">Ngan Tun</h1>
      <p className="mt-2 text-slate-600">ระบบจัดการงานนักศึกษาทุนทำงาน คณะวิศวกรรมศาสตร์ มช.</p>
      <p role="status" className="mt-6 rounded border border-slate-300 p-4">
        {message}
      </p>
    </main>
  );
}
