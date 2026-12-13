import { z } from "zod";

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(value => {
    const d = new Date(`${value}T12:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
  }, "日期无效");
export const taskSchema = z
  .object({
    id: z.string().min(1).max(100),
    text: z.string().trim().min(1).max(500),
    done: z.boolean(),
    dueDate: dateSchema.nullable(),
    dueTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .nullable()
      .optional(),
  })
  .refine(task => !task.dueTime || !!task.dueDate, "设置具体时间前请选择日期");
export const contentSchema = z.object({
  mainEvent: z.string().max(500),
  events: z.array(z.string().max(2000)).max(100),
  gains: z.string().max(6000),
  mood: z.string().max(500),
  moodScore: z.number().min(0).max(10).nullable(),
  moodSource: z.enum(["self", "ai", "unknown"]),
  tasks: z.array(taskSchema).max(100),
});
export type DiaryContent = z.infer<typeof contentSchema>;
export type Task = z.infer<typeof taskSchema>;
export type Message = { id: string; text: string; at: string; batchScore?: number | null; chat?: boolean; reply?: string };
export type Entry = DiaryContent & {
  date: string;
  processedMessages?: number;
  aiSnapshot?: DiaryContent;
  version: number;
  messages: Message[];
  updatedAt: string;
  aiState: "pending" | "ready" | "failed";
  aiError?: string;
  syncState: "pending" | "synced" | "failed";
  syncError?: string;
};
export const emptyContent = (): DiaryContent => ({
  mainEvent: "",
  events: [],
  gains: "",
  mood: "",
  moodScore: null,
  moodSource: "unknown",
  tasks: [],
});
export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
