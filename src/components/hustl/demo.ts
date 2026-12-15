export const agents = {
  pilot: { name: "Hustl Pilot", role: "Pilot", model: "runtime" },
  planner: { name: "LeBron", role: "Planner", model: "gpt-5", portrait: "lebron" },
  coder: {
    name: "Mr. Robot",
    role: "Coder",
    model: "opus5.5",
    portrait: "mr-robot",
  },
  tester: {
    name: "Senku",
    role: "Tester",
    model: "gemini-2.5",
    portrait: "senku",
  },
  reviewer: {
    name: "Gus",
    role: "Reviewer",
    model: "gpt-5",
    portrait: "gus",
  },
  designer: { name: "Mei", role: "Designer", portrait: "mei" },
  user: { name: "Rahi", role: "Lead" },
} as const;

export type AgentId = keyof typeof agents;
export const team = ["planner", "coder", "tester", "reviewer"] as const;
export type Message = {
  id: string;
  agent: AgentId;
  time: string;
  text: string;
  testResult?: "failed" | "passed";
  attachment?: Attachment;
  channel?: "handoffs";
  reply?: { id: string; agent: AgentId; text: string };
};

export const planItems = [
  {
    id: "scope",
    label: "Fiksasi ide",
    required: true,
    detail: "Buktikan satu unit bisa lewat implementasi, tes, review, dan revisi otomatis.",
  },
  {
    id: "stack",
    label: "List stack",
    required: true,
    detail: "React + TypeScript untuk dashboard, Go + SQLite untuk runner lokal.",
  },
  {
    id: "architecture",
    label: "Architecture",
    required: true,
    detail:
      "Dashboard lokal → runner → agent API. Bukti tes dan review terikat ke SHA dan versi spec.",
  },
  { id: "name", label: "Nama", required: false, detail: "Nama proyek demo adalah Hustl." },
  {
    id: "design",
    label: "Design",
    required: false,
    detail: "Dashboard bergaya terminal dengan chat tim sebagai tampilan utama.",
  },
] as const;

export type PlanId = (typeof planItems)[number]["id"];
export type Attachment =
  { kind: "plan"; id: PlanId } | { kind: "artifact"; id: (typeof artifacts)[number]["id"] };

export const initialMessages: Message[] = [
  {
    id: "pilot-start",
    agent: "pilot",
    time: "10:41",
    text: "Dev Team sudah siap. LeBron bisa mulai dari Initial Plan, lalu gue teruskan unit yang siap ke tim.",
  },
  {
    id: "initial-plan",
    agent: "planner",
    time: "10:42",
    text: "Scope dan stack sudah dikunci. Kita mulai dari satu putaran handoff di repo lokal. Sebelum Coder jalan, gue perlu lo kunci Architecture.",
    attachment: { kind: "plan", id: "architecture" },
  },
  {
    id: "lead-scope",
    agent: "user",
    time: "10:42",
    text: "Sip, fokus ke satu unit dulu. Gue mau hasil tes dan keputusan review bisa gue cek dari menu.",
  },
  {
    id: "candidate",
    agent: "coder",
    time: "10:43",
    text: "Gue sudah siapkan draf kontrak handoff. Tester dan Reviewer akan pakai SHA kandidat dan versi spec yang sama setelah kandidat disetor.",
    attachment: { kind: "artifact", id: "spec" },
  },
];

export const pipelineSteps = ["Plan", "Implement", "Test & Review", "Revision", "Done"] as const;

export const stageMessages: Omit<Message, "id" | "time">[][] = [
  [],
  [
    {
      agent: "coder",
      text: "Gue mulai unit U06 di worktree demo. Runner bisa meneruskan kandidat ke Tester dan Reviewer setelah setoran tercatat.",
    },
    { agent: "coder", text: "Kandidat demo a13f09c sudah disetor dengan spec v0.1." },
  ],
  [
    {
      agent: "tester",
      text: "1 tes wajib gagal di a13f09c. Bukti tes sudah gue catat di Work Log.",
      testResult: "failed",
      attachment: { kind: "artifact", id: "tests" },
    },
    {
      agent: "reviewer",
      text: "Gue tambah blocker di kandidat dan spec yang sama. Runner bisa gabungin dua temuan ini ke satu revisi.",
    },
  ],
  [{ agent: "pilot", text: "Satu tugas revisi dibuka untuk a13f09c. Perbaikan balik ke Coder." }],
  [
    { agent: "coder", text: "Kandidat revisi b52d60a sudah disetor untuk spec v0.1." },
    {
      agent: "tester",
      text: "Semua tes wajib demo lulus untuk b52d60a.",
      testResult: "passed",
    },
    {
      agent: "reviewer",
      text: "Review final disetujui. SHA dan versi spec cocok dengan bukti tes.",
      attachment: { kind: "artifact", id: "review" },
    },
    {
      agent: "pilot",
      text: "Unit U06 mencapai Done di simulasi. Bukti putaran ini ada di Work Log dan Artifacts.",
    },
  ],
];

export const artifacts = [
  {
    id: "spec",
    name: "handoff-spec.md",
    kind: "Markdown",
    version: "v0.1",
    time: "10:43",
    owner: "coder",
    stage: 0,
    description: "Kontrak handoff kandidat, bukti tes, dan verdict review untuk unit U06.",
    content:
      "# Handoff spec v0.1\n\nUnit: U06\n\n1. Coder menyetor SHA kandidat dan versi spec.\n2. Tester dan Reviewer berjalan paralel.\n3. Tes gagal dan blocker untuk pasangan SHA/spec yang sama membuka satu revisi.\n4. Done mensyaratkan tes wajib dan verdict final untuk kandidat aktif.\n",
  },
  {
    id: "tests",
    name: "test-results.txt",
    kind: "Text",
    version: "a13f09c",
    time: "Demo run",
    owner: "tester",
    stage: 2,
    description: "Bukti tes simulasi untuk kandidat awal.",
    content:
      "Hustl demo · candidate a13f09c · spec v0.1\n\nFAIL  TestWorkflowRevisesOnceThenCompletes\n      1 mandatory check failed\n",
  },
  {
    id: "review",
    name: "review-summary.md",
    kind: "Markdown",
    version: "b52d60a",
    time: "Demo run",
    owner: "reviewer",
    stage: 4,
    description: "Verdict final simulasi dan referensi hasil tes kandidat revisi.",
    content:
      "# Review summary\n\nCandidate: b52d60a\nSpec: v0.1\n\nMandatory checks: passed\nFinal verdict: approved\nOpen blockers: 0\n",
  },
] as const;

export type LogEntry = { id: string; time: string; agent: AgentId; title: string; details: string };

export const initialLog: LogEntry[] = [
  {
    id: "workspace",
    time: "10:41",
    agent: "pilot",
    title: "Dev Team siap",
    details: "Workspace Kitchen Sink dibuka untuk putaran simulasi unit U06.",
  },
  {
    id: "plan",
    time: "10:42",
    agent: "planner",
    title: "Initial Plan dibuka",
    details: "Dua keputusan wajib sudah dikunci. Architecture masih menunggu lead.",
  },
  {
    id: "spec",
    time: "10:43",
    agent: "coder",
    title: "Draf kontrak handoff ditambahkan",
    details: "Lihat handoff-spec.md di Artifacts.",
  },
];
