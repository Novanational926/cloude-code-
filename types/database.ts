export type Language = "Assamese" | "English" | "Bilingual";
export type ResponseMode = "text" | "pdf" | "both";

export interface Workspace {
  id: string;
  college_name: string;
  department: string | null;
  logo_url: string | null;
  bot_name: string;
  welcome_message: string;
  response_mode: ResponseMode;
  authorized_emails: string[];
  is_published: boolean;
  created_at: string;
}

export interface DocumentRow {
  id: string;
  workspace_id: string;
  filename: string;
  subject: string;
  semester: string;
  exam_year: string | null;
  language: Language;
  storage_path: string;
  chunk_count: number;
  created_at: string;
}
