import { MongoClient } from "mongodb";

import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type TaskStatus = "todo" | "doing" | "done";
type TaskPriority = "low" | "normal" | "high";

type Task = {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  time: string;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
};

type BoardDocument = {
  boardId: string;
  tasks: Task[];
  updatedAt: Date;
};

const BOARD_ID = "default-weekly-board";
const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB ?? "haftehnegar";
const collectionName = process.env.MONGODB_COLLECTION ?? "tasks";

let clientPromise: Promise<MongoClient> | null = null;

function getClient() {
  if (!uri) return null;

  clientPromise ??= new MongoClient(uri).connect();
  return clientPromise;
}

function unavailableResponse() {
  return Response.json(
    {
      tasks: [],
      mode: "local",
      message: "MONGODB_URI is not configured. The app is using localStorage.",
    },
    { status: 503 },
  );
}

function normalizeTask(task: unknown): Task | null {
  if (!task || typeof task !== "object") return null;

  const candidate = task as Partial<Task>;
  const statusValues: TaskStatus[] = ["todo", "doing", "done"];
  const priorityValues: TaskPriority[] = ["low", "normal", "high"];

  if (
    typeof candidate.id !== "string" ||
    typeof candidate.title !== "string" ||
    typeof candidate.dueDate !== "string" ||
    !statusValues.includes(candidate.status as TaskStatus) ||
    !priorityValues.includes(candidate.priority as TaskPriority)
  ) {
    return null;
  }

  return {
    id: candidate.id,
    title: candidate.title.slice(0, 140),
    description: typeof candidate.description === "string" ? candidate.description.slice(0, 600) : "",
    dueDate: candidate.dueDate,
    time: typeof candidate.time === "string" ? candidate.time : "09:00",
    status: candidate.status as TaskStatus,
    priority: candidate.priority as TaskPriority,
    createdAt: typeof candidate.createdAt === "string" ? candidate.createdAt : new Date().toISOString(),
  };
}

async function getCollection() {
  const client = await getClient();
  if (!client) return null;

  return client.db(dbName).collection<BoardDocument>(collectionName);
}

export async function GET() {
  const collection = await getCollection();
  if (!collection) return unavailableResponse();

  const board = await collection.findOne({ boardId: BOARD_ID });

  return Response.json({
    tasks: board?.tasks ?? [],
    mode: "mongo",
    updatedAt: board?.updatedAt ?? null,
  });
}

export async function PUT(request: NextRequest) {
  const collection = await getCollection();
  if (!collection) return unavailableResponse();

  const payload = (await request.json()) as { tasks?: unknown };
  const tasks = Array.isArray(payload.tasks)
    ? payload.tasks.map(normalizeTask).filter((task): task is Task => Boolean(task))
    : [];

  await collection.updateOne(
    { boardId: BOARD_ID },
    {
      $set: {
        boardId: BOARD_ID,
        tasks,
        updatedAt: new Date(),
      },
    },
    { upsert: true },
  );

  return Response.json({ ok: true, mode: "mongo", tasks });
}
